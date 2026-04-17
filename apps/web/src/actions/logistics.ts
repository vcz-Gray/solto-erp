'use server'

/**
 * 출하/물류 Server Actions — D09 Screen 06~07
 * 참조: D04 §4 shipments/invoices/shipment_lines/invoice_lines
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Database } from '@solto/supabase'

type InvoiceInsert = Database['public']['Tables']['invoices']['Insert']

// ============================================================
// 출하 — D09 Screen 06
// ============================================================

/** 출하 목록 조회 (칸반 뷰용: 단계별 그룹핑) */
export const getShipments = createAction(
  { requiredRoles: ['admin', 'shipping', 'vn_sales', 'vn_pdt_mk', 'executive'] },
  async (input: { status?: string; brand?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('shipments')
      .select('*, shipment_lines(*)')
      .is('deleted_at', null)
      .order('etd', { ascending: true })

    if (input.status) query = query.eq('status', input.status)
    if (input.brand) query = query.eq('brand', input.brand)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// TODO: 출하 생성/수정
// TODO: 부킹 요청 자동화 — D09 Screen 06 자동 부킹
// TODO: 패킹리스트 생성

// ============================================================
// 인보이스 — D09 Screen 07
// ============================================================

/** 인보이스 목록 조회 */
export const getInvoices = createAction(
  { requiredRoles: ['admin', 'shipping', 'accounting', 'vn_sales', 'executive'] },
  async (input: { invoice_type?: string; status?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('invoices')
      .select('*, invoice_lines(*)')
      .order('issued_at', { ascending: false })

    if (input.invoice_type) query = query.eq('invoice_type', input.invoice_type)
    if (input.status) query = query.eq('status', input.status)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

/** 인보이스 생성 — K/V/G/0 코드 자동 채번 */
export const createInvoice = createAction(
  { requiredRoles: ['admin', 'shipping'], auditAction: 'invoice.create' },
  async (input: {
    shipment_id: string
    invoice_type: string   // 'K' | 'V' | 'G' | 'ZERO'
    sp_id: string
    entity_id: string      // solto_entities.id — 발행 법인
  }) => {
    const supabase = await createServerSupabaseClient()

    // 자동 채번: generate_invoice_number DB 함수 호출
    const { data: invoiceNum } = await supabase.rpc('generate_invoice_number', {
      inv_type: input.invoice_type,
    })

    // TODO: invoices Insert 타입에 맞게 전체 필수 필드 채우기
    // 현재는 핵심 필드만 — 나머지는 DB default 또는 별도 업데이트
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        invoice_id: `INV-${Date.now()}`,
        invoice_number: invoiceNum ?? `DRAFT-${Date.now()}`,
        shipment_id: input.shipment_id,
        invoice_type: input.invoice_type,
        sp_id: input.sp_id,
        entity_id: input.entity_id,
        invoice_date: new Date().toISOString().slice(0, 10),
        total_amount: 0,
      })
      .select()
      .single()
    if (error) throw error
    return data
  }
)
