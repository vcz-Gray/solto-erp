// po-email-collector — 사용자별 Gmail 받은편지함에서 PO 첨부 자동 수집
//
// 입력: { user_id?: string }
//   - user_id 지정 → 해당 사용자만 (수동 트리거)
//   - 미지정 → is_active=true 모든 user_gmail_credentials 순회 (cron)
//
// 처리:
//   1. get_decrypted_gmail_tokens RPC로 토큰 복호화
//   2. 만료 임박 시 refresh
//   3. Gmail 검색 (q: 'has:attachment newer_than:7d {user.sync_query}')
//   4. PO 키워드/발신자 매칭 → 첨부 추출
//   5. Storage 'po-files' 업로드 → po_files INSERT (status=PENDING)
//   6. 중복: (collected_by_user_id + gmail_message_id) UNIQUE
//   7. po_files 생성 후 즉시 po-llm-parser 트리거 (fire-and-forget)
//   8. mark_user_gmail_synced로 마지막 동기화 시각 기록

// @deno-types="https://esm.sh/@supabase/supabase-js@2.45.4/dist/module/index.d.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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
const PO_FILE_EXTS = ['.pdf', '.xls', '.xlsx', '.xlsm', '.csv', '.jpg', '.jpeg', '.png']

interface GmailHeader { name: string; value: string }
interface GmailPart {
  filename?: string
  mimeType?: string
  body?: { attachmentId?: string; size?: number; data?: string }
  parts?: GmailPart[]
}
interface GmailMessage {
  id: string
  threadId: string
  payload: { headers: GmailHeader[]; parts?: GmailPart[]; body?: GmailPart['body'] }
  internalDate?: string
}

function detectFormat(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop() ?? ''
  if (ext === 'pdf') return 'PDF'
  if (ext === 'xls') return 'XLS'
  if (ext === 'xlsx' || ext === 'xlsm') return 'XLSX'
  if (ext === 'csv') return 'CSV'
  if (ext === 'eml') return 'EMAIL'
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return 'IMG'
  return ext.toUpperCase() || 'UNKNOWN'
}

function isPOEmail(subject: string, from: string): boolean {
  return (
    PO_SUBJECT_PATTERNS.some((p) => p.test(subject)) ||
    PO_SENDER_DOMAINS.some((p) => p.test(from))
  )
}

function isPOAttachment(filename: string): boolean {
  const lower = filename.toLowerCase()
  return PO_FILE_EXTS.some((ext) => lower.endsWith(ext))
}

function flattenParts(parts: GmailPart[] | undefined): GmailPart[] {
  if (!parts) return []
  const out: GmailPart[] = []
  for (const p of parts) {
    out.push(p)
    if (p.parts) out.push(...flattenParts(p.parts))
  }
  return out
}

function decodeBase64Url(s: string): Uint8Array {
  const base64 = s.replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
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
  if (!r.ok) throw new Error(`refresh_token failed: ${r.status}`)
  return r.json() as Promise<{ access_token: string; expires_in: number }>
}

