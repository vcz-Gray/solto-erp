'use server'

/**
 * 오더 관리 Server Actions — D09 Screen 03 (통합 위클리)
 * 참조: D04 §2 sales_orders, D08 통합 위클리 38필드
 */

import { createAction } from '@/lib/action-wrapper'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { getBrandFilter } from '@/lib/rbac'
import { logAudit, logOrderEvent } from '@/lib/audit'
import { assertAllowedTransition } from '@/lib/order-status-fsm'
import { revalidatePath } from 'next/cache'
import type { Database } from '@solto/supabase'

const getSupabase = () => createServiceRoleClient()
type SalesOrderRow = Database['public']['Tables']['sales_orders']['Row']

const READ_ROLES = ['admin', 'executive', 'mk_order', 'coach_order', 'vn_sales', 'vn_pdt_mk', 'vn_pdt_quality', 'shipping', 'accounting']
const WRITE_ROLES = ['admin', 'mk_order', 'coach_order']

export interface WeeklyOrderRow extends Omit<SalesOrderRow, 'custom_fields'> {
  sp_name: string | null
  item_name: string | null
  color_name: string | null
  factory_name: string | null
  /** SP 마스터의 display_color — 위클리 행 배경 자동 매핑 */
  sp_display_color: string | null
  /** 사용자 커스텀 필드 (sparse jsonb) */
  custom_fields: Record<string, unknown> | null
  /** 현재 사용자의 행 라벨 컬러 (Mac Finder 태그) — 동일 쿼리에서 임베드 조회로 즉시 렌더 */
  user_row_label: 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray' | null
}

// ============================================================
// 위클리 조회 — D09 §3.9 GET /api/weekly
// ============================================================

export const getWeeklyOrders = createAction(
  { requiredRoles: READ_ROLES },
  async (
    input: {
      brand?: string
      status?: string
      season?: string
      factory_id?: string
      sp_id?: string
      search?: string
      date_from?: string
      date_to?: string
      ml_only?: boolean
      unassigned_only?: boolean
      sort_field?: string
      sort_dir?: 'asc' | 'desc'
      page?: number
      pageSize?: number
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = Math.min(input.pageSize ?? 100, 200)
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let q = supabase
      .from('sales_orders')
      .select(
        `*,
         business_partners:sp_id ( kr_display_name, legal_name, display_color ),
         items:item_id ( common_name ),
         color_variants:color_id ( color_name_en, color_name_zh_cn ),
         factory:factory_id ( kr_display_name, legal_name )`,
        { count: 'estimated' },
      )
      .is('deleted_at', null)
      .order(input.sort_field ?? 'order_date', { ascending: input.sort_dir === 'asc' })
      .range(from, to)

    // 역할 기반 브랜드 필터
    const brandFilter = getBrandFilter(ctx)
    if (brandFilter && brandFilter.length > 0) q = q.in('brand', brandFilter)

    if (input.brand) q = q.eq('brand', input.brand)
    if (input.status) q = q.eq('status', input.status)
    if (input.season) q = q.eq('season', input.season)
    if (input.factory_id) q = q.eq('factory_id', input.factory_id)
    if (input.sp_id) q = q.eq('sp_id', input.sp_id)
    if (input.date_from) q = q.gte('order_date', input.date_from)
    if (input.date_to) q = q.lte('order_date', input.date_to)
    if (input.ml_only) q = q.eq('ml_flag', true)
    if (input.unassigned_only) q = q.is('factory_id', null)
    if (input.search) {
      const s = input.search
      q = q.or(`po_number.ilike.%${s}%,order_id.ilike.%${s}%,item_id.ilike.%${s}%`)
    }

    const { data, error, count } = await q
    if (error) throw error

    // 같은 라운드트립에서 현재 사용자의 행 라벨 임베드 — 클라이언트 분리 쿼리 제거 (Mac Finder 태그)
    const orderIds = (data ?? []).map((r) => r.order_id)
    const labelMap = new Map<string, WeeklyOrderRow['user_row_label']>()
    if (orderIds.length > 0 && ctx.userId) {
      const { data: labels } = await (supabase as unknown as {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        from: (n: string) => any
      })
        .from('user_row_labels')
        .select('record_id, color')
        .eq('user_id', ctx.userId)
        .eq('table_name', 'sales_orders')
        .in('record_id', orderIds)
      for (const l of (labels ?? []) as Array<{ record_id: string; color: string }>) {
        labelMap.set(l.record_id, l.color as WeeklyOrderRow['user_row_label'])
      }
    }

    type Row = NonNullable<typeof data>[number]
    const orders: WeeklyOrderRow[] = (data ?? []).map((r: Row) => {
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string; display_color?: string } | null
      const item = r.items as { common_name?: string } | null
      const cv = r.color_variants as { color_name_en?: string; color_name_zh_cn?: string } | null
      const fac = (r as { factory?: { kr_display_name?: string; legal_name?: string } | null }).factory ?? null
      const masked = {
        ...r,
        buying_price: ctx.canViewBuyingPrice ? r.buying_price : null,
        selling_price: ctx.canViewSellingPrice ? r.selling_price : null,
        factory_price: ctx.canViewBuyingPrice ? r.factory_price : null,
      } as SalesOrderRow
      return {
        ...masked,
        sp_name: bp?.kr_display_name ?? bp?.legal_name ?? null,
        sp_display_color: bp?.display_color ?? null,
        item_name: item?.common_name ?? null,
        color_name: cv?.color_name_en ?? cv?.color_name_zh_cn ?? null,
        factory_name: fac?.kr_display_name ?? fac?.legal_name ?? null,
        custom_fields: ((r as unknown as { custom_fields?: Record<string, unknown> | null }).custom_fields) ?? {},
        user_row_label: labelMap.get(r.order_id) ?? null,
      }
    })

    // aggregates
    const total_qty = orders.reduce((s, o) => s + (Number(o.order_qty_m) || 0), 0)
    const total_selling = orders.reduce(
      (s, o) => s + (Number(o.selling_price ?? 0) * Number(o.order_qty_m ?? 0)),
      0,
    )
    const total_buying = orders.reduce(
      (s, o) => s + (Number(o.buying_price ?? 0) * Number(o.order_qty_m ?? 0)),
      0,
    )
    const margin_amount = total_selling - total_buying
    const margin_pct = total_selling > 0 ? (margin_amount / total_selling) * 100 : 0

    return {
      orders,
      total: count ?? orders.length,
      page,
      pageSize,
      aggregates: { total_qty, total_selling, total_buying, margin_amount, margin_pct },
    }
  },
)

