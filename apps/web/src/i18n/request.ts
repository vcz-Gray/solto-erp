/**
 * next-intl 요청 설정
 * 사용자 프로필의 locale을 기반으로 메시지를 로드
 *
 * 흐름:
 *   1. 인증된 사용자: user_profiles.locale 조회
 *   2. 미인증 사용자 (로그인 페이지 등): 쿠키 또는 default(en)
 *   3. 메시지 동적 import (코드 스플릿)
 *
 * 4개 언어: en (default), ko, vi, zh_cn
 */

import { getRequestConfig } from 'next-intl/server'
import { cookies } from 'next/headers'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Database } from '@solto/supabase'
import { getMessages } from '@/i18n/db-messages'

export const SUPPORTED_LOCALES = ['en', 'ko', 'vi', 'zh_cn'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'
export const LOCALE_COOKIE = 'solto.locale'

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  ko: '한국어',
  vi: 'Tiếng Việt',
  zh_cn: '中文 (简体)',
}

function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

export default getRequestConfig(async () => {
  let locale: Locale = DEFAULT_LOCALE

  // 1. 사용자 프로필에서 locale 조회
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      type ProfileLocale = Pick<Database['public']['Tables']['user_profiles']['Row'], 'locale'>
      const { data } = await supabase
        .from('user_profiles')
        .select('locale')
        .eq('id', user.id)
        .single<ProfileLocale>()
      if (data?.locale && isLocale(data.locale)) {
        locale = data.locale
      }
    }
  } catch {
    // 인증 실패는 무시 — 쿠키 또는 default 사용
  }

  // 2. 미인증/프로필 없음 → 쿠키
  if (locale === DEFAULT_LOCALE) {
    const cookieStore = await cookies()
    const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value
    if (cookieLocale && isLocale(cookieLocale)) {
      locale = cookieLocale
    }
  }

  // 3. DB에서 메시지 로드 (캐시 5분, 실패 시 JSON 폴백)
  const messages = await getMessages(locale)

  return { locale, messages }
})
