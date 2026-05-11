'use server'

/**
 * STD Card 배포 추적 (VNP-012 HENRY 업무)
 * S3: std-list 화면의 sub-tab으로 표시. 신규 사이드바 항목 없음.
 *
 * 13컬럼: BRAND / SP / CM / DESCRIPTION / COLOR / TYPE OF STANDARD / REMARK / #20
 *        / STD CARD(done/hold) / INVOICE / AWB / DATE SENT / Attn
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

const READ = ['admin', 'executive', 'development', 'vn_pdt_mk', 'vn_pdt_quality']
const WRITE = ['admin', 'development', 'vn_pdt_mk', 'vn_pdt_quality']

export interface StdCardInput {
  brand: string
  sp_id?: string | null
  sp_name_raw?: string | null
  cm_code: string
  description?: string | null
  color?: string | null
  type_of_standard?: string | null
  remark?: string | null
  extra_20_pct?: boolean
  std_card_status?: 'done' | 'hold'
  invoice_no?: string | null
  awb_no?: string | null
  date_sent?: string | null
  attn_name?: string | null
  notes?: string | null
  std_id?: number | null
}

export const getStdCards = createAction(
  { requiredRoles: READ },
  async (input: { brand?: string; status?: 'done' | 'hold'; cm_code?: string }) => {
    const supabase = await createServerSupabaseClient()
    let q = (supabase as unknown as { from: (n: string) => ReturnType<typeof supabase.from> })
      .from('std_card_distributions')
      .select('*, sp:sp_id ( bp_id, kr_display_name, legal_name )')
      .is('deleted_at', null)
      .order('date_sent', { ascending: false, nullsFirst: false })
      .limit(500)
    if (input.brand) q = q.eq('brand', input.brand)
    if (input.status) q = q.eq('std_card_status', input.status)
    if (input.cm_code) q = q.ilike('cm_code', `%${input.cm_code}%`)
    const { data, error } = await q
    if (error) throw error
    return data ?? []
  },
)

export const updateStdCardStatus = createAction(
  { requiredRoles: WRITE },
  async (input: {
    dist_id: number
    status: 'done' | 'hold'
    date_sent?: string
    awb_no?: string
    invoice_no?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, unknown> = { std_card_status: input.status }
    if (input.status === 'done') {
      patch.date_sent = input.date_sent ?? new Date().toISOString().slice(0, 10)
      if (input.awb_no) patch.awb_no = input.awb_no
      if (input.invoice_no) patch.invoice_no = input.invoice_no
    }
    const { data, error } = await (supabase as unknown as { from: (n: string) => ReturnType<typeof supabase.from> })
      .from('std_card_distributions')
      .update(patch as never)
      .eq('dist_id', input.dist_id)
      .select()
      .single()
    if (error) throw error
    return data
  },
)
