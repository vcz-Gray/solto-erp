'use server'

/**
 * i18n 관리 Server Actions (admin only)
 * 단일 진실 원천: i18n_terms 테이블
 *
 * 액션:
 *   - listTerms({ namespace?, search? })
 *   - upsertTerm({ termKey, namespace, ko, en?, vi?, zh_cn? })
 *   - bulkUpsertTerms(rows)
 *   - deleteTerm(termKey)
 *   - resetCache()  ← bumpI18nVersion
 *   - listNamespaces()
 *   - coverage()    ← {locale: percent, count}
 */

import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { ActionResult } from '@solto/shared'
import type { Database } from '@solto/supabase/types'
import { revalidatePath } from 'next/cache'
import { bumpI18nVersion } from '@/i18n/db-messages'

type TermRow = Database['public']['Tables']['i18n_terms']['Row']

async function requireAdmin() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, code: 'UNAUTHENTICATED', message: 'No active session' }
  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single()
  if (!profile?.is_active || profile.role !== 'admin') {
    return { ok: false as const, code: 'FORBIDDEN', message: 'Admin role required' }
  }
  return { ok: true as const, actorId: user.id, admin }
}

export async function listTerms(filter?: {
  namespace?: string
  search?: string
}): Promise<ActionResult<{ terms: TermRow[]; total: number }>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  let q = ctx.admin.from('i18n_terms').select('*', { count: 'exact' })
  if (filter?.namespace && filter.namespace !== 'all') {
    q = q.eq('namespace', filter.namespace)
  }
  if (filter?.search) {
    const s = filter.search.replace(/[%_]/g, (m) => `\\${m}`)
    q = q.or(`term_key.ilike.%${s}%,ko.ilike.%${s}%,en.ilike.%${s}%`)
  }
  q = q.order('term_key', { ascending: true }).limit(2000)

  const { data, error, count } = await q
  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  return { success: true, data: { terms: (data as TermRow[]) ?? [], total: count ?? 0 } }
}

export async function listNamespaces(): Promise<ActionResult<string[]>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { data, error } = await ctx.admin
    .from('i18n_terms')
    .select('namespace')
    .order('namespace', { ascending: true })

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  const set = new Set<string>()
  for (const r of data ?? []) set.add(r.namespace)
  return { success: true, data: Array.from(set).sort() }
}

interface UpsertInput {
  termKey: string
  namespace: string
  ko: string
  en?: string | null
  vi?: string | null
  zh_cn?: string | null
  description?: string | null
}

export async function upsertTerm(input: UpsertInput): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  if (!input.termKey || !input.namespace || !input.ko) {
    return {
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'term_key, namespace, ko are required' },
    }
  }

  const { error } = await ctx.admin.from('i18n_terms').upsert(
    {
      term_key: input.termKey,
      namespace: input.namespace,
      ko: input.ko,
      en: input.en ?? null,
      vi: input.vi ?? null,
      zh_cn: input.zh_cn ?? null,
      description: input.description ?? null,
      updated_by: ctx.actorId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'term_key' },
  )

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  bumpI18nVersion()
  revalidatePath('/', 'layout')
  return { success: true, data: null }
}

export async function deleteTerm(termKey: string): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin.from('i18n_terms').delete().eq('term_key', termKey)
  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  bumpI18nVersion()
  revalidatePath('/', 'layout')
  return { success: true, data: null }
}

export async function resetI18nCache(): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  bumpI18nVersion()
  revalidatePath('/', 'layout')
  return { success: true, data: null }
}

export async function coverage(): Promise<
  ActionResult<{ total: number; en: number; ko: number; vi: number; zh_cn: number }>
> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { data, error } = await ctx.admin
    .from('i18n_terms')
    .select('ko, en, vi, zh_cn')

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  const total = data?.length ?? 0
  const en = data?.filter((r) => r.en && r.en.length > 0).length ?? 0
  const ko = data?.filter((r) => r.ko && r.ko.length > 0).length ?? 0
  const vi = data?.filter((r) => r.vi && r.vi.length > 0).length ?? 0
  const zh_cn = data?.filter((r) => r.zh_cn && r.zh_cn.length > 0).length ?? 0

  return { success: true, data: { total, en, ko, vi, zh_cn } }
}

/**
 * 여러 row를 한 번에 upsert — 페이지에서 인라인 편집 후 저장 시 사용
 */
export async function bulkUpsertTerms(rows: UpsertInput[]): Promise<ActionResult<{ count: number }>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  if (rows.length === 0) return { success: true, data: { count: 0 } }

  const payload = rows.map((r) => ({
    term_key: r.termKey,
    namespace: r.namespace,
    ko: r.ko,
    en: r.en ?? null,
    vi: r.vi ?? null,
    zh_cn: r.zh_cn ?? null,
    description: r.description ?? null,
    updated_by: ctx.actorId,
    updated_at: new Date().toISOString(),
  }))

  const { error } = await ctx.admin.from('i18n_terms').upsert(payload, { onConflict: 'term_key' })
  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  bumpI18nVersion()
  revalidatePath('/', 'layout')
  return { success: true, data: { count: rows.length } }
}
