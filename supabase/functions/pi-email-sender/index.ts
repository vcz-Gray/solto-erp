// pi-email-sender — 사용자별 Gmail OAuth로 PI 이메일 발송
//
// 입력: { invoice_id, to[], cc[]?, subject, body_html, sender_user_id? }
// 처리: PDF 다운로드 → 사용자 OAuth 토큰 → MIME(multipart) → Gmail send

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const PI_BUCKET = 'pi-pdfs'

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

function buildMime(
  from: string,
  to: string[],
  cc: string[],
  subject: string,
  bodyHtml: string,
  pdfBase64: string,
  pdfName: string,
): string {
  const boundary = `boundary_${Date.now().toString(36)}`
  const bodyB64 = btoa(unescape(encodeURIComponent(bodyHtml)))
  const lines = [
    `From: ${from}`,
    `To: ${to.join(', ')}`,
    cc.length > 0 ? `Cc: ${cc.join(', ')}` : '',
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    bodyB64,
    `--${boundary}`,
    'Content-Type: application/pdf',
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${pdfName}"`,
    '',
    pdfBase64,
    `--${boundary}--`,
  ].filter(Boolean)
  return lines.join('\r\n')
}

function base64UrlEncode(s: string): string {
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const body = (await req.json()) as {
      invoice_id: string
      to: string[]
      cc?: string[]
      subject: string
      body_html: string
      sender_user_id?: string
    }
    if (!body.invoice_id || !body.to || !body.subject) {
      return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400, headers: corsHeaders })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    const { data: pi, error: piErr } = await supabase
      .from('invoices')
      .select('invoice_number, pdf_storage_path, created_by')
      .eq('invoice_id', body.invoice_id)
      .single()
    if (piErr || !pi) throw new Error(`PI not found: ${body.invoice_id}`)
    if (!pi.pdf_storage_path) throw new Error('PDF_NOT_GENERATED')

    const { data: blob, error: dlErr } = await supabase.storage
      .from(PI_BUCKET)
      .download(pi.pdf_storage_path as string)
    if (dlErr || !blob) throw new Error(`PDF download failed: ${dlErr?.message}`)
    const pdfBytes = new Uint8Array(await blob.arrayBuffer())
    const pdfBase64 = await uint8ToBase64(pdfBytes)

    const senderId = body.sender_user_id ?? (pi.created_by as string | null)
    if (!senderId) throw new Error('NO_SENDER')
    const { access_token, gmail_email } = await getUserAccessToken(supabase, senderId)

    const pdfName = `${pi.invoice_number}.pdf`
    const mime = buildMime(gmail_email, body.to, body.cc ?? [], body.subject, body.body_html, pdfBase64, pdfName)
    const raw = base64UrlEncode(mime)

    const sendResp = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
    })
    if (!sendResp.ok) {
      const text = await sendResp.text()
      throw new Error(`Gmail send failed (${sendResp.status}): ${text.slice(0, 300)}`)
    }
    const result = (await sendResp.json()) as { id: string }

    return new Response(
      JSON.stringify({ sent: true, gmail_message_id: result.id, gmail_email }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ sent: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
