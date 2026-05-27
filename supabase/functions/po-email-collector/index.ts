// po-email-collector — Gmail mailbox ingestion for PO draft intake
//
// Input: { user_id?: string }
//   - user_id set  -> sync one user (manual trigger)
//   - omitted       -> sync every active user_gmail_credentials row (cron)

// @deno-types="https://esm.sh/@supabase/supabase-js@2.45.4/dist/module/index.d.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const STORAGE_BUCKET = 'po-files'
const BODY_PREVIEW_LIMIT = 220
const PO_SUBJECT_PATTERNS = [
  /purchase\s*order/i,
  /\bPO\b/i,
  /발주/i,
  /order\s*confirm/i,
  /RMPO/i,
  /주문서/i,
]
const PO_SENDER_DOMAINS = [
  /@tapestry\.com$/i,
  /@coach\.com$/i,
  /@michaelkors\.com$/i,
  /@capri\.com$/i,
  /@kateandco\.com$/i,
]
const PO_FILE_EXTS = ['.pdf', '.xls', '.xlsx', '.xlsm', '.csv', '.jpg', '.jpeg', '.png', '.webp']

interface GmailHeader { name: string; value: string }
interface GmailPart {
  partId?: string
  mimeType?: string
  filename?: string
  body?: { attachmentId?: string; size?: number; data?: string }
  parts?: GmailPart[]
}
interface GmailMessage {
  id: string
  threadId: string
  payload: { headers: GmailHeader[]; mimeType?: string; parts?: GmailPart[]; body?: GmailPart['body'] }
  internalDate?: string
}

function decodeBase64UrlToString(s: string): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(decodeBase64Url(s))
}

function decodeBase64Url(s: string): Uint8Array {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
}

function flattenParts(parts: GmailPart[] | undefined): GmailPart[] {
  if (!parts) return []
  const out: GmailPart[] = []
  for (const part of parts) {
    out.push(part)
    if (part.parts) out.push(...flattenParts(part.parts))
  }
  return out
}

function getHeader(headers: GmailHeader[], name: string) {
  return headers.find((header) => header.name.toLowerCase() === name.toLowerCase())?.value ?? ''
}

function parseAddressList(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

function htmlToText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function sanitizeEmailHtml(html: string | null) {
  if (!html?.trim()) return null
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button|textarea|select|link|meta)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button|textarea|select|link|meta)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/(href|src)\s*=\s*(['"])javascript:[\s\S]*?\2/gi, '$1="#"')
    .replace(/(href|src)\s*=\s*javascript:[^\s>]+/gi, '$1="#"')
    .trim()
}

function buildEmailBlocks(input: { bodyHtml?: string | null; bodyText?: string | null; bodyPreview?: string | null }) {
  const source = input.bodyHtml ? htmlToText(input.bodyHtml) : input.bodyText?.trim() || input.bodyPreview?.trim() || ''
  if (!source) return []

  return source
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 200)
    .map((line) => ({
      type: /^[-*•]/.test(line)
        ? 'list_item'
        : /[:：]$/.test(line) || /^[A-Z0-9\s/&-]{4,}$/.test(line)
          ? 'heading'
          : 'paragraph',
      text: line.replace(/^[-*•]\s*/, ''),
    }))
}

function attachmentIsCandidate(filename: string | undefined, mimeType?: string) {
  const lower = filename?.toLowerCase() ?? ''
  if (PO_FILE_EXTS.some((ext) => lower.endsWith(ext))) return true
  return Boolean(mimeType && /pdf|sheet|excel|csv|image\//i.test(mimeType))
}

function isPOEmail(subject: string, from: string) {
  return PO_SUBJECT_PATTERNS.some((pattern) => pattern.test(subject)) || PO_SENDER_DOMAINS.some((pattern) => pattern.test(from))
}

function extractBodies(payload: GmailMessage['payload']) {
  const parts = flattenParts(payload.parts)
  let bodyText = ''
  let bodyHtml = ''

  for (const part of parts) {
    if (!part.body?.data) continue
    if (part.mimeType === 'text/plain' && part.body.data.length > bodyText.length) {
      bodyText = decodeBase64UrlToString(part.body.data)
    }
    if (part.mimeType === 'text/html' && part.body.data.length > bodyHtml.length) {
      bodyHtml = decodeBase64UrlToString(part.body.data)
    }
  }

  if (!bodyText && payload.body?.data && !payload.parts?.length) {
    bodyText = decodeBase64UrlToString(payload.body.data)
  }

  const previewSource = bodyText || htmlToText(bodyHtml)
  const bodyPreview = previewSource.replace(/\s+/g, ' ').trim().slice(0, BODY_PREVIEW_LIMIT)
  const bodySanitizedHtml = sanitizeEmailHtml(bodyHtml || null)
  const bodyBlocks = buildEmailBlocks({ bodyHtml: bodySanitizedHtml, bodyText, bodyPreview })

  return {
    bodyText: bodyText || null,
    bodyHtml: bodyHtml || null,
    bodySanitizedHtml,
    bodyBlocks,
    bodyPreview: bodyPreview || null,
  }
}

async function refreshAccessToken(refreshToken: string, clientId: string, clientSecret: string) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
  })
  if (!response.ok) throw new Error(`refresh_token failed: ${response.status}`)
  return response.json() as Promise<{ access_token: string; expires_in: number }>
}