// ============================================================
// 인라인 편집 — D09 §3.7 / §3.9 PATCH (낙관적 잠금)
// ============================================================

const EDITABLE_FIELDS = new Set([
  'status',
  'order_qty_m',
  'selling_price',
  'base_price',     // INT-011 §4 — 기준 단가
  'surcharge',      // INT-011 §4 — 서차지
  'price_note',     // 단가 메모
  'buying_price',
  'factory_id',
  'confirmed_xmill',
  'sp_request_date',
  'ship_to_destination',
  'ship_mode',
  'invoice_number',
  'pi_issued',
  'shipped_qty_m',
  'actual_ship_date',
  'packing_status',
  'comments',
  'division',
  'order_priority',
  // D04e §2 신규 8필드
  'of_mois',
  'mk_registered_at',
  'std_status',
  'shipped_without_std',
  'add_coh_code',
  'bulk_status',
  'lead_time_weeks',
  'row_color_override',
  'custom_notes',
])

export const updateOrder = createAction(
  { requiredRoles: WRITE_ROLES },
  async (
    input: {
      order_id: string
      field: string
      value: unknown
      /** 낙관적 잠금 — 이 시간 이후 수정되었으면 409 */
      if_unmodified_since?: string
      reason?: string
    },
    ctx,
  ) => {
    // 커스텀 필드: field === 'custom__<key>' → custom_fields JSONB 머지
    const isCustom = input.field.startsWith('custom__')
    const customKey = isCustom ? input.field.slice('custom__'.length) : null
    if (!isCustom && !EDITABLE_FIELDS.has(input.field)) {
      throw new Error(`FIELD_NOT_EDITABLE: ${input.field}`)
    }
    const supabase = getSupabase()

    // 변경 전 조회
    const { data: before, error: bErr } = await supabase
      .from('sales_orders')
      .select('*')
      .eq('order_id', input.order_id)
      .single()
    if (bErr) throw bErr

    // 낙관적 잠금
    if (input.if_unmodified_since && before.updated_at) {
      if (new Date(before.updated_at) > new Date(input.if_unmodified_since)) {
        throw new Error('CONFLICT: order has been modified by another user')
      }
    }

    // 상태 전이 가드 (D02 FSM) — 인라인 편집으로 잘못된 전이 차단
    if (input.field === 'status') {
      assertAllowedTransition(before.status as string | null, String(input.value))
    }

    const update: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      updated_by: ctx.userId ?? null,
    }
    if (isCustom && customKey) {
      const existing = ((before as unknown as { custom_fields?: Record<string, unknown> | null }).custom_fields) ?? {}
      const next = { ...existing }
      if (input.value == null || input.value === '') delete next[customKey]
      else next[customKey] = input.value
      update.custom_fields = next
    } else {
      update[input.field] = input.value
    }

    const { data: after, error } = await supabase
      .from('sales_orders')
      .update(update)
      .eq('order_id', input.order_id)
      .select()
      .single()
    if (error) throw error

    // order_events + audit_log
    const beforeVal = isCustom && customKey
      ? ((before as unknown as { custom_fields?: Record<string, unknown> | null }).custom_fields ?? {})[customKey] ?? null
      : (before as Record<string, unknown>)[input.field]
    await logOrderEvent({
      order_id: input.order_id,
      event_type: input.field === 'status' ? 'STATUS_CHANGED' : 'UPDATED',
      user_id: ctx.userId ?? null,
      from_status: input.field === 'status' ? (before.status as string) : null,
      to_status: input.field === 'status' ? (input.value as string) : null,
      field_changes: [{ field: input.field, from: beforeVal, to: input.value }],
      notes: input.reason ?? null,
    })

    await logAudit({
      table_name: 'sales_orders',
      record_id: input.order_id,
      action: 'UPDATE',
      user_id: ctx.userId ?? null,
      before: { [input.field]: beforeVal },
      after: { [input.field]: input.value },
    })

    revalidatePath('/weekly')
    return after
  },
)

