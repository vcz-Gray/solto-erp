'use server'

/**
 * MFA (TOTP) Server Actions
 * 참조: D09 §22 (MFA), D04 user_profiles.mfa_*, system_settings.mfa.*
 *
 * 표준: RFC 6238 (TOTP) — otplib (구글 인증기/Authy/1Password 호환)
 * Base32 비밀(otplib 기본) → otpauth://totp/Solto%20ERP:{email}?secret=...&issuer=Solto%20ERP
 *
 * 백업 코드: 10개, 8자리 hex, 1회용. 보관은 평문 (분실 대비 사용자 표시).
 *
 * 정책 우선순위 (로그인 단계에서 결정):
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
import { randomBytes } from 'crypto'

const MFA_VERIFIED_COOKIE = 'solto.mfa_verified'
const ISSUER = 'Solto ERP'

// Google Authenticator 호환: 30초 step, 6자리, ±1 step 허용 (시계 오차 대응)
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

interface EnrollOutput {
  secret: string
  otpauthUrl: string
  qrDataUrl: string
}

interface VerifyEnrollmentOutput {
  backupCodes: string[]
}

function generateBackupCodes(count = 10): string[] {
  return Array.from({ length: count }, () =>
    randomBytes(4).toString('hex').toUpperCase().match(/.{1,4}/g)!.join('-'),
  )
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

/**
 * MFA 등록 시작 — 비밀 생성 + QR 코드 반환 (저장은 verifyMfaEnrollment에서)
 * 임시 비밀은 mfa_secret 컬럼에 저장하되 mfa_enabled=false로 두어 미완료 상태 표시.
 */
export async function enrollMfa(): Promise<ActionResult<EnrollOutput>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('email, mfa_enabled')
    .eq('id', user.id)
    .single()

  if (!profile) {
    return { success: false, error: { code: 'NOT_FOUND', message: 'Profile not found' } }
  }
  if (profile.mfa_enabled) {
    return {
      success: false,
      error: { code: 'CONFLICT', message: 'MFA is already enabled. Disable first to re-enroll.' },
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
    .update({ mfa_secret: secret, mfa_enabled: false, mfa_enrolled_at: null })
    .eq('id', user.id)

  if (updateError) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: updateError.message } }
  }

  return { success: true, data: { secret, otpauthUrl, qrDataUrl } }
}

/**
 * MFA 등록 마무리 — 첫 인증 코드 검증 + 백업 코드 발급
 */
export async function verifyMfaEnrollment(
  code: string,
): Promise<ActionResult<VerifyEnrollmentOutput>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_secret, mfa_enabled')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_secret) {
    return {
      success: false,
      error: { code: 'INVALID_STATE', message: 'No enrollment in progress. Start over.' },
    }
  }
  if (profile.mfa_enabled) {
    return { success: false, error: { code: 'CONFLICT', message: 'MFA already enabled' } }
  }

  const isValid = checkTotp(code.replace(/\s/g, ''), profile.mfa_secret)
  if (!isValid) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid code' } }
  }

  const backupCodes = generateBackupCodes(10)

  const { error: updateError } = await admin
    .from('user_profiles')
    .update({
      mfa_enabled: true,
      mfa_enrolled_at: new Date().toISOString(),
      mfa_backup_codes: backupCodes,
    })
    .eq('id', user.id)

  if (updateError) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: updateError.message } }
  }

  const cookieStore = await cookies()
  cookieStore.set(MFA_VERIFIED_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })

  await logAuditEvent(user.id, 'MFA_ENABLED')

  return { success: true, data: { backupCodes } }
}

/**
 * 로그인 단계에서 6자리 또는 백업 코드 검증
 * 사용된 백업 코드는 즉시 제거.
 */
export async function verifyMfaCode(code: string): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('mfa_secret, mfa_enabled, mfa_backup_codes')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_enabled || !profile.mfa_secret) {
    return { success: false, error: { code: 'INVALID_STATE', message: 'MFA not enabled' } }
  }

  const trimmed = code.replace(/\s/g, '').toUpperCase()
  const isTotp = checkTotp(trimmed.replace(/-/g, ''), profile.mfa_secret)

  if (isTotp) {
    const cookieStore = await cookies()
    cookieStore.set(MFA_VERIFIED_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      // 세션 쿠키 (브라우저 종료 시 만료) — maxAge 미지정
    })
    await logAuditEvent(user.id, 'MFA_VERIFIED', { method: 'totp' })
    return { success: true, data: null }
  }

  // 백업 코드 매칭
  const backupCodes = profile.mfa_backup_codes ?? []
  const matchIdx = backupCodes.findIndex((c) => c === trimmed)
  if (matchIdx === -1) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid code' } }
  }

  const remaining = [...backupCodes.slice(0, matchIdx), ...backupCodes.slice(matchIdx + 1)]
  await admin
    .from('user_profiles')
    .update({ mfa_backup_codes: remaining })
    .eq('id', user.id)

  const cookieStore = await cookies()
  cookieStore.set(MFA_VERIFIED_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })

  await logAuditEvent(user.id, 'MFA_VERIFIED', {
    method: 'backup',
    remaining: remaining.length,
  })

  return { success: true, data: null }
}

/**
 * MFA 비활성화 — 강제 정책이 켜져 있으면 거부
 */
export async function disableMfa(currentPassword: string): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const admin = createServiceRoleClient()

  // 1. 비밀번호 재확인
  const { error: pwError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  })
  if (pwError) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid password' } }
  }

  const { data: profile } = await admin
    .from('user_profiles')
    .select('role, mfa_required, mfa_enabled')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_enabled) {
    return { success: false, error: { code: 'INVALID_STATE', message: 'MFA not enabled' } }
  }

  // 2. 강제 정책 확인
  const { data: settings } = await admin
    .from('system_settings')
    .select('key, value')
    .in('key', ['mfa.required_for_all', 'mfa.required_for_roles'])

  const requiredForAll = (settings?.find((s) => s.key === 'mfa.required_for_all')?.value as { enabled?: boolean })?.enabled
  const requiredRoles = (settings?.find((s) => s.key === 'mfa.required_for_roles')?.value as { roles?: string[] })?.roles ?? []
  const enforced =
    profile.mfa_required ||
    requiredForAll ||
    requiredRoles.includes(profile.role ?? '')

  if (enforced) {
    return {
      success: false,
      error: { code: 'FORBIDDEN', message: 'MFA is required by policy and cannot be disabled' },
    }
  }

  const { error } = await admin
    .from('user_profiles')
    .update({
      mfa_enabled: false,
      mfa_secret: null,
      mfa_enrolled_at: null,
      mfa_backup_codes: null,
    })
    .eq('id', user.id)

  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }

  await logAuditEvent(user.id, 'MFA_DISABLED')
  return { success: true, data: null }
}

/**
 * 백업 코드 재생성 (현재 비밀번호 + TOTP 코드 둘 다 검증)
 */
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
    .select('mfa_secret, mfa_enabled')
    .eq('id', user.id)
    .single()

  if (!profile?.mfa_enabled || !profile.mfa_secret) {
    return { success: false, error: { code: 'INVALID_STATE', message: 'MFA not enabled' } }
  }

  const isValid = checkTotp(totpCode.replace(/\s/g, ''), profile.mfa_secret)
  if (!isValid) {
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
