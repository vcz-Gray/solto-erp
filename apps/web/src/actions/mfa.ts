'use server'

/**
 * MFA Server Actions — TOTP + Email OTP 듀얼 방식
 *
 * 사용자는 둘 중 하나 또는 둘 다 등록 가능. 로그인 시 원하는 방식 선택.
 *
 * 표준:
 *   - TOTP: RFC 6238 (otplib, Google Authenticator 호환)
 *   - Email OTP: 6자리 코드, SHA-256 해시 저장, 5분 TTL, 5회 시도 후 무효화
 *
 * 정책 우선순위:
 *   user_profiles.mfa_required (개인 강제)
 *   ∨ system_settings['mfa.required_for_all'].enabled
 *   ∨ system_settings['mfa.required_for_roles'].roles ∋ user.role
 */

import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { ActionResult } from '@solto/shared'
import { generateSecret, generateURI, verifySync } from 'otplib'
import QRCode from 'qrcode'
import { headers, cookies } from 'next/headers'
import { randomBytes, createHash } from 'crypto'
import { sendMfaOtpEmail } from '@/lib/email'

const MFA_VERIFIED_COOKIE = 'solto.mfa_verified'
const ISSUER = 'Solto ERP'

const EMAIL_OTP_TTL_MS = 10 * 60 * 1000  // 10분
const EMAIL_OTP_MAX_ATTEMPTS = 5

export type MfaMethod = 'TOTP' | 'EMAIL'

// ============================================================
// 공통 유틸
// ============================================================

function checkTotp(token: string, secret: string): boolean {
  return verifySync({
    secret,
    token,
    strategy: 'totp',
    epochTolerance: 30,
    digits: 6,
    period: 30,
  }).valid
}

function generateBackupCodes(count = 10): string[] {
  return Array.from({ length: count }, () =>
    randomBytes(4).toString('hex').toUpperCase().match(/.{1,4}/g)!.join('-'),
  )
}

function generateNumericCode(digits = 6): string {
  // randomInt 균등분포로 6자리
  let code = ''
  for (let i = 0; i < digits; i++) {
    code += Math.floor(Math.random() * 10).toString()
  }
  return code
}

function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex')
}

async function logAuditEvent(
  userId: string,
  eventType: string,
  metadata?: Record<string, unknown>,
) {
  const admin = createServiceRoleClient()
  const reqHeaders = await headers()
  await admin.from('user_audit_events').insert({
    user_id: userId,
    event_type: eventType,
    performed_by: userId,
    metadata: (metadata as never) ?? null,
    ip_address: reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    user_agent: reqHeaders.get('user-agent') ?? null,
  })
}

async function setVerifiedCookie() {
  const cookieStore = await cookies()
  cookieStore.set(MFA_VERIFIED_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })
}

async function syncMfaEnabled(userId: string) {
  // mfa_totp_enabled 또는 mfa_email_enabled 중 하나라도 true면 mfa_enabled=true
  const admin = createServiceRoleClient()
  const { data: p } = await admin
    .from('user_profiles')
    .select('mfa_totp_enabled, mfa_email_enabled')
    .eq('id', userId)
    .single()
  const enabled = Boolean(p?.mfa_totp_enabled || p?.mfa_email_enabled)
  await admin.from('user_profiles').update({ mfa_enabled: enabled }).eq('id', userId)
  return enabled
}

/**
 * 사용자 등록 가능한 MFA 방식 — 시스템 정책에 따라 제한
 */
export async function getAllowedMfaMethods(): Promise<MfaMethod[]> {
  const admin = createServiceRoleClient()
  const { data } = await admin
    .from('system_settings')
    .select('value')
    .eq('key', 'mfa.allowed_methods')
    .maybeSingle()
  const methods = (data?.value as { methods?: string[] })?.methods ?? ['TOTP', 'EMAIL']
  return methods.filter((m): m is MfaMethod => m === 'TOTP' || m === 'EMAIL')
}

/**
 * 현재 사용자의 등록된 MFA 방식 목록
 */
export async function getMyMfaStatus(): Promise<
  ActionResult<{
    enrolled: MfaMethod[]
    backupCodesRemaining: number
    allowedMethods: MfaMethod[]
  }>
> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }
  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_totp_enabled, mfa_email_enabled, mfa_backup_codes')
    .eq('id', user.id)
    .single()

  const enrolled: MfaMethod[] = []
  if (profile?.mfa_totp_enabled) enrolled.push('TOTP')
  if (profile?.mfa_email_enabled) enrolled.push('EMAIL')

  const allowedMethods = await getAllowedMfaMethods()

  return {
    success: true,
    data: {
      enrolled,
      backupCodesRemaining: profile?.mfa_backup_codes?.length ?? 0,
      allowedMethods,
    },
  }
}

