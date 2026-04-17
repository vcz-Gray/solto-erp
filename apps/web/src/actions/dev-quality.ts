'use server'

/**
 * 개발/품질 Server Actions — D09 Screen 11~14, N2, N4
 * 참조: D04 §6~7 color_trials/test_results/non_conformances/inspections
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

// ============================================================
// 컬러 트라이얼 — D09 Screen 11
// ============================================================

/** 트라이얼 목록 조회 */
export const getColorTrials = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_pdt_mk', 'vn_dev'] },
  async (input: { brand?: string; status?: string; season?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('color_trials')
      .select('*')
      .order('submitted_at', { ascending: false })

    if (input.brand) query = query.eq('brand', input.brand)
    if (input.status) query = query.eq('status', input.status)
    if (input.season) query = query.eq('season', input.season)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: 트라이얼 등록
// TODO: MK Comment AI 요약 — D06 §3.5, INT-005 MK개발팀 #2

// ============================================================
// 테스트 결과 — D09 Screen 12
// ============================================================

/** 테스트 결과 목록 */
export const getTestResults = createAction(
  { requiredRoles: ['admin', 'development', 'vn_pdt_quality', 'vn_pdt_mk', 'executive'] },
  async (input: { item_id?: string; test_lab?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('test_results')
      .select('*')
      .order('test_date', { ascending: false })

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.test_lab) query = query.eq('test_lab', input.test_lab)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// ============================================================
// NC 관리 — D09 Screen 13
// ============================================================

/** NC 목록 */
export const getNonConformances = createAction(
  { requiredRoles: ['admin', 'development', 'vn_pdt_quality', 'shipping', 'executive'] },
  async (input: { stage?: string; status?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('non_conformances')
      .select('*')
      .order('detected_at', { ascending: false })

    if (input.stage) query = query.eq('stage', input.stage)
    if (input.status) query = query.eq('status', input.status)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// ============================================================
// ML (잔여재고) — D09 Screen 14
// ============================================================

/** ML 재고 목록 */
export const getMLInventory = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'vn_pdt_mk', 'vn_pdt_quality', 'executive'] },
  async (input: { item_id?: string; has_stock?: boolean }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('ml_inventory')
      .select('*')
      .order('item_id')

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.has_stock) query = query.gt('current_qty_m', 0)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: ML 리컬러 상태 업데이트
// export const updateMLRecolor = createAction(...)

// ============================================================
// Backing 재고 — D09 Screen N4
// ============================================================

// TODO: Backing 재고 조회/업데이트
// export const getBackingInventory = createAction(...)
