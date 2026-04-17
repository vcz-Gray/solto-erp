'use server'

/**
 * 생산 관리 Server Actions — D09 Screen 05, N1, N3
 * 참조: D04 §3 production_orders/production_lots/film_orders/ink_inventory
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

// ============================================================
// STPO (공장 발주) — D09 Screen 05
// ============================================================

/** STPO 목록 조회 */
export const getProductionOrders = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'vn_pdt_mk', 'executive'] },
  async (input: { status?: string; factory_id?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('production_orders')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (input.status) query = query.eq('status', input.status)
    if (input.factory_id) query = query.eq('factory_id', input.factory_id)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

/** STPO 생성 — 위클리 선택 → 공장 발주 */
export const createProductionOrder = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'], auditAction: 'stpo.create' },
  async (input: {
    order_id: string        // 원 sales_order
    factory_id: string
    factory_name: string
    item_id: string
    color: string
    total_qty_m: number
    ml_deduction_m?: number // ML 우선 소진 — D09 Screen 05
  }) => {
    const supabase = await createServerSupabaseClient()

    // STPO 번호 자동 채번
    const { data: stpoNum } = await supabase.rpc('generate_stpo_number')

    const newQty = input.total_qty_m - (input.ml_deduction_m ?? 0)

    // NOTE: production_orders가 types.ts에 미정의 — supabase gen types 후 타입 안전 전환
    const insertData = {
      stpo_number: stpoNum,
      order_id: input.order_id,
      factory_id: input.factory_id,
      factory_name: input.factory_name,
      item_id: input.item_id,
      color: input.color,
      total_qty_m: input.total_qty_m,
      ml_deduction_m: input.ml_deduction_m ?? 0,
      new_production_qty_m: newQty,
      status: 'ISSUED',
    }
    const { data, error } = await (supabase.from('production_orders') as ReturnType<typeof supabase.from>)
      .insert(insertData as never)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 전사지 — D09 Screen N1
// ============================================================

// TODO: 전사지 5종 수량 조회
// export const getFilmOrders = createAction(...)

// TODO: 전사지 이송 등록
// export const createFilmTransfer = createAction(...)

// ============================================================
// DTP/잉크 — D09 Screen N3
// ============================================================

// TODO: 잉크 재고 조회 (7색 × 4기)
// export const getInkInventory = createAction(...)

// TODO: 잉크 재고 입력
// export const updateInkInventory = createAction(...)
