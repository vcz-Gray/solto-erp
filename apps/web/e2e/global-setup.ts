/**
 * Playwright global setup — Supabase admin 로그인 후 storage state 저장
 *
 * 환경변수:
 *   E2E_USER_EMAIL    — 테스트 계정 (admin role 권장)
 *   E2E_USER_PASSWORD — 테스트 계정 비밀번호
 *
 * 비밀번호가 없으면 skip → 모든 인증 필요 테스트가 skip 된다.
 */
import { request } from '@playwright/test'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
const EMAIL = process.env.E2E_USER_EMAIL
const PASSWORD = process.env.E2E_USER_PASSWORD
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'
const STORAGE_PATH = 'e2e/.auth/storage-state.json'

export default async function globalSetup() {
  if (!EMAIL || !PASSWORD || !SUPABASE_URL || !SUPABASE_ANON) {
    console.warn('[global-setup] E2E_USER_EMAIL/PASSWORD or SUPABASE creds missing — auth state skipped')
    mkdirSync(dirname(STORAGE_PATH), { recursive: true })
    writeFileSync(STORAGE_PATH, JSON.stringify({ cookies: [], origins: [] }))
    return
  }
  const ctx = await request.newContext()
  const res = await ctx.post(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    headers: { apikey: SUPABASE_ANON, 'Content-Type': 'application/json' },
    data: { email: EMAIL, password: PASSWORD },
  })
  if (!res.ok()) {
    console.warn(`[global-setup] Supabase login failed ${res.status()} — falling back to unauthenticated`)
    mkdirSync(dirname(STORAGE_PATH), { recursive: true })
    writeFileSync(STORAGE_PATH, JSON.stringify({ cookies: [], origins: [] }))
    return
  }
  const token = await res.json()

  // Next.js 앱에 동일한 쿠키 형식 설정 (Supabase SSR helper 기준)
  const url = new URL(BASE_URL)
  const projectRef = new URL(SUPABASE_URL).hostname.split('.')[0]
  const cookieName = `sb-${projectRef}-auth-token`
  const cookieValue = JSON.stringify([
    token.access_token,
    token.refresh_token,
    null,
    null,
    null,
  ])
  const state = {
    cookies: [
      {
        name: cookieName,
        value: encodeURIComponent(cookieValue),
        domain: url.hostname,
        path: '/',
        expires: Math.floor(Date.now() / 1000) + token.expires_in,
        httpOnly: false,
        secure: false,
        sameSite: 'Lax' as const,
      },
    ],
    origins: [],
  }
  mkdirSync(dirname(STORAGE_PATH), { recursive: true })
  writeFileSync(STORAGE_PATH, JSON.stringify(state, null, 2))
  console.log(`[global-setup] Auth state written for ${EMAIL}`)
}
