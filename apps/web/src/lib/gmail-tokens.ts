/**
 * 직원별 Gmail OAuth 토큰 관리
 *
 * - 토큰은 user_gmail_credentials 테이블에 pgp_sym_encrypt로 암호화 저장
 * - 키: env GMAIL_TOKEN_ENCRYPTION_KEY (32+ chars)
 * - 사용자/Edge Function 양쪽 호출 가능 (service_role 사용)
 */

import 'server-only'
import { createServiceRoleClient } from '@solto/supabase/admin'

const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/userinfo.email',
] as const

export const GMAIL_OAUTH_SCOPE_STRING = GMAIL_SCOPES.join(' ')

function getEncryptionKey(): string {
  const k = process.env.GMAIL_TOKEN_ENCRYPTION_KEY
  if (!k || k.length < 32) {
    throw new Error('GMAIL_TOKEN_ENCRYPTION_KEY missing or too short (>=32 chars required)')
  }
  return k
}

function getOAuthCreds(): { clientId: string; clientSecret: string; redirectUri: string } {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI ?? `${process.env.NEXT_PUBLIC_APP_URL}/api/gmail/oauth-callback`
  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_OAUTH_CLIENT_ID/SECRET missing')
  }
  return { clientId, clientSecret, redirectUri }
}

/** 사용자가 OAuth 동의 화면으로 이동할 URL */
export function buildOAuthAuthorizeUrl(state: string): string {
  const { clientId, redirectUri } = getOAuthCreds()
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GMAIL_OAUTH_SCOPE_STRING,
    access_type: 'offline',
    prompt: 'consent', // refresh_token 강제
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

/** authorization_code → 토큰 교환 */
export async function exchangeCodeForTokens(code: string): Promise<{
  access_token: string
  refresh_token: string
  expires_in: number
  scope: string
  token_type: string
}> {
  const { clientId, clientSecret, redirectUri } = getOAuthCreds()
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`OAuth code exchange failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<{
    access_token: string
    refresh_token: string
    expires_in: number
    scope: string
    token_type: string
  }>
}

/** refresh_token → 새 access_token */
export async function refreshAccessToken(refreshToken: string): Promise<{
  access_token: string
  expires_in: number
}> {
  const { clientId, clientSecret } = getOAuthCreds()
  const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`OAuth refresh failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<{ access_token: string; expires_in: number }>
}

/** 사용자 이메일 주소 조회 (저장 시 식별용) */
export async function fetchUserEmail(accessToken: string): Promise<string> {
  const res = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`userinfo fetch failed: ${res.status}`)
  const j = (await res.json()) as { email: string }
  return j.email
}

/** 토큰 저장 (암호화) — 신규 연동 시 */
export async function saveCredentials(params: {
  user_id: string
  gmail_email: string
  access_token: string
  refresh_token: string
  expires_in: number
  scopes: string[]
}): Promise<void> {
  const sb = createServiceRoleClient()
  const expiresAt = new Date(Date.now() + params.expires_in * 1000).toISOString()
  const key = getEncryptionKey()

  // pgp_sym_encrypt 호출은 SQL을 통해 수행 (service_role)
  const { error } = await sb.rpc('save_user_gmail_credentials', {
    p_user_id: params.user_id,
    p_gmail_email: params.gmail_email,
    p_access_token: params.access_token,
    p_refresh_token: params.refresh_token,
    p_expires_at: expiresAt,
    p_scopes: params.scopes,
    p_key: key,
  })
  if (error) throw new Error(`saveCredentials failed: ${error.message}`)
}

/** 유효한 access_token 반환 — 만료 임박이면 자동 갱신 */
export async function getValidAccessToken(userId: string): Promise<{ access_token: string; gmail_email: string }> {
  const sb = createServiceRoleClient()
  const key = getEncryptionKey()

  const { data, error } = await sb.rpc('get_decrypted_gmail_tokens', {
    p_user_id: userId,
    p_key: key,
  })
  if (error || !data || data.length === 0) {
    throw new Error('Gmail credentials not found for user')
  }
  const row = data[0] as {
    gmail_email: string
    access_token: string
    refresh_token: string
    expires_at: string
  }

  const expiresAt = new Date(row.expires_at).getTime()
  const now = Date.now()

  // 만료 60초 전이면 갱신
  if (expiresAt - now < 60_000) {
    const fresh = await refreshAccessToken(row.refresh_token)
    const newExpiresAt = new Date(now + fresh.expires_in * 1000).toISOString()
    await sb.rpc('update_user_gmail_access_token', {
      p_user_id: userId,
      p_access_token: fresh.access_token,
      p_expires_at: newExpiresAt,
      p_key: key,
    })
    return { access_token: fresh.access_token, gmail_email: row.gmail_email }
  }

  return { access_token: row.access_token, gmail_email: row.gmail_email }
}

/** 연동 해제 */
export async function disconnect(userId: string): Promise<void> {
  const sb = createServiceRoleClient()
  await sb.from('user_gmail_credentials').delete().eq('user_id', userId)
}

/** 연동 상태 조회 */
export async function getConnectionStatus(userId: string): Promise<{
  connected: boolean
  gmail_email?: string
  last_synced_at?: string | null
  failed_count?: number
} | null> {
  const sb = createServiceRoleClient()
  const { data, error } = await sb
    .from('user_gmail_credentials')
    .select('gmail_email, last_synced_at, failed_count, is_active')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) return { connected: false }
  if (!data) return { connected: false }
  return {
    connected: data.is_active,
    gmail_email: data.gmail_email,
    last_synced_at: data.last_synced_at,
    failed_count: data.failed_count,
  }
}
