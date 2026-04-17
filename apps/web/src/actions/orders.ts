'use server'

/**
 * 오더 관리 Server Actions — D09 Screen 01~04
 * 참조: D04 §2 sales_orders, D08 통합 위클리
 *
 * 핵심 플로우: PO 수신 → PO 파싱 → 위클리 반영 → PI 생성
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { getBrandFilter } from '@/lib/rbac'
import type { Database } from '@solto/supabase'

type OrderInsert = Database['public']['Tables']['sales_orders']['Insert']

// ============================================================
// 통합 위클리 (핵심 화면)
// ============================================================

/** 위클리 조회 — D08 38필드, 역할별 브랜드 필터 자동 적용 */
export const getWeeklyOrders = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'vn_sales', 'vn_pdt_mk', 'vn_pdt_quality', 'shipping', 'accounting'] },
  async (input: {
    brand?: string
    status?: string
    season?: string
    factory_id?: string
    sp_id?: string
    search?: string
    page?: number
    pageSize?: number
  }, ctx) => {
    const supabase = await createServerSupabaseClient()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 100
    const from = (page - 1) * pageSize

    let query = supabase
      .from('sales_orders')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order('order_date', { ascending: false })
      .range(from, from + pageSize - 1)

    // 역할 기반 브랜드 필터 (자동)
    const brandFilter = getBrandFilter(ctx)
    if (brandFilter) query = query.in('brand', brandFilter)

    // 사용자 필터
    if (input.brand) query = query.eq('brand', input.brand)
    if (input.status) query = query.eq('status', input.status)
    if (input.season) query = query.eq('season', input.season)
    if (input.factory_id) query = query.eq('factory_id', input.factory_id)
    if (input.sp_id) query = query.eq('sp_id', input.sp_id)
    if (input.search) {
      query = query.or(`po_number.ilike.%${input.search}%,item_name.ilike.%${input.search}%,sp_name.ilike.%${input.search}%`)
    }

    const { data, count, error } = await query
    if (error) throw error

    // 마진 필드 마스킹 (권한 없으면 null)
    const orders = (data ?? []).map(order => ({
      ...order,
      buying_price: ctx.canViewBuyingPrice ? order.buying_price : null,
      selling_price: ctx.canViewSellingPrice ? order.selling_price : null,
      factory_price: ctx.canViewBuyingPrice ? order.factory_price : null,
    }))

    return { orders, total: count ?? 0, page, pageSize }
  }
)

/** 위클리 인라인 수정 — D09 §3.7 */
export const updateOrder = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'], auditAction: 'order.update' },
  async (input: {
    order_id: string
    // D08 38필드 중 편집 가능한 필드들
    status?: string
    factory_id?: string
    factory_name?: string
    confirmed_xmill?: string
    comments?: string
    packing_status?: string
    // TODO: D09 §3.7 인라인 편집 가능 필드 목록 참조
  }) => {
    const { order_id, ...updates } = input
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('sales_orders')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('order_id', order_id)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

/** 새 오더 생성 (수동 입력) */
export const createOrder = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'], auditAction: 'order.create' },
  async (input: {
    brand: string
    sp_id: string
    sp_name: string
    po_number: string
    item_id: string
    item_name: string
    color: string
    order_qty_m: number
    order_date: string
    // TODO: 나머지 필수 필드 — D04 §2.1 sales_orders 참조
  }) => {
    const supabase = await createServerSupabaseClient()

    // order_id 자동 채번: SO-YYYY-NNNNNN
    // TODO: DB sequence 또는 서버 사이드 채번 로직

    const orderId = `SO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
    const { data, error } = await supabase
      .from('sales_orders')
      .insert({
        order_id: orderId,
        brand: input.brand,
        sp_id: input.sp_id,
        po_number: input.po_number,
        item_id: input.item_id,
        color_id: input.color,
        order_qty_m: input.order_qty_m,
        order_date: input.order_date,
        status: 'NEW',
      })
      .select()
      .single()
    if (error) throw error
    return data
  }
)

// ============================================================
// PO 수신/파싱 — D09 Screen 01~02
// ============================================================

/** PO 파일 목록 조회 */
export const getPOFiles = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'] },
  async (input: { status?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase.from('po_files').select('*').order('received_at', { ascending: false })
    if (input.status) query = query.eq('parse_status', input.status)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: PO 파싱 액션 — D06 §3.2~3.3, AI 정규화 엔진 연동
// export const parsePOFile = createAction(...)

// ============================================================
// PI 관리 — D09 Screen 04
// ============================================================

/** PI 목록 조회 */
export const getPIList = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'accounting'] },
  async (input: { sp_id?: string; status?: string }) => {
    const supabase = await createServerSupabaseClient()
    // TODO: PI 전용 테이블이 없으면 sales_orders에서 pi_issued 기준 집계
    // D09 Screen 04 참조
    let query = supabase
      .from('sales_orders')
      .select('sp_id, sp_name, pi_issued, pi_issued_date, brand')
      .is('deleted_at', null)
      .order('sp_name')

    if (input.sp_id) query = query.eq('sp_id', input.sp_id)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: PI 생성/발행 — D09 Screen 04
// export const generatePI = createAction(...)
