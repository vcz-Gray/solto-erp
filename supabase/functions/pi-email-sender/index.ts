// pi-email-sender — 사용자별 Gmail OAuth로 PI 이메일 초안/발송
//
// 입력:
// - draft: { action: 'draft', invoice_ids[], to[], cc[]?, bcc[]?, subject, body_html, sender_user_id?, gmail_draft_id? }
// - send:  { action: 'send',  invoice_ids[], to[], cc[]?, bcc[]?, subject, body_html, sender_user_id? }
// 처리: PDF 다운로드 → 사용자 OAuth 토큰 → MIME(multipart) → Gmail drafts.create/update 또는 messages.send

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const PI_BUCKET = 'pi-pdfs'
const GMAIL_SAFE_RAW_BYTES = 24 * 1024 * 1024

type EmailAction = 'draft' | 'send'

type EmailRequestBody = {
  action?: EmailAction
  invoice_ids?: string[]
  invoice_id?: string
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  body_html: string
  sender_user_id?: string
  gmail_draft_id?: string
}

type InvoiceAttachment = {
  invoice_id: string
  invoice_number: string
  pdf_storage_path: string
}

async function refreshAccessToken(refreshToken: string, clientId: string, clientSecret: string) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
  })
  if (!r.ok) throw new Error(`refresh failed: ${r.status}`)
  return r.json() as Promise<{ access_token: string; expires_in: number }>
}

function encodeHeader(value: string): string {
  return `=?UTF-8?B?${btoa(unescape(encodeURIComponent(value)))}?=`
}

function buildMime(
  from: string,
  to: string[],
  cc: string[],
  bcc: string[],
  subject: string,
  bodyHtml: string,
  attachments: Array<{ filename: string; mimeType: string; base64: string }>,
): string {
  const boundary = `boundary_${Date.now().toString(36)}`
  const bodyB64 = btoa(unescape(encodeURIComponent(bodyHtml)))
  const lines = [
    `From: ${from}`,
    `To: ${to.join(', ')}`,
    cc.length > 0 ? `Cc: ${cc.join(', ')}` : '',
    bcc.length > 0 ? `Bcc: ${bcc.join(', ')}` : '',
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    bodyB64,
  ]

  for (const attachment of attachments) {
    lines.push(
      `--${boundary}`,
      `Content-Type: ${attachment.mimeType}; name="${attachment.filename}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${attachment.filename}"`,
      '',
      attachment.base64,
    )
  }

  lines.push(`--${boundary}--`)
  return lines.filter(Boolean).join('\r\n')
}

