import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'

/**
 * 이메일 매직링크 콜백
 *   - Supabase가 발급한 OTP/매직링크의 token_hash 또는 code 처리
 *   - 세션 발급 후 solto.mfa_verified 쿠키 설정 → 대시보드 진입
 *
 * 매직링크는 이메일 OTP 입력과 동등한 인증 — 둘 중 하나만 통과하면 로그인 완료.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type')
  const next = url.searchParams.get('next') ?? '/'

  const supabase = await createServerSupabaseClient()

  let success = false
  let userId: string | null = null

  if (code) {
    // OAuth/PKCE 플로우
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      success = true
      userId = data.user.id
    }
  } else if (tokenHash && type) {
    // 매직링크/OTP 토큰 플로우
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as 'magiclink' | 'email' | 'recovery' | 'invite',
    })
    if (!error && data.user) {
      success = true
      userId = data.user.id
    }
  }

  if (success && userId) {
    // 활성 사용자인지 확인
    const admin = createServiceRoleClient()
    const { data: profile } = await admin
      .from('user_profiles')
      .select('is_active, mfa_email_enabled')
      .eq('id', userId)
      .single()

    if (profile?.is_active) {
      // MFA 통과 표시 — 매직링크 클릭은 이메일 소유 증명이므로 MFA 충족
      const cookieStore = await cookies()
      cookieStore.set('solto.mfa_verified', '1', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      })

      // 감사 로그
      await admin.from('user_audit_events').insert({
        user_id: userId,
        event_type: 'MFA_VERIFIED',
        performed_by: userId,
        metadata: { method: 'magiclink' },
      })

      return NextResponse.redirect(new URL(next, url.origin))
    }

    return NextResponse.redirect(new URL('/pending', url.origin))
  }

  return NextResponse.redirect(new URL('/login?error=callback', url.origin))
}