// ============================================================
// INT-011 §4 — 위클리 행 단가 일괄 갱신 (base + surcharge → final 재계산)
// ============================================================

export const updateOrderPrice = createAction(
  { requiredRoles: WRITE_ROLES },
  async (
    input: {
      order_id: string
      base_price?: number | null
      surcharge?: number | null
      price_note?: string | null
      reason?: string
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const { data: before, error: bErr } = await supabase
      .from('sales_orders')
      .select('order_id, base_price, surcharge, selling_price, price_note')
      .eq('order_id', input.order_id)
      .single()
    if (bErr || !before) throw new Error(`order not found: ${input.order_id}`)

    const nextBase = input.base_price ?? before.base_price ?? before.selling_price ?? 0
    const nextSurcharge = input.surcharge ?? before.surcharge ?? 0
    const nextFinal = Number(nextBase) + Number(nextSurcharge)

    const { data: after, error } = await supabase
      .from('sales_orders')
      .update({
        base_price: nextBase,
        surcharge: nextSurcharge,
        selling_price: nextFinal,
        price_note: input.price_note ?? before.price_note ?? null,
        updated_at: new Date().toISOString(),
        updated_by: ctx.userId ?? null,
      })
      .eq('order_id', input.order_id)
      .select()
      .single()
    if (error) throw error

    await logAudit({
      table_name: 'sales_orders',
      record_id: input.order_id,
      action: 'UPDATE',
      user_id: ctx.userId ?? null,
      before: {
        base_price: before.base_price,
        surcharge: before.surcharge,
        selling_price: before.selling_price,
        price_note: before.price_note,
      },
      after: {
        base_price: nextBase,
        surcharge: nextSurcharge,
        selling_price: nextFinal,
        price_note: input.price_note ?? before.price_note ?? null,
      },
      comment: input.reason ?? undefined,
    })

    revalidatePath('/weekly')
    return after
  },
)

// ============================================================
// 신규 오더 (수동) — D09 §3.4 + 3.11
// ============================================================

export const createOrder = createAction(
  { requiredRoles: WRITE_ROLES },
  async (
    input: {
      brand: string
      sp_id: string
      po_number: string
      item_id: string
      color_id: string
      order_qty_m: number
      order_date?: string
      sp_request_date?: string | null
      selling_price?: number
      selling_currency?: string
      division?: string | null
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const orderId = `SO-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`

    const { data, error } = await supabase
      .from('sales_orders')
      .insert({
        order_id: orderId,
        brand: input.brand,
        sp_id: input.sp_id,
        po_number: input.po_number,
        item_id: input.item_id,
        color_id: input.color_id,
        order_qty_m: input.order_qty_m,
        shipped_qty_m: 0,
        open_qty_m: input.order_qty_m,
        unit: 'm',
        selling_price: input.selling_price ?? null,
        selling_currency: input.selling_currency ?? 'USD',
        order_date: input.order_date ?? new Date().toISOString().slice(0, 10),
        sp_request_date: input.sp_request_date ?? null,
        division: input.division ?? null,
        status: 'DRAFT',
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error

    await logOrderEvent({
      order_id: orderId,
      event_type: 'CREATED',
      user_id: ctx.userId ?? null,
      notes: 'Created manually',
    })
    revalidatePath('/weekly')
    return data
  },
)

// ============================================================
// Sub-line 분할 — INT-010 §1.3, §4.4, §7.2-7.3
// 부모 또는 형제(자식) 어느 행이든 source 로 카피 → 신규 자식 생성.
// 부모 row 수량은 PO 진실의 원천으로 불변.
// ============================================================

const SPLIT_REASONS = ['PRICE', 'SHIPMENT', 'FACTORY', 'DELIVERY', 'DESTINATION', 'STOCK', 'COLOR', 'MANUAL'] as const
export type SplitReason = (typeof SPLIT_REASONS)[number]

export const splitOrder = createAction(
  { requiredRoles: WRITE_ROLES },
  async (
    input: {
      source_order_id: string
      split_reason: SplitReason
      split_note?: string | null
      // 신규 자식의 조정 가능 필드 (모두 optional, 미지정 시 source 값 그대로 복사)
      order_qty_m: number
      price_list_item_id?: number | null
      color_id?: string | null
      division?: string | null
      sp_request_date?: string | null
      ship_to_destination?: string | null
      factory_id?: string | null
      thickness?: string | null
    },
    ctx,
  ) => {
    if (!SPLIT_REASONS.includes(input.split_reason)) {
      throw new Error(`INVALID_SPLIT_REASON: ${input.split_reason}`)
    }
    if (!(input.order_qty_m > 0)) {
      throw new Error('INVALID_QTY: order_qty_m must be > 0')
    }
    const supabase = getSupabase()

    // 1) source 행 조회 (부모 또는 자식 모두 허용)
    const { data: source, error: srcErr } = await supabase
      .from('sales_orders')
      .select('*')
      .eq('order_id', input.source_order_id)
      .single()
    if (srcErr || !source) throw new Error(`SOURCE_NOT_FOUND: ${input.source_order_id}`)

    // 2) 부모 결정 — source 가 부모면 자기 자신, 자식이면 그 부모
    const parentOrderId = (source as { parent_order_id: string | null }).parent_order_id ?? source.order_id

    // 3) master 단가 재해석 (지정 시) — INT-010 §4.2
    let sellingPrice = (source as { selling_price: number | null }).selling_price
    let sellingCurrency = (source as { selling_currency: string | null }).selling_currency
    let priceListItemId = (source as { price_list_item_id: number | null }).price_list_item_id
    let priceSource = (source as { price_source: string | null }).price_source
    if (input.price_list_item_id && input.price_list_item_id !== priceListItemId) {
      const { data: pli, error: pliErr } = await supabase
        .from('price_list_items')
        .select('pli_id, item_id, price, price_source, price_lists!inner(currency)')
        .eq('pli_id', input.price_list_item_id)
        .single()
      if (pliErr || !pli) throw new Error(`INVALID_PRICE_LIST_ITEM: ${input.price_list_item_id}`)
      if (pli.item_id !== (source as { item_id: string }).item_id) {
        throw new Error('PRICE_ITEM_MISMATCH: 선택한 단가가 source 와 다른 아이템')
      }
      sellingPrice = Number(pli.price)
      sellingCurrency = (pli.price_lists as unknown as { currency?: string } | null)?.currency ?? 'USD'
      priceListItemId = pli.pli_id
      priceSource = pli.price_source ?? 'NEW'
    }

    // 4) 자식 신규 order_id 생성 + 순번 계산
    const { data: sibs } = await supabase
      .from('sales_orders')
      .select('sub_line_no')
      .eq('parent_order_id', parentOrderId)
    const nextNo =
      ((sibs ?? []).reduce((m, r) => Math.max(m, Number((r as { sub_line_no?: number }).sub_line_no ?? 0)), 0) || 0) +
      1
    const childId = `SO-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`

    // 5) 자식 INSERT (source 값 복사 + 사용자 조정값 덮어쓰기)
    const src = source as Record<string, unknown>
    const childPayload: Record<string, unknown> = {
      order_id: childId,
      parent_order_id: parentOrderId,
      source_order_id: input.source_order_id,
      sub_line_no: nextNo,
      split_reason: input.split_reason,
      split_note: input.split_note ?? null,
      brand: src.brand,
      sp_id: src.sp_id,
      po_number: src.po_number,
      item_id: src.item_id,
      color_id: input.color_id ?? src.color_id,
      order_qty_m: input.order_qty_m,
      shipped_qty_m: 0,
      unit: 'm',
      selling_price: sellingPrice,
      selling_currency: sellingCurrency,
      price_list_item_id: priceListItemId,
      price_source: priceSource,
      price_snapshot_at: new Date().toISOString(),
      po_raw_unit_price: src.po_raw_unit_price,
      po_raw_currency: src.po_raw_currency,
      division: input.division !== undefined ? input.division : src.division,
      thickness: input.thickness !== undefined ? input.thickness : src.thickness,
      sp_request_date: input.sp_request_date !== undefined ? input.sp_request_date : src.sp_request_date,
      ship_to_destination:
        input.ship_to_destination !== undefined ? input.ship_to_destination : src.ship_to_destination,
      factory_id: input.factory_id !== undefined ? input.factory_id : src.factory_id,
      order_date: new Date().toISOString().slice(0, 10),
      // 자식은 부모/형제 status 상속 (PI 발행된 라인을 분할하면 자식도 CONFIRMED)
      status: (src.status as string | null) ?? 'DRAFT',
      created_by: ctx.userId ?? null,
    }

    const { data: child, error: insErr } = await supabase
      .from('sales_orders')
      .insert(childPayload as never)
      .select()
      .single()
    if (insErr) throw insErr

    // 6) 감사 로그 + order_events
    await logOrderEvent({
      order_id: childId,
      event_type: 'SPLIT',
      user_id: ctx.userId ?? null,
      notes: `Split from ${input.source_order_id} (reason=${input.split_reason})${input.split_note ? ` — ${input.split_note}` : ''}`,
    })
    await logAudit({
      table_name: 'sales_orders',
      record_id: childId,
      action: 'SPLIT',
      user_id: ctx.userId ?? null,
      before: { source_order_id: input.source_order_id },
      after: { parent_order_id: parentOrderId, qty: input.order_qty_m, reason: input.split_reason },
    })

    revalidatePath('/weekly')
    return child
  },
)

/** 자식 라인 삭제 → 부모.is_split 자동 갱신은 트리거가 처리 */
export const unsplitOrder = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { child_order_id: string }, ctx) => {
    const supabase = getSupabase()
    const { data: child, error: getErr } = await supabase
      .from('sales_orders')
      .select('order_id, parent_order_id, status')
      .eq('order_id', input.child_order_id)
      .single()
    if (getErr || !child) throw new Error(`CHILD_NOT_FOUND: ${input.child_order_id}`)
    if (!child.parent_order_id) throw new Error('NOT_A_CHILD: this row is not a sub-line')

    // soft delete (deleted_at 사용 — 트리거가 부모 is_split 동기화)
    const { error: delErr } = await supabase
      .from('sales_orders')
      .update({ deleted_at: new Date().toISOString() })
      .eq('order_id', input.child_order_id)
    if (delErr) throw delErr

    await logOrderEvent({
      order_id: input.child_order_id,
      event_type: 'UNSPLIT',
      user_id: ctx.userId ?? null,
      notes: `Sub-line removed (parent ${child.parent_order_id})`,
    })
    revalidatePath('/weekly')
    return { ok: true }
  },
)

/** 부모 행의 자식 할당 합계/잔여/상태 조회 (위클리 부모 칩 표시용) */
export const getOrderAllocation = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { parent_order_id: string }) => {
    const supabase = getSupabase()
    const { data, error } = await (supabase as unknown as {
      from: (n: string) => ReturnType<typeof supabase.from>
    })
      .from('sales_order_allocation')
      .select('*')
      .eq('parent_order_id', input.parent_order_id)
      .maybeSingle()
    if (error) throw error
    return data as {
      parent_order_id: string
      parent_qty: number
      allocated_qty: number
      remaining_qty: number
      child_count: number
      allocation_status: 'NONE' | 'UNDER' | 'COMPLETE' | 'OVER'
    } | null
  },
)

