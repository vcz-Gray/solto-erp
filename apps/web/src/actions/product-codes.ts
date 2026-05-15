'use server'

/**
 * 제품 코드 / Description 정규화 — D09 Screen M2
 *  - token_dictionary CRUD
 *  - unmatched_alias_queue 처리 (승인 → item_aliases insert / 거부)
 *  - Description 정규화 헬퍼 (token → canonical)
 *
 * 참조: D06 §3.2 / D04 §8.1 / RPT-001
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'

const READ_ROLES = ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_sales', 'vn_pdt_mk']
const WRITE_ROLES = ['admin', 'mk_order', 'coach_order', 'development']

export type TokenCategory =
  | 'BRAND_PREFIX'
  | 'PRODUCT_TYPE'
  | 'QUALITY'
  | 'THICKNESS'
  | 'WIDTH'
  | 'SIDED'
  | 'BACKING'
  | 'PATTERN'
  | 'MODIFIER'
  | 'SEPARATOR'

export interface TokenRow {
  token_id: number
  token: string
  category: TokenCategory
  canonical_form: string | null
  synonyms: string[] | null
  priority: number
  is_active: boolean
}

// ─── 1. 토큰 사전 CRUD ─────────────────────────────────────────

export const listTokens = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { category?: string; search?: string }) => {
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q = (supabase as unknown as { from: (n: string) => any })
      .from('token_dictionary')
      .select('*')
      .order('priority', { ascending: false })
      .order('token', { ascending: true })
    if (input.category && input.category !== 'all') q = q.eq('category', input.category)
    if (input.search) q = q.ilike('token', `%${input.search}%`)
    const { data, error } = await q
    if (error) throw error
    return { tokens: (data ?? []) as unknown as TokenRow[], total: data?.length ?? 0 }
  },
)

export const upsertToken = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: {
    token_id?: number
    token: string
    category: TokenCategory
    canonical_form?: string | null
    synonyms?: string[] | null
    priority?: number
    is_active?: boolean
  }) => {
    if (!input.token?.trim()) throw new Error('TOKEN_REQUIRED')
    const supabase = await createServerSupabaseClient()
    const payload = {
      token: input.token.trim().toUpperCase(),
      category: input.category,
      canonical_form: input.canonical_form?.trim() || null,
      synonyms: input.synonyms ?? null,
      priority: input.priority ?? 0,
      is_active: input.is_active ?? true,
    }
    if (input.token_id) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as unknown as { from: (n: string) => any })
        .from('token_dictionary')
        .update(payload)
        .eq('token_id', input.token_id)
        .select()
        .single()
      if (error) throw error
      return data as unknown as TokenRow
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as unknown as { from: (n: string) => any })
        .from('token_dictionary')
        .upsert(payload, { onConflict: 'token,category' })
        .select()
        .single()
      if (error) throw error
      return data as unknown as TokenRow
    }
  },
)

export const deleteToken = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { token_id: number }) => {
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as unknown as { from: (n: string) => any })
      .from('token_dictionary')
      .delete()
      .eq('token_id', input.token_id)
    if (error) throw error
    return { ok: true }
  },
)

// ─── 2. 미매칭 확인 큐 ─────────────────────────────────────────

export interface QueueRow {
  queue_id: number
  po_file_id: string | null
  raw_description: string
  raw_color: string | null
  source_sp_id: string | null
  source_brand: string | null
  suggested_item_id: string | null
  suggested_score: number | null
  suggestions: { item_id: string; item_name: string; similarity: number; reason?: string }[] | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  resolved_item_id: string | null
  resolved_by: string | null
  resolved_at: string | null
  rejection_reason: string | null
  created_at: string
  sp_name?: string | null
  suggested_item_name?: string | null
}

export const listQueue = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'all'; page?: number; pageSize?: number }) => {
    const supabase = await createServerSupabaseClient()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 50
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q = (supabase as unknown as { from: (n: string) => any })
      .from('unmatched_alias_queue')
      .select(
        `*,
         business_partners:source_sp_id ( kr_display_name, legal_name ),
         items:suggested_item_id ( common_name )`,
        { count: 'estimated' },
      )
      .order('created_at', { ascending: false })
      .range(from, to)
    if (input.status && input.status !== 'all') q = q.eq('status', input.status)
    const { data, error, count } = await q
    if (error) throw error
    const rows = (data ?? []).map((r: Record<string, unknown>) => {
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string } | null
      const item = r.items as { common_name?: string } | null
      return {
        ...r,
        sp_name: bp?.kr_display_name ?? bp?.legal_name ?? null,
        suggested_item_name: item?.common_name ?? null,
      } as unknown as QueueRow
    })
    return { items: rows, total: count ?? 0 }
  },
)

export const approveQueueItem = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { queue_id: number; item_id: string; register_alias?: boolean }, ctx) => {
    if (!ctx.userId) throw new Error('UNAUTHENTICATED')
    const supabase = await createServerSupabaseClient()
    // 큐 조회
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: q, error: qErr } = await (supabase as unknown as { from: (n: string) => any })
      .from('unmatched_alias_queue')
      .select('*')
      .eq('queue_id', input.queue_id)
      .maybeSingle()
    if (qErr) throw qErr
    if (!q) throw new Error('QUEUE_NOT_FOUND')

    // alias 등록 (옵션 — 기본 true)
    if (input.register_alias !== false) {
      const aliasContext = q.source_brand
        ? { context_type: 'BRAND', context_id: q.source_brand as string }
        : q.source_sp_id
          ? { context_type: 'SP', context_id: q.source_sp_id as string }
          : { context_type: 'INTERNAL', context_id: 'AUTO' }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: aliasErr } = await (supabase as unknown as { from: (n: string) => any })
        .from('item_aliases')
        .upsert(
          {
            item_id: input.item_id,
            context_type: aliasContext.context_type,
            context_id: aliasContext.context_id,
            alias_code: input.item_id,
            alias_name: q.raw_description,
            alias_type: 'PO_DESCRIPTION',
            is_primary: false,
          },
          { onConflict: 'context_type,context_id,alias_code' },
        )
      if (aliasErr && !/duplicate/i.test(aliasErr.message)) throw aliasErr
    }

    // 큐 처리
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: updErr } = await (supabase as unknown as { from: (n: string) => any })
      .from('unmatched_alias_queue')
      .update({
        status: 'APPROVED',
        resolved_item_id: input.item_id,
        resolved_by: ctx.userId,
        resolved_at: new Date().toISOString(),
      })
      .eq('queue_id', input.queue_id)
    if (updErr) throw updErr
    return { ok: true }
  },
)

export const rejectQueueItem = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { queue_id: number; reason?: string }, ctx) => {
    if (!ctx.userId) throw new Error('UNAUTHENTICATED')
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as unknown as { from: (n: string) => any })
      .from('unmatched_alias_queue')
      .update({
        status: 'REJECTED',
        rejection_reason: input.reason ?? null,
        resolved_by: ctx.userId,
        resolved_at: new Date().toISOString(),
      })
      .eq('queue_id', input.queue_id)
    if (error) throw error
    return { ok: true }
  },
)

// ─── 3. PO parser 통합 헬퍼 (서비스 롤로 호출됨) ────────────────

/** rawDescription 토큰 정규화 — token_dictionary canonical_form/synonyms로 치환 */
export async function normalizeDescription(raw: string): Promise<string> {
  const supabase = createServiceRoleClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: tokens } = await (supabase as unknown as { from: (n: string) => any })
    .from('token_dictionary')
    .select('token, canonical_form, synonyms, priority')
    .eq('is_active', true)
    .order('priority', { ascending: false })
  if (!tokens || tokens.length === 0) return raw
  let out = raw
  for (const t of tokens as { token: string; canonical_form: string | null; synonyms: string[] | null }[]) {
    if (!t.canonical_form) continue
    const candidates = [t.token, ...(t.synonyms ?? [])]
    for (const c of candidates) {
      if (!c) continue
      const re = new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi')
      out = out.replace(re, t.canonical_form)
    }
  }
  return out
}

/** PO parser가 매칭 실패한 description을 큐에 적재 */
export async function enqueueUnmatched(input: {
  po_file_id: string | null
  raw_description: string
  raw_color: string | null
  source_sp_id: string | null
  source_brand: string | null
  suggested_item_id: string | null
  suggested_score: number | null
  suggestions: { item_id: string; item_name: string; similarity: number; reason?: string }[]
}): Promise<void> {
  const supabase = createServiceRoleClient()
  // 동일 description+sp PENDING 중복 방지 (unique index 의존)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as unknown as { from: (n: string) => any })
    .from('unmatched_alias_queue')
    .insert({
      po_file_id: input.po_file_id,
      raw_description: input.raw_description,
      raw_color: input.raw_color,
      source_sp_id: input.source_sp_id,
      source_brand: input.source_brand,
      suggested_item_id: input.suggested_item_id,
      suggested_score: input.suggested_score,
      suggestions: input.suggestions,
      status: 'PENDING',
    } as never)
  if (error && !/duplicate|unique/i.test(error.message)) {
    console.warn('[enqueueUnmatched] insert failed:', error.message)
  }
}