function base64UrlEncode(s: string): string {
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function normalizeEmails(values: string[] | undefined): string[] {
  return Array.from(
    new Set(
      (values ?? [])
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  )
}

async function getUserAccessToken(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<{ access_token: string; gmail_email: string }> {
  const encKey = Deno.env.get('GMAIL_TOKEN_ENCRYPTION_KEY')!
  const clientId = Deno.env.get('GOOGLE_OAUTH_CLIENT_ID')!
  const clientSecret = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET')!

  const { data, error } = await supabase.rpc('get_decrypted_gmail_tokens', {
    p_user_id: userId,
    p_key: encKey,
  })
  if (error) throw new Error(`token decrypt failed: ${error.message}`)
  const rows = data as { gmail_email: string; access_token: string; refresh_token: string; expires_at: string }[]
  if (!rows || rows.length === 0) throw new Error('GMAIL_NOT_CONNECTED')
  const row = rows[0]!
  let token = row.access_token
  if (new Date(row.expires_at).getTime() - Date.now() < 60_000) {
    const fresh = await refreshAccessToken(row.refresh_token, clientId, clientSecret)
    token = fresh.access_token
    await supabase.rpc('update_user_gmail_access_token', {
      p_user_id: userId,
      p_access_token: fresh.access_token,
      p_expires_at: new Date(Date.now() + fresh.expires_in * 1000).toISOString(),
      p_key: encKey,
    })
  }
  return { access_token: token, gmail_email: row.gmail_email }
}

async function uint8ToBase64(bytes: Uint8Array): Promise<string> {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!)
  return btoa(bin)
}

async function fetchInvoiceAttachments(
  supabase: ReturnType<typeof createClient>,
  invoiceIds: string[],
): Promise<InvoiceAttachment[]> {
  const uniqueInvoiceIds = Array.from(new Set(invoiceIds.filter(Boolean)))
  if (uniqueInvoiceIds.length === 0) throw new Error('NO_INVOICES')

  const { data, error } = await supabase
    .from('invoices')
    .select('invoice_id, invoice_number, pdf_storage_path')
    .in('invoice_id', uniqueInvoiceIds)

  if (error) throw new Error(`PI lookup failed: ${error.message}`)

  const rows = (data ?? []) as Array<{
    invoice_id: string
    invoice_number: string
    pdf_storage_path: string | null
  }>

  const byId = new Map(rows.map((row) => [row.invoice_id, row]))
  return uniqueInvoiceIds.map((invoiceId) => {
    const row = byId.get(invoiceId)
    if (!row) throw new Error(`PI_NOT_FOUND:${invoiceId}`)
    if (!row.pdf_storage_path) throw new Error(`PDF_NOT_GENERATED:${invoiceId}`)
    return {
      invoice_id: row.invoice_id,
      invoice_number: row.invoice_number,
      pdf_storage_path: row.pdf_storage_path,
    }
  })
}

async function buildAttachments(
  supabase: ReturnType<typeof createClient>,
  invoices: InvoiceAttachment[],
): Promise<Array<{ filename: string; mimeType: string; base64: string }>> {
  const attachments: Array<{ filename: string; mimeType: string; base64: string }> = []
  for (const invoice of invoices) {
    const { data: blob, error: downloadError } = await supabase.storage
      .from(PI_BUCKET)
      .download(invoice.pdf_storage_path)
    if (downloadError || !blob) {
      throw new Error(`PDF download failed (${invoice.invoice_id}): ${downloadError?.message}`)
    }
    const bytes = new Uint8Array(await blob.arrayBuffer())
    attachments.push({
      filename: `${invoice.invoice_number}.pdf`,
      mimeType: 'application/pdf',
      base64: await uint8ToBase64(bytes),
    })
  }
  return attachments
}

async function createOrUpdateDraft(
  accessToken: string,
  gmailDraftId: string | undefined,
  raw: string,
): Promise<{ id: string; message?: { id?: string } }> {
  const endpoint = gmailDraftId
    ? `https://gmail.googleapis.com/gmail/v1/users/me/drafts/${gmailDraftId}`
    : 'https://gmail.googleapis.com/gmail/v1/users/me/drafts'
  const method = gmailDraftId ? 'PUT' : 'POST'
  const payload = gmailDraftId
    ? { id: gmailDraftId, message: { raw } }
    : { message: { raw } }

  const response = await fetch(endpoint, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Gmail draft ${gmailDraftId ? 'update' : 'create'} failed (${response.status}): ${text.slice(0, 300)}`)
  }

  return response.json() as Promise<{ id: string; message?: { id?: string } }>
}

async function sendMessage(accessToken: string, raw: string): Promise<{ id: string }> {
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Gmail send failed (${response.status}): ${text.slice(0, 300)}`)
  }

  return response.json() as Promise<{ id: string }>
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const body = (await req.json()) as EmailRequestBody
    const action = body.action ?? 'send'
    const invoiceIds = Array.from(new Set((body.invoice_ids ?? (body.invoice_id ? [body.invoice_id] : [])).filter(Boolean)))
    const to = normalizeEmails(body.to)
    const cc = normalizeEmails(body.cc)
    const bcc = normalizeEmails(body.bcc)

    if (invoiceIds.length === 0 || to.length === 0 || !body.subject || !body.sender_user_id) {
      return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400, headers: corsHeaders })
    }
    if (action !== 'draft' && action !== 'send') {
      return new Response(JSON.stringify({ error: 'invalid action' }), { status: 400, headers: corsHeaders })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    const invoices = await fetchInvoiceAttachments(supabase, invoiceIds)
    const attachments = await buildAttachments(supabase, invoices)

    const { access_token, gmail_email } = await getUserAccessToken(supabase, body.sender_user_id)
    const mime = buildMime(gmail_email, to, cc, bcc, body.subject, body.body_html, attachments)
    const rawBytes = new TextEncoder().encode(mime).byteLength
    if (rawBytes > GMAIL_SAFE_RAW_BYTES) {
      throw new Error(`GMAIL_SIZE_LIMIT_EXCEEDED:${rawBytes}`)
    }

    const raw = base64UrlEncode(mime)

    if (action === 'draft') {
      const draft = await createOrUpdateDraft(access_token, body.gmail_draft_id, raw)
      return new Response(
        JSON.stringify({
          drafted: true,
          gmail_draft_id: draft.id,
          gmail_message_id: draft.message?.id ?? null,
          gmail_email,
          attachment_count: attachments.length,
          raw_bytes: rawBytes,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const result = await sendMessage(access_token, raw)
    return new Response(
      JSON.stringify({
        sent: true,
        gmail_message_id: result.id,
        gmail_email,
        attachment_count: attachments.length,
        raw_bytes: rawBytes,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ sent: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
