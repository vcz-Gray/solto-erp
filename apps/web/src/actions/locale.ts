'use server'

/**
 * Locale 변경 Server Action
 * - 미로그인: 쿠키만 저장
 * - 로그인: user_profiles.locale 업데이트 + 쿠키도 동기화
 */

import { cookies } from 'next/headers'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { ActionResult } from '@solto/shared'

const SUPPORTED = ['en', 'ko', 'vi', 'zh_cn'] as const
type Locale = (typeof SUPPORTED)[number]

const LOCALE_COOKIE = 'solto.locale'

export async function setLocale(locale: string): Promise<ActionResult<{ locale: Locale }>> {
  if (!(SUPPORTED as readonly string[]).includes(locale)) {
    return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid locale' } }
  }
  const lc = locale as Locale

  // 1. 쿠키 저장 (1년)
  const cookieStore = await cookies()
  cookieStore.set(LOCALE_COOKIE, lc, {
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
  })

  // 2. 로그인된 경우 프로필 업데이트
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('user_profiles').update({ locale: lc }).eq('id', user.id)
    }
  } catch {
    // 미로그인은 쿠키만으로 OK
  }

  return { success: true, data: { locale: lc } }
}
