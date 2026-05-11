'use server'

/**
 * 라벨 자동 생성 (S7) — 기존 /labels 화면에 연결.
 * 원천: MKD-011 (MK MKT Ref 6장) / COD-003 (Coach Dev Approval) / COD-002 (KS Bulk Std) / COD __ai-needs #1
 * D09 정합: M3 (라벨 관리). 신규 사이드바 항목 없음.
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { renderLabelPdf } from '@/lib/pdf/render'
import type { LabelData } from '@/lib/pdf/label-templates'

const READ = ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_pdt_mk']
const WRITE = ['admin', 'mk_order', 'coach_order', 'development']

export interface LabelInput {
  template: 'MK' | 'COACH' | 'KS' | 'COACH_SUBMISSION'
  item_id: string
  color_id?: string | null
  season: string
  date_sent?: string | null
  division?: string | null
  comment?: string | null
  approval_status?: string | null
}

export const previewLabelData = createAction(
  { requiredRoles: READ },
  async (input: LabelInput): Promise<LabelData> => {
    const supabase = await createServerSupabaseClient()

    const { data: item } = await supabase
      .from('items')
      .select('item_id, common_name, composition, new_cm_number, old_cm_number')
      .eq('item_id', input.item_id)
      .maybeSingle()

    let colorRow: { color_name_en: string | null; pantone_code: string | null } | null = null
    if (input.color_id) {
      const { data } = await supabase
        .from('color_variants')
        .select('color_name_en, pantone_code')
        .eq('color_id', input.color_id)
        .maybeSingle()
      colorRow = data
    }

    let stdRow: { cross_approval_cm_codes: unknown } | null = null
    if (input.color_id) {
      const { data } = await supabase
        .from('color_standards')
        .select('cross_approval_cm_codes')
        .eq('item_id', input.item_id)
        .eq('color_id', input.color_id)
        .order('approval_date', { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle()
      stdRow = data as { cross_approval_cm_codes: unknown } | null
    }

    let fdsRow: { fob_price: number | null; currency: string | null } | null = null
    const { data: fdsData } = await supabase
      .from('fabric_detail_sheets')
      .select('fds_id, fds_cnf_prices!inner ( fob_price, currency )')
      .eq('item_id', input.item_id)
      .order('fds_id', { ascending: false })
      .limit(1)
    if (fdsData && fdsData[0]) {
      const prices = (
        fdsData[0] as unknown as {
          fds_cnf_prices: Array<{ fob_price: number | null; currency: string | null }>
        }
      ).fds_cnf_prices
      if (prices && prices[0]) {
        fdsRow = {
          fob_price: prices[0].fob_price ?? null,
          currency: prices[0].currency ?? null,
        }
      }
    }

    const crossApp: string | null = (() => {
      const v = stdRow?.cross_approval_cm_codes
      if (!v) return null
      if (Array.isArray(v) && v.length > 0) return String(v[0])
      if (typeof v === 'object' && v !== null) {
        const keys = Object.keys(v as Record<string, unknown>)
        return keys[0] ?? null
      }
      return null
    })()

    const brand: 'MK' | 'COACH' | 'KS' =
      input.template === 'MK' ? 'MK' : input.template === 'KS' ? 'KS' : 'COACH'

    return {
      brand,
      material: item?.common_name ?? input.item_id,
      cm_number: item?.new_cm_number ?? item?.old_cm_number ?? null,
      cross_app_cm: crossApp,
      short_name: item?.common_name ?? null,
      supplier_article_no: null,
      color_name: colorRow?.color_name_en ?? input.color_id ?? '',
      p_code: colorRow?.pantone_code ?? null,
      season: input.season,
      division: input.division ?? null,
      fob_price: fdsRow?.fob_price ?? null,
      currency: fdsRow?.currency ?? 'USD',
      comment: input.comment ?? null,
      approval_status: input.approval_status ?? null,
      date_sent: input.date_sent ?? new Date().toISOString().slice(0, 10),
      rms_name: 'SOLTO INDUSTRIES CO., LTD',
      fabric_content: item?.composition ?? null,
    } satisfies LabelData
  },
)

export const generateLabelPdf = createAction(
  { requiredRoles: WRITE },
  async (input: LabelInput) => {
    const previewRes = await previewLabelData(input)
    if (!previewRes.success) throw new Error(previewRes.error.message)
    const data = previewRes.data
    const buffer = await renderLabelPdf(input.template, data)
    return {
      base64: buffer.toString('base64'),
      filename: `label-${input.template.toLowerCase()}-${input.item_id}-${data.date_sent}.pdf`,
      mime: 'application/pdf',
    }
  },
)
