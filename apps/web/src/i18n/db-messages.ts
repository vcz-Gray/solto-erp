/**
 * DB-backed i18n messages loader
 *
 * 단일 진실 원천: i18n_terms 테이블
 * 캐시: 프로세스 메모리 (Map). 5분 TTL + 명시적 무효화.
 * Fallback: DB 실패 시 src/messages/{locale}.json 사용 (개발/배포 안전망)
 *
 * Server Action으로 cache invalidate: bumpI18nVersion()
 */

import { createServiceRoleClient } from '@solto/supabase/admin'
import type { Locale } from '@/i18n/request'

type FlatMessages = Record<string, string>
type NestedMessages = { [key: string]: string | NestedMessages }

const CACHE_TTL_MS = 5 * 60 * 1000
const INLINE_FALLBACK_NAMESPACES = [
  'ai_assistant',
  'auth',
  'backing',
  'bs',
  'codes',
  'common',
  'dashboard',
  'debit_notes',
  'dtp',
  'film',
  'fin_receivables',
  'header',
  'i18n_admin',
  'invoice',
  'labels',
  'master_colors',
  'master_items',
  'master_prices',
  'master_suppliers',
  'menu',
  'ml_inventory',
  'nc',
  'notifications_page',
  'org_chart',
  'pi',
  'po',
  'po_parse',
  'product_codes',
  'product_codes_queue',
  'profile',
  'shipment',
  'stpo',
  'tests',
  'trials',
  'user_mgmt',
  'weekly',
] as const

interface CacheEntry {
  version: number
  loadedAt: number
  messages: NestedMessages
}

const cache = new Map<Locale, CacheEntry>()
let currentVersion = 1

export function bumpI18nVersion() {
  currentVersion += 1
  cache.clear()
}

function unflatten(flat: FlatMessages): NestedMessages {
  const root: NestedMessages = {}
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.')
    let cursor: NestedMessages = root
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i]!
      if (typeof cursor[p] !== 'object' || cursor[p] === null) {
        cursor[p] = {}
      }
      cursor = cursor[p] as NestedMessages
    }
    cursor[parts[parts.length - 1]!] = value
  }
  return root
}

async function loadFromDb(locale: Locale): Promise<FlatMessages> {
  const supabase = createServiceRoleClient()

  // Supabase JS 기본 1000행 제한 우회 — 페이지네이션
  const all: Array<{ term_key: string; ko: string; en: string | null; vi: string | null; zh_cn: string | null }> = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('i18n_terms')
      .select('term_key, ko, en, vi, zh_cn')
      .range(from, from + PAGE - 1)
    if (error) throw error
    if (!data || data.length === 0) break
    all.push(...data)
    if (data.length < PAGE) break
  }

  const flat: FlatMessages = {}
  for (const row of all) {
    const value = (row as Record<string, string | null>)[locale]
    // 누락된 번역은 영어 → 한국어 → key 순으로 폴백
    flat[row.term_key] =
      (value as string | null) ?? row.en ?? row.ko ?? row.term_key
  }
  return flat
}

export async function getMessages(locale: Locale): Promise<NestedMessages> {
  const cached = cache.get(locale)
  const fresh =
    cached &&
    cached.version === currentVersion &&
    Date.now() - cached.loadedAt < CACHE_TTL_MS
  if (cached && fresh) return cached.messages

  // locale === 'en'은 DB hit 불필요 — useT/getT가 코드 내 영어 fallback을 그대로 사용.
  // next-intl은 namespace 자체가 없으면 렌더 중 MISSING_MESSAGE를 로깅하므로
  // 사용 중인 namespace shell만 제공하고 개별 key는 useT/getT fallback으로 처리한다.
  if (locale === 'en') {
    const namespaceShell = Object.fromEntries(
      INLINE_FALLBACK_NAMESPACES.map((namespace) => [namespace, {}]),
    ) as NestedMessages
    cache.set(locale, { version: currentVersion, loadedAt: Date.now(), messages: namespaceShell })
    return namespaceShell
  }

  try {
    const flat = await loadFromDb(locale)
    const nested = unflatten(flat)
    cache.set(locale, {
      version: currentVersion,
      loadedAt: Date.now(),
      messages: nested,
    })
    return nested
  } catch (err) {
    // DB 장애 시 빈 객체 — useT가 영어 fallback을 사용
    console.warn(`[i18n] DB load failed for ${locale}, using inline English fallbacks:`, err)
    return {}
  }
}