async function processUser(supabase: ReturnType<typeof createClient>, encKey: string, userId: string, clientId: string, clientSecret: string) {
  // 토큰 복호화
  const { data: tokenRows, error: tokenErr } = await supabase.rpc('get_decrypted_gmail_tokens', {
    p_user_id: userId,
    p_key: encKey,
  })
  if (tokenErr || !tokenRows || (tokenRows as unknown[]).length === 0) {
    return { ok: false, reason: 'no_credentials' }
  }
  const row = (tokenRows as { gmail_email: string; access_token: string; refresh_token: string; expires_at: string }[])[0]
  let accessToken = row.access_token
  if (new Date(row.expires_at).getTime() - Date.now() < 60_000) {
    try {
      const fresh = await refreshAccessToken(row.refresh_token, clientId, clientSecret)
      accessToken = fresh.access_token
      await supabase.rpc('update_user_gmail_access_token', {
        p_user_id: userId,
        p_access_token: fresh.access_token,
        p_expires_at: new Date(Date.now() + fresh.expires_in * 1000).toISOString(),
        p_key: encKey,
      })
    } catch (e) {
      await supabase.rpc('mark_user_gmail_failed', { p_user_id: userId, p_error: String(e) })
      return { ok: false, reason: 'refresh_failed' }
    }
  }

  // Gmail 검색 — 7일 이내, 첨부 있는 메일
  const query = 'has:attachment newer_than:7d'
  const listResp = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}&maxResults=30`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!listResp.ok) {
    const err = `list ${listResp.status}`
    await supabase.rpc('mark_user_gmail_failed', { p_user_id: userId, p_error: err })
    return { ok: false, reason: err }
  }
  const listData = (await listResp.json()) as { messages?: { id: string }[] }
  const messages = listData.messages ?? []

  let synced = 0
  const newFiles: { po_file_id: string; filename: string; sender: string; received_at: string }[] = []

  for (const msg of messages) {
    // 중복 체크 (user + gmail_message_id)
    const { data: dup } = await supabase
      .from('po_files')
      .select('po_file_id')
      .eq('collected_by_user_id', userId)
      .eq('gmail_message_id', msg.id)
      .maybeSingle()
    if (dup) continue

    const detailResp = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    )
    if (!detailResp.ok) continue
    const detail = (await detailResp.json()) as GmailMessage
    const headers = detail.payload.headers ?? []
    const subject = headers.find((h) => h.name.toLowerCase() === 'subject')?.value ?? ''
    const from = headers.find((h) => h.name.toLowerCase() === 'from')?.value ?? ''
    const dateHdr = headers.find((h) => h.name.toLowerCase() === 'date')?.value ?? ''
    const senderEmail = from.match(/<([^>]+)>/)?.[1] ?? from

    if (!isPOEmail(subject, from)) continue

    const allParts = flattenParts(detail.payload.parts)
    for (const part of allParts) {
      if (!part.filename || !part.body?.attachmentId || !isPOAttachment(part.filename)) continue

      const attResp = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/attachments/${part.body.attachmentId}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      )
      if (!attResp.ok) continue
      const attData = (await attResp.json()) as { data?: string; size?: number }
      if (!attData.data) continue
      const bytes = decodeBase64Url(attData.data)

      const now = new Date()
      const yyyy = now.getFullYear()
      const mm = String(now.getMonth() + 1).padStart(2, '0')
      const safe = part.filename.replace(/[^\w.-]/g, '_')
      const path = `${yyyy}/${mm}/${userId}/gmail_${msg.id}_${safe}`

      const { error: upErr } = await supabase.storage
        .from('po-files')
        .upload(path, bytes, { contentType: part.mimeType ?? 'application/octet-stream', upsert: false })
      if (upErr) {
        // 동일 경로 재시도 무시
        if (!upErr.message.includes('already exists')) continue
      }

      const { data: poFile, error: insErr } = await supabase
        .from('po_files')
        .insert({
          original_filename: part.filename,
          file_format: detectFormat(part.filename),
          storage_path: path,
          file_size: part.body?.size ?? bytes.length,
          source: 'GMAIL',
          status: 'PENDING',
          received_at: dateHdr ? new Date(dateHdr).toISOString() : now.toISOString(),
          collected_by_user_id: userId,
          gmail_message_id: msg.id,
          sender_email: senderEmail,
        })
        .select()
        .single()
      if (insErr || !poFile) continue
      synced++
      newFiles.push({
        po_file_id: poFile.po_file_id as string,
        filename: part.filename,
        sender: senderEmail,
        received_at: poFile.received_at as string,
      })

      // 파싱 트리거 (비동기)
      fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/po-llm-parser`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ po_file_id: poFile.po_file_id }),
      }).catch(() => {})
    }
  }

  await supabase.rpc('mark_user_gmail_synced', { p_user_id: userId })
  return { ok: true, synced, newFiles }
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
      // 모든 활성 사용자 (cron 모드)
      const { data, error } = await supabase
        .from('user_gmail_credentials')
        .select('user_id')
        .eq('is_active', true)
      if (error) throw error
      users = data ?? []
    }

    let totalSynced = 0
    const newFiles: unknown[] = []
    for (const u of users) {
      const r = await processUser(supabase, encKey, u.user_id, clientId, clientSecret)
      if (r.ok && 'synced' in r) {
        totalSynced += r.synced
        newFiles.push(...(r.newFiles ?? []))
      }
    }

    return new Response(
      JSON.stringify({ success: true, synced_count: totalSynced, new_files: newFiles }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