// ============================================================
// 오더 이력 — order_events + audit_log 통합
// ============================================================

export const getOrderHistory = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { order_id: string; limit?: number }) => {
    const supabase = getSupabase()
    const { data: events, error } = await supabase
      .from('order_events')
      .select('*, user_profiles:user_id ( display_name, email )')
      .eq('order_id', input.order_id)
      .order('created_at', { ascending: false })
      .limit(input.limit ?? 100)
    if (error) throw error
    return events ?? []
  },
)

// ============================================================
// 벌크 액션 — D09 §3.9 POST /api/weekly/bulk-action
// CREATE_PI / CREATE_STPO / SEND_ALLOCATION / EXPORT_EXCEL
// ============================================================

export const bulkAction = createAction(
  { requiredRoles: WRITE_ROLES },
  async (
    input: {
      action: 'CREATE_PI' | 'CREATE_STPO' | 'SEND_ALLOCATION' | 'EXPORT_EXCEL'
      order_ids: string[]
      params?: Record<string, unknown>
    },
    ctx,
  ) => {
    if (input.order_ids.length === 0) throw new Error('NO_ORDERS_SELECTED')

    if (input.action === 'CREATE_PI') {
      // 라우팅 권한만 확인 — 실제 PI 생성은 Phase 5의 createPi가 처리.
      // 여기선 단일 SP/브랜드 + 분할 부모 라인 차단 검증.
      const supabase = getSupabase()
      const { data, error } = await supabase
        .from('sales_orders')
        .select('order_id, sp_id, brand, pi_issued, is_split, parent_order_id')
        .in('order_id', input.order_ids)
      if (error) throw error
      const issued = (data ?? []).filter((o) => o.pi_issued)
      if (issued.length > 0) {
        throw new Error(`ALREADY_ISSUED: ${issued.length} order(s) already have PI`)
      }
      const splitParents = (data ?? []).filter(
        (o) => (o as { is_split?: boolean }).is_split && !(o as { parent_order_id?: string }).parent_order_id,
      )
      if (splitParents.length > 0) {
        throw new Error(
          `SPLIT_PARENT_NOT_ALLOWED: 분할된 부모 라인은 PI 발행 대상이 아닙니다 (자식 sub-line 선택 필요): ${splitParents.map((o) => o.order_id).join(', ')}`,
        )
      }
      const sps = new Set((data ?? []).map((o) => o.sp_id))
      const brands = new Set((data ?? []).map((o) => o.brand))
      if (sps.size > 1) throw new Error('MIXED_SP: PI must be created per single SP')
      if (brands.size > 1) throw new Error('MIXED_BRAND: PI must be created per single brand')
      return { action: input.action, processed: input.order_ids.length, results: data ?? [] }
    }

    if (input.action === 'EXPORT_EXCEL') {
      // 클라이언트가 직접 처리 (ErpDataTable 표준 export). 여기선 검증만.
      return { action: input.action, processed: input.order_ids.length, results: [] }
    }

    if (input.action === 'CREATE_STPO' || input.action === 'SEND_ALLOCATION') {
      // STPO 발주는 자식 sub-line 단위로만 가능 — 분할 부모 라인 차단
      if (input.action === 'CREATE_STPO') {
        const supabase = getSupabase()
        const { data: chk } = await supabase
          .from('sales_orders')
          .select('order_id, is_split, parent_order_id')
          .in('order_id', input.order_ids)
        const blocked = (chk ?? []).filter(
          (o) => (o as { is_split?: boolean }).is_split && !(o as { parent_order_id?: string }).parent_order_id,
        )
        if (blocked.length > 0) {
          throw new Error(
            `SPLIT_PARENT_NOT_ALLOWED: STPO 발주는 자식 sub-line 단위로만 가능합니다: ${blocked.map((o) => o.order_id).join(', ')}`,
          )
        }
      }
      // 추후 Phase에서 구현. 현재는 200 + 메시지로 응답.
      await logAudit({
        table_name: 'sales_orders',
        record_id: input.order_ids.join(','),
        action: 'EXECUTE',
        user_id: ctx.userId ?? null,
        comment: `${input.action} requested (deferred)`,
      })
      return { action: input.action, processed: input.order_ids.length, results: [], deferred: true }
    }

    throw new Error(`UNKNOWN_ACTION: ${input.action}`)
  },
)

