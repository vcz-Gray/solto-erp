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

    // F4 (2026-05-12): 개발차트 연동 (MKD-010 §개선 요청 #1)
    // dev chart의 latest_etd / requester / working_factory / quality 등을 라벨 데이터에 흡수
    let devChartRow: {
      requester: string | null
      working_factory: string | null
      quality: string | null
      color_name: string | null
      status: string | null
      latest_etd: string | null
    } | null = null
    {
      let q = supabase
        .from('development_charts')
        .select('requester, working_factory, quality, color_name, status, latest_etd')
        .eq('item_id', input.item_id)
        .eq('season', input.season)
        .is('deleted_at', null)
        .order('latest_etd', { ascending: false, nullsFirst: false })
        .limit(1)
      if (input.color_id) q = q.ilike('color_name', `%${input.color_id}%`)
      const { data } = await q.maybeSingle()
      if (data) devChartRow = data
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
      // F4: 컬러명은 color_variants → devChart.color_name → input 순으로 폴백
      color_name:
        colorRow?.color_name_en ?? devChartRow?.color_name ?? input.color_id ?? '',
      p_code: colorRow?.pantone_code ?? null,
      season: input.season,
      // F4: division 미지정 시 devChart.quality(예: "PEBBLE & OUTLET")로 폴백
      division: input.division ?? devChartRow?.quality ?? null,
      fob_price: fdsRow?.fob_price ?? null,
      currency: fdsRow?.currency ?? 'USD',
      comment: input.comment ?? null,
      // F4: approval_status 미지정 시 devChart.status 사용
      approval_status: input.approval_status ?? devChartRow?.status ?? null,
      date_sent: input.date_sent ?? devChartRow?.latest_etd ?? new Date().toISOString().slice(0, 10),
      rms_name: 'SOLTO INDUSTRIES CO., LTD',
      fabric_content: item?.composition ?? null,
    } satisfies LabelData
  },
)

// ─── F4: 라벨 데이터 검증 (오타/누락 자동 검출, MKD-010 §개선 요청 #2) ───
export interface LabelValidationWarning {
  field: string
  level: 'error' | 'warn' | 'info'
  message: string
  expected?: string
  actual?: string
}

export const validateLabelData = createAction(
  { requiredRoles: READ },
  async (input: LabelInput): Promise<LabelValidationWarning[]> => {
    const warnings: LabelValidationWarning[] = []
    const dataRes = await previewLabelData(input)
    if (!dataRes.success) {
      warnings.push({ field: '*', level: 'error', message: dataRes.error.message })
      return warnings
    }
    const d = dataRes.data
    const supabase = await createServerSupabaseClient()

    // 1. CM# 형식 검증 (Coach T-NNNNN-NN, KS T-NNNNN-NN, MK는 자유 형식)
    if (input.template === 'COACH' || input.template === 'KS' || input.template === 'COACH_SUBMISSION') {
      if (!d.cm_number) {
        warnings.push({ field: 'cm_number', level: 'error', message: 'Coach/KS 라벨은 CM# 필수' })
      } else if (!/^T-\d{4,5}-\d{2}$/.test(d.cm_number)) {
        warnings.push({
          field: 'cm_number',
          level: 'warn',
          message: 'CM# 형식이 "T-NNNNN-NN"과 다릅니다',
          actual: d.cm_number,
        })
      }
    }

    // 2. Season 형식 검증
    if (!/^(SP|FA|HO|TR|TRANS|RE)[\s']?(FY)?\d{2,4}/i.test(input.season)) {
      warnings.push({
        field: 'season',
        level: 'warn',
        message: 'Season 형식이 "SP FY27" / "FA26" / "Holiday17" 패턴과 다릅니다',
        actual: input.season,
      })
    }

    // 3. 컬러명 누락
    if (!d.color_name || d.color_name.trim().length === 0) {
      warnings.push({ field: 'color_name', level: 'error', message: '컬러명 누락' })
    }

    // 4. 가격 누락 (Coach 라벨만 필수)
    if (input.template === 'COACH' && (d.fob_price === null || d.fob_price === undefined)) {
      warnings.push({
        field: 'fob_price',
        level: 'info',
        message: 'FDS에 등록된 FOB 단가가 없음 — 라벨에 가격 미표시',
      })
    }

    // 5. STD 승인 여부 — color_standards에 APPROVED 행이 없으면 경고
    if (input.color_id) {
      const { data: stdCheck } = await supabase
        .from('color_standards')
        .select('std_id, status, approval_date')
        .eq('item_id', input.item_id)
        .eq('color_id', input.color_id)
        .eq('status', 'APPROVED')
        .is('deleted_at', null)
        .order('approval_date', { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle()
      if (!stdCheck) {
        warnings.push({
          field: 'std_status',
          level: 'warn',
          message: 'STD list에 APPROVED 상태 행이 없음 — 라벨 발행 전 STD 확인 권장',
        })
      } else if (stdCheck.approval_date) {
        const fourYearsAgo = new Date()
        fourYearsAgo.setFullYear(fourYearsAgo.getFullYear() - 4)
        if (new Date(stdCheck.approval_date) < fourYearsAgo) {
          warnings.push({
            field: 'std_status',
            level: 'warn',
            message: `STD 승인일이 4년 초과(${stdCheck.approval_date}) — too-old, 재승인 필요`,
          })
        }
      }
    }

    // 6. 개발차트 매칭 여부
    const { data: devCheck } = await supabase
      .from('development_charts')
      .select('dev_id, status, latest_trial_no')
      .eq('item_id', input.item_id)
      .eq('season', input.season)
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle()
    if (!devCheck) {
      warnings.push({
        field: 'dev_chart',
        level: 'info',
        message: `개발차트에 본 아이템/시즌(${input.season}) 등록 없음 — MKT REF 라벨이면 무시 가능`,
      })
    } else if (devCheck.status === 'DROP' || devCheck.status === 'HOLD') {
      warnings.push({
        field: 'dev_chart',
        level: 'error',
        message: `개발차트 상태=${devCheck.status} — 드랍/홀드된 개발건의 라벨 발행`,
      })
    }

    return warnings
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