async function fetchAttachmentBytes(accessToken: string, messageId: string, attachmentId: string) {
  const response = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}/attachments/${attachmentId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!response.ok) throw new Error(`attachment fetch failed: ${response.status}`)
  const payload = (await response.json()) as { data?: string }
  if (!payload.data) throw new Error('attachment payload missing data')
  return decodeBase64Url(payload.data)
}

async function processUser(
  supabase: ReturnType<typeof createClient>,
  encKey: string,
  userId: string,
  clientId: string,
  clientSecret: string,
) {
  const { data: tokenRows, error: tokenError } = await supabase.rpc('get_decrypted_gmail_tokens', {
    p_user_id: userId,
    p_key: encKey,
  })
  if (tokenError || !tokenRows || (tokenRows as unknown[]).length === 0) {
    return { ok: false, reason: 'no_credentials' }
  }

  const tokenRow = (tokenRows as { access_token: string; refresh_token: string; expires_at: string }[])[0]
  let accessToken = tokenRow.access_token
  if (new Date(tokenRow.expires_at).getTime() - Date.now() < 60_000) {
    try {
      const fresh = await refreshAccessToken(tokenRow.refresh_token, clientId, clientSecret)
      accessToken = fresh.access_token
      await supabase.rpc('update_user_gmail_access_token', {
        p_user_id: userId,
        p_access_token: fresh.access_token,
        p_expires_at: new Date(Date.now() + fresh.expires_in * 1000).toISOString(),
        p_key: encKey,
      })
    } catch (error) {
      await supabase.rpc('mark_user_gmail_failed', { p_user_id: userId, p_error: String(error) })
      return { ok: false, reason: 'refresh_failed' }
    }
  }

  const { data: gmailConfig } = await supabase
    .from('user_gmail_credentials')
    .select('sync_query')
    .eq('user_id', userId)
    .maybeSingle()

  const syncQuery = typeof gmailConfig?.sync_query === 'string' ? gmailConfig.sync_query.trim() : ''
  const query = ['newer_than:7d', syncQuery].filter(Boolean).join(' ')

  const listResponse = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}&maxResults=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!listResponse.ok) {
    const error = `list ${listResponse.status}`
    await supabase.rpc('mark_user_gmail_failed', { p_user_id: userId, p_error: error })
    return { ok: false, reason: error }
  }

  const listData = (await listResponse.json()) as { messages?: { id: string }[] }
  const messages = listData.messages ?? []
  let syncedEmails = 0

  for (const message of messages) {
    const detailResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=full`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    )
    if (!detailResponse.ok) continue

    const detail = (await detailResponse.json()) as GmailMessage
    const headers = detail.payload.headers ?? []
    const subject = getHeader(headers, 'subject')
    const from = getHeader(headers, 'from')
    const to = getHeader(headers, 'to')
    const cc = getHeader(headers, 'cc')
    const dateHeader = getHeader(headers, 'date')
    const senderEmail = from.match(/<([^>]+)>/)?.[1] ?? from
    const parts = flattenParts(detail.payload.parts)
    const candidateAttachments = parts.filter((part) => Boolean(part.filename) && attachmentIsCandidate(part.filename, part.mimeType))
    const { bodyText, bodyHtml, bodySanitizedHtml, bodyBlocks, bodyPreview } = extractBodies(detail.payload)
    const poCandidate = isPOEmail(subject, from) || candidateAttachments.length > 0
    const receivedAt = detail.internalDate
      ? new Date(Number(detail.internalDate)).toISOString()
      : dateHeader
        ? new Date(dateHeader).toISOString()
        : new Date().toISOString()

    const { data: inboxRow, error: inboxError } = await supabase
      .from('email_inbox')
      .upsert(
        {
          collected_by_user_id: userId,
          gmail_message_id: detail.id,
          gmail_thread_id: detail.threadId,
          subject,
          from_address: from,
          to_addresses: parseAddressList(to),
          cc_addresses: parseAddressList(cc),
          body_text: bodyText,
          body_html: bodyHtml,
          body_sanitized_html: bodySanitizedHtml,
          body_blocks: bodyBlocks,
          body_preview: bodyPreview,
          received_at: receivedAt,
          has_attachments: candidateAttachments.length > 0,
          attachment_count: candidateAttachments.length,
          po_candidate: poCandidate,
          po_candidate_reason: {
            subject_match: PO_SUBJECT_PATTERNS.some((pattern) => pattern.test(subject)),
            sender_match: PO_SENDER_DOMAINS.some((pattern) => pattern.test(from)),
            candidate_attachment_count: candidateAttachments.length,
          },
        },
        { onConflict: 'collected_by_user_id,gmail_message_id' },
      )
      .select('email_id')
      .single()

    if (inboxError || !inboxRow?.email_id) continue
    syncedEmails++

    for (const part of parts) {
      const hasAttachment = Boolean(part.filename) && Boolean(part.body?.attachmentId || part.body?.data)
      if (!hasAttachment) continue

      const isPoCandidate = attachmentIsCandidate(part.filename, part.mimeType)
      let storagePath: string | null = null
      let fileSize = part.body?.size ?? null

      if (isPoCandidate) {
        try {
          const bytes = part.body?.attachmentId
            ? await fetchAttachmentBytes(accessToken, detail.id, part.body.attachmentId)
            : part.body?.data
              ? decodeBase64Url(part.body.data)
              : null
          if (bytes) {
            fileSize = fileSize ?? bytes.byteLength
            const safeName = (part.filename ?? 'attachment').replace(/[^\w.-]/g, '_')
            storagePath = `inbox/${userId}/${detail.id}/${part.body?.attachmentId ?? part.partId ?? safeName}_${safeName}`
            const { error: uploadError } = await supabase.storage
              .from(STORAGE_BUCKET)
              .upload(storagePath, bytes, {
                contentType: part.mimeType ?? 'application/octet-stream',
                upsert: true,
              })
            if (uploadError) {
              storagePath = null
            }
          }
        } catch {
          storagePath = null
        }
      }

      const { error: attachmentUpsertError } = await supabase
        .from('email_attachments')
        .upsert(
          {
            email_id: inboxRow.email_id,
            gmail_attachment_id: part.body?.attachmentId ?? part.partId ?? null,
            filename: part.filename ?? null,
            mime_type: part.mimeType ?? null,
            file_size: fileSize,
            storage_path: storagePath,
            is_po_candidate: isPoCandidate,
          },
          { onConflict: 'email_id,gmail_attachment_id' },
        )

      if (attachmentUpsertError) {
        throw new Error(`email_attachments upsert failed for ${detail.id}/${part.filename ?? 'attachment'}: ${attachmentUpsertError.message}`)
      }
    }
  }

  await supabase.rpc('mark_user_gmail_synced', { p_user_id: userId })
  return { ok: true, syncedEmails }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const encKey = Deno.env.get('GMAIL_TOKEN_ENCRYPTION_KEY')!
    const clientId = Deno.env.get('GOOGLE_OAUTH_CLIENT_ID')!
    const clientSecret = Deno.env.get('GOOGLE_OAUTH_CLIENT_SECRET')!
    if (!encKey || !clientId || !clientSecret) {
      throw new Error('Missing required env: GMAIL_TOKEN_ENCRYPTION_KEY / GOOGLE_OAUTH_*')
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    const body = req.method === 'POST' ? ((await req.json().catch(() => ({}))) as { user_id?: string }) : {}

    let users: { user_id: string }[]
    if (body.user_id) {
      users = [{ user_id: body.user_id }]
    } else {
      const { data, error } = await supabase
        .from('user_gmail_credentials')
        .select('user_id')
        .eq('is_active', true)
      if (error) throw error
      users = data ?? []
    }

    let syncedEmails = 0
    for (const user of users) {
      const result = await processUser(supabase, encKey, user.user_id, clientId, clientSecret)
      if (result.ok && 'syncedEmails' in result) {
        syncedEmails += result.syncedEmails
      }
    }

    return new Response(
      JSON.stringify({ success: true, synced_count: syncedEmails }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