// ============================================================
// 오더 취소 (Soft delete + status = CANCELLED)
// ============================================================

export const cancelOrder = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { order_id: string; reason?: string }, ctx) => {
    const supabase = getSupabase()
    const { error } = await supabase
      .from('sales_orders')
      .update({
        status: 'CANCELLED',
        updated_at: new Date().toISOString(),
        updated_by: ctx.userId ?? null,
      })
      .eq('order_id', input.order_id)
    if (error) throw error
    await logOrderEvent({
      order_id: input.order_id,
      event_type: 'CANCELLED',
      user_id: ctx.userId ?? null,
      to_status: 'CANCELLED',
      notes: input.reason ?? 'Cancelled',
    })
    revalidatePath('/weekly')
    return { ok: true }
  },
)

// ============================================================
// STD 자동 매칭 — D08e §4
// item_id × color_id로 color_standards 조회 → std_status 반환
// ============================================================

export const lookupStdStatus = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { item_id: string; color_id: string }) => {
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('color_standards')
      .select('std_id, status, approval_date, season_code, current_trial_note')
      .eq('item_id', input.item_id)
      .eq('color_id', input.color_id)
      .is('deleted_at', null)
      .order('approval_date', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle()
    if (error) throw error

    if (!data) {
      return { std_status: 'MISSING' as const, std_id: null, approval_date: null, note: null }
    }
    const status = (data.status ?? '').toUpperCase()
    if (status === 'APPROVED') {
      return {
        std_status: 'APPROVED' as const,
        std_id: data.std_id,
        approval_date: data.approval_date,
        note: data.current_trial_note,
      }
    }
    return {
      std_status: 'PENDING' as const,
      std_id: data.std_id,
      approval_date: data.approval_date,
      note: data.current_trial_note,
    }
  },
)

