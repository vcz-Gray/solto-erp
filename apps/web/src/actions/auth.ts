'use server'

/**
 * 인증 Server Actions
 * 참조: D09 Screen 16, D03 §4.1 사용자 가입 플로우
 *
 * 플로우: 가입 신청 → user_profiles(is_active=false) 생성 → 관리자 승인 → 활성화
 */

import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { ActionResult } from '@solto/shared'

interface RegisterInput {
  email: string
  password: string
  displayName: string | null
}

interface RegisterOutput {
  userId: string
}

export async function registerUser(input: RegisterInput): Promise<ActionResult<RegisterOutput>> {
  const supabase = await createServerSupabaseClient()

  // 1. Supabase Auth 가입
  const { data, error: authError } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
  })

  if (authError || !data.user) {
    return {
      success: false,
      error: { code: 'INTERNAL_ERROR', message: authError?.message ?? '가입 실패' },
    }
  }

  // 2. user_profiles 생성 (service role — RLS 우회)
  const admin = createServiceRoleClient()
  const { error: profileError } = await admin
    .from('user_profiles')
    .insert({
      id: data.user.id,
      email: input.email,
      display_name: input.displayName,
      role: 'viewer',      // 기본 역할 — 관리자 승인 시 변경
      is_active: false,     // 관리자 승인 전까지 비활성
      location: 'KR',
      locale: 'ko',
      timezone: 'Asia/Seoul',
    })

  if (profileError) {
    console.error('[registerUser] profile insert failed:', profileError.message)
    // Auth 가입은 됐지만 프로필 생성 실패 — 재시도 안내
    return {
      success: false,
      error: { code: 'INTERNAL_ERROR', message: '프로필 생성 실패. 관리자에게 문의하세요.' },
    }
  }

  return {
    success: true,
    data: { userId: data.user.id },
  }
}

/** 로그아웃 */
export async function signOut(): Promise<ActionResult<null>> {
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signOut()

  if (error) {
    return {
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message },
    }
  }

  return { success: true, data: null }
}