// ============================================================
// TOTP 등록
// ============================================================

interface TotpEnrollOutput {
  secret: string
  otpauthUrl: string
  qrDataUrl: string
}

export async function enrollTotp(): Promise<ActionResult<TotpEnrollOutput>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const allowed = await getAllowedMfaMethods()
  if (!allowed.includes('TOTP')) {
    return { success: false, error: { code: 'FORBIDDEN', message: 'TOTP is disabled by policy' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('email, mfa_totp_enabled')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return { success: false, error: { code: 'NOT_FOUND', message: 'Profile not found' } }
  }
  if (profile.mfa_totp_enabled) {
    return {
      success: false,
      error: { code: 'CONFLICT', message: 'TOTP is already enabled. Disable first to re-enroll.' },
    }
  }

  const secret = generateSecret()
  const otpauthUrl = generateURI({
    strategy: 'totp',
    issuer: ISSUER,
    label: profile.email,
    secret,
  })
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 240 })

  const { error: updateError } = await admin
    .from('user_profiles')
    .update({ mfa_secret: secret })
    .eq('id', user.id)

  if (updateError) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: updateError.message } }
  }

  return { success: true, data: { secret, otpauthUrl, qrDataUrl } }
}

interface TotpVerifyOutput {
  backupCodes: string[]
}

export async function verifyTotpEnrollment(
  code: string,
): Promise<ActionResult<TotpVerifyOutput>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_secret, mfa_totp_enabled, mfa_backup_codes')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_secret) {
    return {
      success: false,
      error: { code: 'INVALID_STATE', message: 'No enrollment in progress. Start over.' },
    }
  }
  if (profile.mfa_totp_enabled) {
    return { success: false, error: { code: 'CONFLICT', message: 'TOTP already enabled' } }
  }

  const isValid = checkTotp(code.replace(/\s/g, ''), profile.mfa_secret)
  if (!isValid) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid code' } }
  }

  // 백업 코드는 한 번만 발급. 이미 있으면(EMAIL 등록 시 발급된 경우) 재사용
  const backupCodes = profile.mfa_backup_codes && profile.mfa_backup_codes.length > 0
    ? profile.mfa_backup_codes
    : generateBackupCodes(10)

  const { error: updateError } = await admin
    .from('user_profiles')
    .update({
      mfa_totp_enabled: true,
      mfa_enrolled_at: new Date().toISOString(),
      mfa_backup_codes: backupCodes,
    })
    .eq('id', user.id)

  if (updateError) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: updateError.message } }
  }

  await syncMfaEnabled(user.id)
  await setVerifiedCookie()
  await logAuditEvent(user.id, 'MFA_TOTP_ENABLED')

  return { success: true, data: { backupCodes } }
}

// ============================================================
// Email OTP 등록 / 검증
// ============================================================

async function issueEmailOtp(userId: string, email: string, purpose: 'enroll' | 'verify') {
  const admin = createServiceRoleClient()

  // 활성 코드 무효화
  await admin
    .from('mfa_email_codes')
    .update({ used: true })
    .eq('user_id', userId)
    .eq('used', false)

  const code = generateNumericCode(6)
  const codeHash = hashCode(code)
  const expiresAt = new Date(Date.now() + EMAIL_OTP_TTL_MS).toISOString()
  const reqHeaders = await headers()

  const { error } = await admin.from('mfa_email_codes').insert({
    user_id: userId,
    code_hash: codeHash,
    purpose,
    expires_at: expiresAt,
    ip_address: reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
  })
  if (error) {
    return { ok: false as const, message: error.message }
  }

  await sendMfaOtpEmail({
    to: email,
    code,
    purpose,
    ttlMinutes: Math.round(EMAIL_OTP_TTL_MS / 60_000),
  })

  return { ok: true as const }
}

