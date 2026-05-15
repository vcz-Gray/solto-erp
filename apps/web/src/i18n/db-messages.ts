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

  // 필요한 컬럼만 SELECT — payload 절감.
  // ko 는 항상 fallback 으로 필요. en 은 비-en 로케일의 2차 fallback.
  const cols =
    locale === 'ko'
      ? 'term_key, ko'
      : locale === 'en'
        ? 'term_key, en, ko'
        : `term_key, ${locale}, en, ko`

  const all: Array<Record<string, string | null>> = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('i18n_terms')
      .select(cols)
      .range(from, from + PAGE - 1)
    if (error) throw error
    if (!data || data.length === 0) break
    all.push(...(data as unknown as Array<Record<string, string | null>>))
    if (data.length < PAGE) break
  }

  const flat: FlatMessages = {}
  for (const row of all) {
    const value = row[locale]
    flat[row.term_key as string] =
      value ?? row.en ?? row.ko ?? (row.term_key as string)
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

  // 모든 locale (en 포함) DB 로드 — i18n_terms 의 해당 locale 컬럼 사용.
  // en 컬럼이 비어있으면 ko → key 순으로 폴백 (loadFromDb 내부 처리)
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
    console.warn(`[i18n] DB load failed for ${locale}, using inline fallbacks:`, err)
    // 장애 시: 사용 namespace shell 만이라도 제공 (next-intl MISSING_NAMESPACE 방지)
    return Object.fromEntries(
      INLINE_FALLBACK_NAMESPACES.map((ns) => [ns, {}]),
    ) as NestedMessages
  }
}
