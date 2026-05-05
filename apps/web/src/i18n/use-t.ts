/**
 * useT / getT — DB 단일 소스 i18n 헬퍼
 *
 * 시그니처: t(key, englishFallback, params?)
 *   - 현재 locale의 번역이 DB에 있으면 사용
 *   - 없거나 'en' locale이면 englishFallback 그대로 반환
 *   - DB는 i18n_terms 테이블 (admin UI에서 사용자가 편집)
 *
 * 사용:
 *   const t = useT('master_prices')        // 클라이언트
 *   const t = await getT('master_prices')  // 서버
 *   t('title', 'Unit Prices')              // → ko: '단가 관리' / en: 'Unit Prices'
 *   t('count', 'You have {n} items', { n: 5 })  // 파라미터 보간
 */

import { useLocale, useTranslations as nextUseTranslations } from 'next-intl'
import { getLocale, getTranslations as nextGetTranslations } from 'next-intl/server'

type TParams = Record<string, string | number | Date>
type TranslationWithHas = {
  (key: string, params?: Record<string, never>): string
  has?: (key: string) => boolean
}

function interpolate(template: string, params?: TParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (full, name) => {
    const v = params[name]
    return v == null ? full : String(v)
  })
}

export type TFn = (key: string, englishFallback?: string, params?: TParams) => string

/** 클라이언트 컴포넌트용 — namespace 단위로 t() 함수 반환 */
export function useT(namespace?: string): TFn {
  // next-intl: 키 누락 시 기본적으로 throw — onError 핸들러가 swallow하지만 결과가 'NS.key' 문자열이 됨
  const locale = useLocale()
  const tInternal = nextUseTranslations(namespace)

  return (key, englishFallback, params) => {
    if (locale === 'en') {
      return interpolate(englishFallback ?? key, params)
    }
    try {
      if ((tInternal as TranslationWithHas).has?.(key) === false) {
        return interpolate(englishFallback ?? key, params)
      }
      const result = tInternal(key, params as Record<string, never>)
      const fullKey = namespace ? `${namespace}.${key}` : key
      // next-intl이 키를 그대로 반환했으면 누락 → fallback 사용
      if (result === fullKey || result === key || result === '') {
        return interpolate(englishFallback ?? key, params)
      }
      return result
    } catch {
      return interpolate(englishFallback ?? key, params)
    }
  }
}

/** 서버 컴포넌트/액션용 */
export async function getT(namespace?: string): Promise<TFn> {
  const locale = await getLocale()
  if (locale === 'en') {
    return (key, englishFallback, params) => interpolate(englishFallback ?? key, params)
  }

  const tInternal = await nextGetTranslations(namespace)

  return (key, englishFallback, params) => {
    try {
      if ((tInternal as TranslationWithHas).has?.(key) === false) {
        return interpolate(englishFallback ?? key, params)
      }
      const result = tInternal(key, params as Record<string, never>)
      const fullKey = namespace ? `${namespace}.${key}` : key
      if (result === fullKey || result === key || result === '') {
        return interpolate(englishFallback ?? key, params)
      }
      return result
    } catch {
      return interpolate(englishFallback ?? key, params)
    }
  }
}