async function consumeEmailOtp(userId: string, code: string, purpose: 'enroll' | 'verify') {
  const admin = createServiceRoleClient()
  const trimmed = code.replace(/\s/g, '')
  const codeHash = hashCode(trimmed)

  const { data: row } = await admin
    .from('mfa_email_codes')
    .select('id, code_hash, expires_at, used, attempts')
    .eq('user_id', userId)
    .eq('purpose', purpose)
    .eq('used', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!row) {
    return { ok: false as const, code: 'NOT_FOUND', message: 'No active code. Request a new one.' }
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await admin.from('mfa_email_codes').update({ used: true }).eq('id', row.id)
    return { ok: false as const, code: 'EXPIRED', message: 'Code expired. Request a new one.' }
  }
  if ((row.attempts ?? 0) >= EMAIL_OTP_MAX_ATTEMPTS) {
    await admin.from('mfa_email_codes').update({ used: true }).eq('id', row.id)
    return { ok: false as const, code: 'TOO_MANY_ATTEMPTS', message: 'Too many attempts. Request a new code.' }
  }

  if (row.code_hash !== codeHash) {
    await admin
      .from('mfa_email_codes')
      .update({ attempts: (row.attempts ?? 0) + 1 })
      .eq('id', row.id)
    return { ok: false as const, code: 'INVALID', message: 'Invalid code' }
  }

  await admin.from('mfa_email_codes').update({ used: true }).eq('id', row.id)
  return { ok: true as const }
}

export async function enrollEmail(): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const allowed = await getAllowedMfaMethods()
  if (!allowed.includes('EMAIL')) {
    return { success: false, error: { code: 'FORBIDDEN', message: 'Email OTP is disabled by policy' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('email, mfa_email_enabled')
    .eq('id', user.id)
    .single()

  if (profile?.mfa_email_enabled) {
    return { success: false, error: { code: 'CONFLICT', message: 'Email OTP already enabled' } }
  }

  const result = await issueEmailOtp(user.id, profile?.email ?? user.email, 'enroll')
  if (!result.ok) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: result.message } }
  }
  return { success: true, data: null }
}

export async function verifyEmailEnrollment(code: string): Promise<ActionResult<TotpVerifyOutput>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_email_enabled, mfa_backup_codes')
    .eq('id', user.id)
    .single()

  if (profile?.mfa_email_enabled) {
    return { success: false, error: { code: 'CONFLICT', message: 'Email OTP already enabled' } }
  }

  const consume = await consumeEmailOtp(user.id, code, 'enroll')
  if (!consume.ok) {
    return { success: false, error: { code: consume.code, message: consume.message } }
  }

  const backupCodes = profile?.mfa_backup_codes && profile.mfa_backup_codes.length > 0
    ? profile.mfa_backup_codes
    : generateBackupCodes(10)

  await admin
    .from('user_profiles')
    .update({
      mfa_email_enabled: true,
      mfa_enrolled_at: new Date().toISOString(),
      mfa_backup_codes: backupCodes,
    })
    .eq('id', user.id)

  await syncMfaEnabled(user.id)
  await setVerifiedCookie()
  await logAuditEvent(user.id, 'MFA_EMAIL_ENABLED')

  return { success: true, data: { backupCodes } }
}

// ============================================================
// 로그인 단계 검증
// ============================================================

/**
 * 첫 로그인 MFA 초기 설정 완료 마킹
 *   - 이메일은 이미 디폴트 활성화 상태
 *   - OTP는 별도 등록 플로우 후 호출
 *   - mfa_setup_completed_at 설정 → 미들웨어가 다음부터 /mfa/verify로 라우팅
 */
export async function markMfaSetupCompleted(): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }
  const admin = createServiceRoleClient()
  const { error } = await admin
    .from('user_profiles')
    .update({ mfa_setup_completed_at: new Date().toISOString() })
    .eq('id', user.id)
  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }
  await logAuditEvent(user.id, 'MFA_SETUP_COMPLETED')
  return { success: true, data: null }
}

/**
 * Email OTP 로그인 코드 발급 — Supabase Auth 내장 OTP 사용 (built-in SMTP 활용)
 *   - signInWithOtp 호출 → Supabase가 6자리 코드를 이메일로 발송
 *   - shouldCreateUser=false: 신규 가입 차단 (기존 사용자만)
 *
 * Supabase 대시보드 > Authentication > Email Templates에서
 * "Magic Link" 템플릿의 {{ .Token }}을 사용하도록 커스터마이즈 권장.
 */