// ============================================================
// 미 인증 발송 처리 — D08e §4
// STD 미승인 상태에서 출하 진행 시 명시적 마킹
// ============================================================

export const markShippedWithoutStd = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { order_id: string; reason: string }, ctx) => {
    if (!input.reason?.trim()) {
      throw new Error('REASON_REQUIRED: Provide reason for uncertified shipment')
    }
    const supabase = getSupabase()
    const { error } = await supabase
      .from('sales_orders')
      .update({
        shipped_without_std: true,
        updated_at: new Date().toISOString(),
        updated_by: ctx.userId ?? null,
      })
      .eq('order_id', input.order_id)
    if (error) throw error

    await logOrderEvent({
      order_id: input.order_id,
      event_type: 'SHIPPED_WITHOUT_STD',
      user_id: ctx.userId ?? null,
      notes: `미 인증 발송: ${input.reason}`,
    })
    await logAudit({
      table_name: 'sales_orders',
      record_id: input.order_id,
      action: 'UPDATE',
      user_id: ctx.userId ?? null,
      before: { shipped_without_std: false },
      after: { shipped_without_std: true, reason: input.reason },
    })
    revalidatePath('/weekly')
    return { ok: true }
  },
)

// ============================================================
// 위험 발송 KPI — CEO 대시보드용
// ============================================================

export const getShippedWithoutStdKpi = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order'] },
  async (input: { from?: string; to?: string }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('sales_orders')
      .select('order_id, brand, sp_id, item_id, color_id, order_qty_m, actual_ship_date', {
        count: 'exact',
      })
      .eq('shipped_without_std', true)
      .is('deleted_at', null)
    if (input.from) q = q.gte('actual_ship_date', input.from)
    if (input.to) q = q.lte('actual_ship_date', input.to)
    const { data, error, count } = await q
    if (error) throw error
    const total_qty = (data ?? []).reduce((s, r) => s + Number(r.order_qty_m ?? 0), 0)
    return { count: count ?? 0, total_qty, items: data ?? [] }
  },
)
