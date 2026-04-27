'use server'

/**
 * 인증 Server Actions
 * 참조: D09 §16, §21 (비밀번호 찾기), §22 (MFA), D04 §1~5 보완
 *
 * 플로우:
 *   ① 가입 신청 → user_profiles(approval_status='PENDING', is_active=false) 생성
 *   ② 관리자 승인 → APPROVED + is_active=true (또는 REJECTED + rejection_reason)
 *   ③ 로그인 → MFA 정책 확인 → MFA 설정/검증
 *   ④ 비밀번호 찾기 → password_reset_tokens 생성 + 이메일
 */

import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { ActionResult } from '@solto/shared'
import { headers, cookies } from 'next/headers'

interface RegisterInput {
  email: string
  password: string
  displayName: string
  locale?: 'en' | 'ko' | 'vi' | 'zh_cn'
}

interface RegisterOutput {
  userId: string
}

/**
 * 회원가입 신청 — 관리자 승인 대기 상태로 생성
 */
export async function registerUser(input: RegisterInput): Promise<ActionResult<RegisterOutput>> {
  const supabase = await createServerSupabaseClient()
  const admin = createServiceRoleClient()

  // 1. Supabase Auth 가입
  const { data, error: authError } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
  })

  if (authError || !data.user) {
    return {
      success: false,
      error: { code: 'INTERNAL_ERROR', message: authError?.message ?? 'Registration failed' },
    }
  }

  // 2. user_profiles 생성 (PENDING 상태, is_active=false)
  const { error: profileError } = await admin.from('user_profiles').insert({
    id: data.user.id,
    email: input.email,
    display_name: input.displayName,
    role: 'viewer',
    is_active: false,
    approval_status: 'PENDING',
    location: 'KR',
    locale: input.locale ?? 'en',
    timezone: 'Asia/Seoul',
  })

  if (profileError) {
    console.error('[registerUser] profile insert failed:', profileError.message)
    return {
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Profile creation failed. Please contact admin.' },
    }
  }

  // 3. 감사 이벤트
  const reqHeaders = await headers()
  await admin.from('user_audit_events').insert({
    user_id: data.user.id,
    event_type: 'REGISTERED',
    performed_by: data.user.id,
    metadata: { email: input.email },
    ip_address: reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    user_agent: reqHeaders.get('user-agent') ?? null,
  })

  return { success: true, data: { userId: data.user.id } }
}

/**
 * 비밀번호 재설정 이메일 요청
 * Supabase Auth의 resetPasswordForEmail API 사용
 */
export async function requestPasswordReset(email: string): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const reqHeaders = await headers()
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    reqHeaders.get('origin') ||
    'http://localhost:3000'

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${baseUrl}/reset-password`,
  })

  // 보안: 이메일 존재 여부와 관계없이 동일한 응답 (열거 공격 방지)
  if (error) {
    console.warn('[requestPasswordReset] error:', error.message)
  }

  // 감사 이벤트 — 가능하면 user_id 매칭
  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (profile) {
    await admin.from('user_audit_events').insert({
      user_id: profile.id,
      event_type: 'PASSWORD_RESET_REQUESTED',
      performed_by: profile.id,
      metadata: { email },
      ip_address: reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
      user_agent: reqHeaders.get('user-agent') ?? null,
    })
  }

  return { success: true, data: null }
}

/**
 * 새 비밀번호 설정 (재설정 링크에서 진입)
 * Supabase Auth가 토큰 검증을 자동으로 처리 (URL의 access_token)
 */
export async function updatePassword(newPassword: string): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } }
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword })

  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }

  // 감사 이벤트
  const admin = createServiceRoleClient()
  const reqHeaders = await headers()
  await admin.from('user_audit_events').insert({
    user_id: user.id,
    event_type: 'PASSWORD_CHANGED',
    performed_by: user.id,
    ip_address: reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    user_agent: reqHeaders.get('user-agent') ?? null,
  })

  return { success: true, data: null }
}

/**
 * 로그아웃
 */
export async function signOut(): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { error } = await supabase.auth.signOut()
  if (error) {
    return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }
  }

  // MFA 검증 쿠키 제거 — 다음 로그인 시 재검증 강제
  const cookieStore = await cookies()
  cookieStore.delete('solto.mfa_verified')

  if (user) {
    const admin = createServiceRoleClient()
    await admin.from('user_audit_events').insert({
      user_id: user.id,
      event_type: 'LOGOUT',
      performed_by: user.id,
    })
  }

  return { success: true, data: null }
}
