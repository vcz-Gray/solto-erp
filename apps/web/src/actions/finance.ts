'use server'

/**
 * 정산 Server Actions — D09 Screen 08~09, N5
 * 참조: D04 §5 buying_selling/receivables/payables/debit_notes
 *       SHP-002(양식), SHP-003(8필드 매핑), INT-001("돈 남는지")
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

// ============================================================
// B&S (매입매출) — D09 Screen 08
// ============================================================

/** B&S 목록 조회 (D04e 컬럼 + 그룹 정보) */
export const getBuyingSelling = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting', 'shipping', 'vn_finance'] },
  async (input: {
    brand?: string
    approval_status?: string
    period?: string
    line_type?: string
    invoice_number?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('buying_selling')
      .select(`*,
               invoices:invoice_id ( invoice_id, invoice_number ),
               items:item_id ( common_name ),
               factory:factory_id ( bp_id, kr_display_name, legal_name )`)
      .order('etd', { ascending: false })

    if (input.brand) query = query.eq('brand', input.brand)
    if (input.approval_status) query = query.eq('approval_status', input.approval_status)
    if (input.line_type) query = query.eq('line_type', input.line_type)
    if (input.invoice_number) query = query.ilike('invoices.invoice_number', `%${input.invoice_number}%`)

    const { data, error } = await query.limit(1000)
    if (error) throw error
    return data ?? []
  },
)

/** B&S 색상/특수 처리 토글 — D04e §4 */
export const updateBsHighlight = createAction(
  { requiredRoles: ['admin', 'accounting', 'shipping'] },
  async (input: {
    bs_id: number
    highlight_color?: 'YELLOW' | 'RED' | null
    special_flag?: string | null
    special_note?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, unknown> = {}
    if (input.highlight_color !== undefined) patch.highlight_color = input.highlight_color
    if (input.special_flag !== undefined) patch.special_flag = input.special_flag
    if (input.special_note !== undefined) patch.special_note = input.special_note
    const { data, error } = await supabase
      .from('buying_selling')
      .update(patch)
      .eq('bs_id', input.bs_id)
      .select()
      .single()
    if (error) throw error
    return data
  },
)

/** 비용 라인 추가 (택배비/파렛/부가세 등) — D04e §4 line_type='COST' */
export const addCostLine = createAction(
  { requiredRoles: ['admin', 'accounting', 'shipping'] },
  async (
    input: {
      invoice_id?: string | null
      bs_region: 'KR' | 'VN'
      brand: string
      cost_type: '택배비' | '수출용 파렛' | '부가세(SEA)' | '부가세(AIR)' | '통관비' | '기타'
      amount_krw?: number | null
      amount_usd?: number | null
      etd?: string | null
      note?: string | null
    },
    ctx,
  ) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('buying_selling')
      .insert({
        invoice_id: input.invoice_id ?? null,
        bs_region: input.bs_region,
        brand: input.brand,
        line_type: 'COST',
        special_note: input.cost_type,
        buying_amount: input.amount_krw ?? input.amount_usd ?? 0,
        buying_currency: input.amount_krw ? 'KRW' : 'USD',
        selling_amount: 0,
        selling_currency: 'USD',
        item_id: 'COST',
        qty_m: 0,
        etd: input.etd ?? null,
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error
    return data
  },
)

// TODO: B&S 자동 생성 (인보이스 → B&S) — SHP-003 8필드 매핑
// TODO: CEO 결재 요청/승인 — D09 §8.4

// ============================================================
// 물품대 (매출채권) — D09 Screen 09
// ============================================================

/** 미수금 목록 조회 */
export const getReceivables = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting', 'vn_finance'] },
  async (input: { status?: string; sp_id?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('receivables')
      .select('*')
      .order('due_date', { ascending: true })

    if (input.status) query = query.eq('status', input.status)
    if (input.sp_id) query = query.eq('sp_id', input.sp_id)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: 입금 등록
// export const registerPayment = createAction(...)

// ============================================================
// Debit Note — D09 Screen N5
// ============================================================

/** Debit Note 목록 */
export const getDebitNotes = createAction(
  { requiredRoles: ['admin', 'accounting', 'vn_finance', 'vn_design'] },
  async (input: { type?: string; status?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('debit_notes')
      .select('*')
      .order('created_at', { ascending: false })

    if (input.type) query = query.eq('debit_type', input.type)
    if (input.status) query = query.eq('status', input.status)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: Debit Note 생성 (VN→KR 내부비용)
// export const createDebitNote = createAction(...)
