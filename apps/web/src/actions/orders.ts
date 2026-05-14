'use server'

/**
 * 오더 관리 Server Actions — D09 Screen 03 (통합 위클리)
 * 참조: D04 §2 sales_orders, D08 통합 위클리 38필드
 */

import { createAction } from '@/lib/action-wrapper'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { getBrandFilter } from '@/lib/rbac'
import { logAudit, logOrderEvent } from '@/lib/audit'
import { revalidatePath } from 'next/cache'
import type { Database } from '@solto/supabase'

const getSupabase = () => createServiceRoleClient()
type SalesOrderRow = Database['public']['Tables']['sales_orders']['Row']

const READ_ROLES = ['admin', 'executive', 'mk_order', 'coach_order', 'vn_sales', 'vn_pdt_mk', 'vn_pdt_quality', 'shipping', 'accounting']
const WRITE_ROLES = ['admin', 'mk_order', 'coach_order']

export interface WeeklyOrderRow extends SalesOrderRow {
  sp_name: string | null
  item_name: string | null
  color_name: string | null
  factory_name: string | null
  /** SP 마스터의 display_color — 위클리 행 배경 자동 매핑 */
  sp_display_color: string | null
  /** 사용자 커스텀 필드 (sparse jsonb) */
  custom_fields: Record<string, unknown> | null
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
        { count: 'exact' },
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
      // 여기선 단일 SP/브랜드 검증만.
      const supabase = getSupabase()
      const { data, error } = await supabase
        .from('sales_orders')
        .select('order_id, sp_id, brand, pi_issued')
        .in('order_id', input.order_ids)
      if (error) throw error
      const issued = (data ?? []).filter((o) => o.pi_issued)
      if (issued.length > 0) {
        throw new Error(`ALREADY_ISSUED: ${issued.length} order(s) already have PI`)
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
