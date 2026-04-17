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

/** B&S 목록 조회 */
export const getBuyingSelling = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting', 'shipping', 'vn_finance'] },
  async (input: { brand?: string; approval_status?: string; period?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('buying_selling')
      .select('*')
      .order('etd', { ascending: false })

    if (input.brand) query = query.eq('brand', input.brand)
    if (input.approval_status) query = query.eq('approval_status', input.approval_status)
    // TODO: period 필터 (월/분기)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: B&S 자동 생성 (인보이스 → B&S) — SHP-003 8필드 매핑
// export const generateBS = createAction(...)

// TODO: CEO 결재 요청/승인 — D09 §8.4
// export const requestBSApproval = createAction(...)
// export const approveBSItems = createAction(...)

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