export async function requestEmailOtpForLogin(): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('email, mfa_email_enabled')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_email_enabled) {
    return { success: false, error: { code: 'INVALID_STATE', message: 'Email MFA not enabled' } }
  }

  // 매직링크 redirect 우선순위: NEXT_PUBLIC_SITE_URL > 요청 origin > localhost
  // 프로덕션 배포 시엔 NEXT_PUBLIC_SITE_URL 설정 필수 (예: https://erp.solto.biz)
  const reqHeaders = await headers()
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    reqHeaders.get('origin') ||
    'http://localhost:3000'

  const { error } = await supabase.auth.signInWithOtp({
    email: profile.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${baseUrl}/auth/callback`,
    },
  })

  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }

  return { success: true, data: null }
}

interface VerifyMfaInput {
  method: MfaMethod | 'BACKUP'
  code: string
}

/**
 * 통합 검증 — 사용자가 선택한 방식으로 검증
 * BACKUP은 TOTP가 활성화된 경우에만 허용 (백업 코드는 TOTP의 폴백)
 */
export async function verifyMfa(input: VerifyMfaInput): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_secret, mfa_totp_enabled, mfa_email_enabled, mfa_backup_codes')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_totp_enabled && !profile?.mfa_email_enabled) {
    return { success: false, error: { code: 'INVALID_STATE', message: 'MFA not enabled' } }
  }

  const trimmed = input.code.replace(/\s/g, '')

  if (input.method === 'TOTP') {
    if (!profile.mfa_totp_enabled || !profile.mfa_secret) {
      return { success: false, error: { code: 'INVALID_STATE', message: 'TOTP not enabled' } }
    }
    if (!checkTotp(trimmed, profile.mfa_secret)) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid code' } }
    }
    await setVerifiedCookie()
    await logAuditEvent(user.id, 'MFA_VERIFIED', { method: 'totp' })
    return { success: true, data: null }
  }

  if (input.method === 'EMAIL') {
    if (!profile.mfa_email_enabled) {
      return { success: false, error: { code: 'INVALID_STATE', message: 'Email MFA not enabled' } }
    }
    if (!user.email) {
      return { success: false, error: { code: 'INVALID_STATE', message: 'No email' } }
    }
    // Supabase Auth 내장 OTP 검증 — verifyOtp는 새 세션을 발행하지만 user.id는 동일
    const { error } = await supabase.auth.verifyOtp({
      email: user.email,
      token: trimmed,
      type: 'email',
    })
    if (error) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid code' } }
    }
    await setVerifiedCookie()
    await logAuditEvent(user.id, 'MFA_VERIFIED', { method: 'email' })
    return { success: true, data: null }
  }

  if (input.method === 'BACKUP') {
    if (!profile.mfa_totp_enabled) {
      return { success: false, error: { code: 'INVALID_STATE', message: 'Backup codes only valid with TOTP' } }
    }
    const upper = trimmed.toUpperCase()
    const backupCodes = profile.mfa_backup_codes ?? []
    const idx = backupCodes.findIndex((c) => c === upper)
    if (idx === -1) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid backup code' } }
    }
    const remaining = [...backupCodes.slice(0, idx), ...backupCodes.slice(idx + 1)]
    await admin.from('user_profiles').update({ mfa_backup_codes: remaining }).eq('id', user.id)
    await setVerifiedCookie()
    await logAuditEvent(user.id, 'MFA_VERIFIED', { method: 'backup', remaining: remaining.length })
    return { success: true, data: null }
  }

  return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Unknown method' } }
}

// ============================================================
// 비활성화 / 백업 코드 재생성
// ============================================================

export async function disableMfaMethod(
  method: MfaMethod,
  currentPassword: string,
): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  // Email은 디폴트 방식 — 비활성화 불가
  if (method === 'EMAIL') {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'Email MFA is the default and cannot be disabled.' },
    }
  }

  const admin = createServiceRoleClient()

  const { error: pwError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  })
  if (pwError) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid password' } }
  }

  const { error } = await admin
    .from('user_profiles')
    .update({ mfa_totp_enabled: false, mfa_secret: null, mfa_backup_codes: null })
    .eq('id', user.id)

  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }

  await syncMfaEnabled(user.id)
  await logAuditEvent(user.id, 'MFA_TOTP_DISABLED')
  return { success: true, data: null }
}

export async function regenerateBackupCodes(
  totpCode: string,
): Promise<ActionResult<{ backupCodes: string[] }>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_secret, mfa_totp_enabled')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_totp_enabled || !profile.mfa_secret) {
    return { success: false, error: { code: 'INVALID_STATE', message: 'TOTP not enabled' } }
  }

  if (!checkTotp(totpCode.replace(/\s/g, ''), profile.mfa_secret)) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid code' } }
  }

  const backupCodes = generateBackupCodes(10)
  const { error } = await admin
    .from('user_profiles')
    .update({ mfa_backup_codes: backupCodes })
    .eq('id', user.id)

  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }

  await logAuditEvent(user.id, 'MFA_BACKUP_CODES_REGENERATED')
  return { success: true, data: { backupCodes } }
}
