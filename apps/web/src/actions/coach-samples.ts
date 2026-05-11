'use server'

/**
 * Coach 샘플 오더 — S8
 * 원천: COD-006 (샘플오더정리 726행) + COD-007 (시즌별 재고) + COD __ai-needs #2 #3
 *
 * D09 정합: 신규 사이드바 항목/페이지 없음.
 * dev-chart 페이지 내부의 view 토글로 노출.
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

const READ = ['admin', 'executive', 'coach_order', 'development', 'vn_pdt_mk']

export const getCoachSamples = createAction(
  { requiredRoles: READ },
  async (input: {
    season?: string
    season_stage?: string
    allocation_status?: string
    cm_number?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let q = supabase
      .from('sample_orders')
      .select(
        `*,
         items:item_id(common_name),
         color_variants:color_id(color_name_en, pantone_code),
         business_partners:sp_id(kr_display_name, legal_name)`,
      )
      .order('etd', { ascending: false, nullsFirst: false })
      .limit(2000)
    if (input.season) q = q.eq('season', input.season)
    if (input.allocation_status) q = q.eq('allocation_status', input.allocation_status)
    const { data, error } = await q
    if (error) throw error
    // season_stage / cm_number 컬럼은 마이그레이션 00028 적용 후 사용. 본 라운드 미적용.
    const rows = (data ?? []) as unknown as Array<{
      season_stage?: string | null
      cm_number?: string | null
    }>
    let filtered = rows
    if (input.season_stage) filtered = filtered.filter((r) => r.season_stage === input.season_stage)
    if (input.cm_number) {
      const needle = input.cm_number.toLowerCase()
      filtered = filtered.filter((r) => (r.cm_number ?? '').toLowerCase().includes(needle))
    }
    return filtered
  },
)

export const getCoachSampleKpi = createAction(
  { requiredRoles: READ },
  async (input: { season?: string }) => {
    const supabase = await createServerSupabaseClient()
    let q = supabase.from('sample_orders').select('*')
    if (input.season) q = q.eq('season', input.season)
    const { data, error } = await q
    if (error) throw error
    const rows = (data ?? []) as unknown as Array<{
      allocation_status: 'DONE' | 'PENDING' | null
      season_stage?: string | null
      sr_stock: number | null
      actual_stock: number | null
      season_usage_m?: number | null
      purpose?: string | null
    }>
    const byStage: Record<string, number> = { PROTO: 0, LO: 0, DP2: 0, MW: 0 }
    const byPurpose: Record<string, number> = {}
    let srStockSum = 0
    let actualStockSum = 0
    let usageSum = 0
    const donePending = { DONE: 0, PENDING: 0 } as Record<'DONE' | 'PENDING', number>
    for (const r of rows) {
      const s = (r.season_stage ?? '').toUpperCase()
      if (s in byStage) byStage[s] = (byStage[s] ?? 0) + 1
      if (r.purpose) byPurpose[r.purpose] = (byPurpose[r.purpose] ?? 0) + (r.season_usage_m ?? 0)
      srStockSum += Number(r.sr_stock ?? 0)
      actualStockSum += Number(r.actual_stock ?? 0)
      usageSum += Number(r.season_usage_m ?? 0)
      const a = r.allocation_status
      if (a === 'DONE' || a === 'PENDING') donePending[a] += 1
    }
    return {
      total: rows.length,
      byStage,
      byPurpose,
      srStockSum,
      actualStockSum,
      usageSum,
      stockGap: srStockSum - actualStockSum,
      donePending,
    }
  },
)
