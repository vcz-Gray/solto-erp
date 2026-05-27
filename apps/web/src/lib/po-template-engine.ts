/**
 * PO 양식 템플릿 엔진 — code_master 'po_template' 카테고리에서 양식 규칙을 로드해
 * Spreadsheet 를 결정적으로 파싱.
 *
 * 호출 흐름 ([po-parser.ts] processPoFile):
 *   1. spreadsheet XLSX 로드 (workbook)
 *   2. loadTemplates() → 활성 템플릿 목록
 *   3. detectTemplate(workbook, filename, templates) → 매칭된 템플릿 또는 null
 *   4. 매칭 → parseWithTemplate(workbook, template) → RawParseResult
 *      매칭 없음 → 기존 LLM 흐름
 *
 * Drift 감지(향후): AI 에 column header 시그니처만 보내 "stored rules 와 일치?" 확인.
 */
import * as XLSX from 'xlsx'
import { createServiceRoleClient } from '@solto/supabase/admin'

export type PoTemplateRow = {
  code: string
  label: string
  detector: TemplateDetector
  target_sheet_pattern?: string
  group_by?: string
  row_filter?: Record<string, string[]>
  brand_default?: string
  column_map: Record<string, ColumnRule>
}

export interface TemplateDetector {
  sheet_name_pattern?: string // regex
  required_headers: string[] // 모두 존재해야 매칭
  file_name_hints?: string[]
}

export interface ColumnRule {
  field: string // raw_description / raw_qty / po_number 등 RawParseLine + 헤더 필드
  parser?: 'date_us' | 'date_iso' | 'number' | 'int' | 'string'
}

/** 활성 템플릿 로드 — service role 로 RLS 우회 (PO 파싱은 항상 서버에서 실행) */
export async function loadTemplates(): Promise<PoTemplateRow[]> {
  const sb = createServiceRoleClient()
  const { data, error } = await sb
    .from('code_master')
    .select('code, label, extra')
    .eq('category', 'po_template')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
  if (error || !data) return []
  return data
    .filter((r) => r.extra && typeof r.extra === 'object')
    .map((r) => {
      const extra = r.extra as Record<string, unknown>
      return {
        code: r.code,
        label: r.label,
        detector: extra.detector as TemplateDetector,
        target_sheet_pattern: extra.target_sheet_pattern as string | undefined,
        group_by: extra.group_by as string | undefined,
        row_filter: extra.row_filter as Record<string, string[]> | undefined,
        brand_default: extra.brand_default as string | undefined,
        column_map: (extra.column_map ?? {}) as Record<string, ColumnRule>,
      }
    })
}

/** 정규화 — 공백/대소문자 무시한 헤더 매칭 */
function norm(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase()
}

/** Workbook 에서 템플릿이 가리키는 시트 찾기 */
function pickTargetSheet(wb: XLSX.WorkBook, pattern?: string): XLSX.WorkSheet | null {
  if (!pattern) return wb.SheetNames[0] ? wb.Sheets[wb.SheetNames[0]] ?? null : null
  const re = new RegExp(pattern, 'i')
  const name = wb.SheetNames.find((n) => re.test(n))
  return name ? wb.Sheets[name] ?? null : null
}

/** 시트의 실제 컬럼 헤더와 template column_map 의 키를 비교 — drift 분석 */
export function diffHeaders(
  wb: XLSX.WorkBook,
  matched_sheet: string,
  tpl: PoTemplateRow,
): { extra_in_sheet: string[]; missing_in_sheet: string[]; matched: string[] } {
  const sheet = wb.Sheets[matched_sheet]
  const rows = sheet ? (XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false }) as unknown[][]) : []
  const sheetHeaders = (rows[0] ?? []).map((c) => String(c ?? '').trim()).filter(Boolean)
  const sheetNorm = new Map<string, string>() // norm → original
  for (const h of sheetHeaders) sheetNorm.set(norm(h), h)

  const ruleNorm = new Map<string, string>()
  for (const k of Object.keys(tpl.column_map)) ruleNorm.set(norm(k), k)

  const matched: string[] = []
  const missing_in_sheet: string[] = []
  for (const [nk, original] of ruleNorm.entries()) {
    if (sheetNorm.has(nk)) matched.push(original)
    else missing_in_sheet.push(original)
  }
  const extra_in_sheet: string[] = []
  for (const [nk, original] of sheetNorm.entries()) {
    if (!ruleNorm.has(nk)) extra_in_sheet.push(original)
  }
  return { extra_in_sheet, missing_in_sheet, matched }
}

/** 한 템플릿이 이 파일에 맞는지 검사 */
export function matchesTemplate(
  wb: XLSX.WorkBook,
  filename: string,
  tpl: PoTemplateRow,
): { ok: boolean; missing_headers: string[]; matched_sheet: string | null } {
  const d = tpl.detector
  // 파일명 힌트 (있으면 적어도 1개 매칭)
  if (d.file_name_hints?.length) {
    const lo = filename.toLowerCase()
    const hit = d.file_name_hints.some((h) => lo.includes(h.toLowerCase()))
    if (!hit) return { ok: false, missing_headers: [], matched_sheet: null }
  }
  // 시트 찾기
  const sheetPattern = d.sheet_name_pattern ?? tpl.target_sheet_pattern
  const sheetName = sheetPattern
    ? wb.SheetNames.find((n) => new RegExp(sheetPattern, 'i').test(n))
    : wb.SheetNames[0]
  if (!sheetName) return { ok: false, missing_headers: d.required_headers, matched_sheet: null }
  const sheet = wb.Sheets[sheetName]
  if (!sheet) return { ok: false, missing_headers: d.required_headers, matched_sheet: null }
  // 첫 행 헤더로 매칭
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false })
  const headerRow = (rows[0] as unknown[] | undefined) ?? []
  const headers = new Set(headerRow.map((c) => norm(String(c ?? ''))))
  const missing = d.required_headers.filter((h) => !headers.has(norm(h)))
  return { ok: missing.length === 0, missing_headers: missing, matched_sheet: sheetName }
}

/** 등록된 템플릿 중 첫 매칭 반환 */
export function detectTemplate(
  wb: XLSX.WorkBook,
  filename: string,
  templates: PoTemplateRow[],
): { template: PoTemplateRow; sheet_name: string } | null {
  for (const tpl of templates) {
    const m = matchesTemplate(wb, filename, tpl)
    if (m.ok && m.matched_sheet) return { template: tpl, sheet_name: m.matched_sheet }
  }
  return null
}

// ───────────────────── 값 변환 ─────────────────────

function parseDateUS(v: unknown): string | null {
  if (!v) return null
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  const s = String(v).trim()
  if (!s) return null
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m) {
    const [, mo, d, y] = m
    return `${y}-${mo!.padStart(2, '0')}-${d!.padStart(2, '0')}`
  }
  m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (m) {
    const [, y, mo, d] = m
    return `${y}-${mo!.padStart(2, '0')}-${d!.padStart(2, '0')}`
  }
  return null
}

function parseNumber(v: unknown): number | null {
  if (v == null || v === '') return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const cleaned = String(v).replace(/[,$\s]/g, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

function applyParser(value: unknown, rule: ColumnRule): unknown {
  if (!rule.parser) return value
  switch (rule.parser) {
    case 'date_us':
    case 'date_iso':
      return parseDateUS(value)
    case 'number':
      return parseNumber(value)
    case 'int': {
      const n = parseNumber(value)
      return n == null ? null : Math.round(n)
    }
    case 'string':
      return value == null ? null : String(value).trim() || null
    default:
      return value
  }
}

// ───────────────────── 결정적 파싱 ─────────────────────

export interface DeterministicParseResult {
  po_number: string | null
  sp_name: string | null
  brand: string | null
  detected_language: string
  currency: string | null
  parse_confidence: number
  lines: Array<{
    line_number: number
    po_number?: string | null
    /** 라인별 SP — RMS 처럼 한 파일에 SP 여러 개 섞인 경우 라인마다 다름 */
    sp_name?: string | null
    raw_description?: string
    raw_color?: string | null
    raw_qty?: number | null
    raw_unit_price?: number | null
    raw_currency?: string | null
    delivery_date?: string | null
    destination?: string | null
    // 비-표준 필드는 extra 로
    extra?: Record<string, unknown>
  }>
}

export function parseWithTemplate(
  wb: XLSX.WorkBook,
  template: PoTemplateRow,
  matched_sheet: string,
): DeterministicParseResult {
  const sheet = wb.Sheets[matched_sheet]
  if (!sheet) {
    return {
      po_number: null,
      sp_name: null,
      brand: template.brand_default ?? null,
      detected_language: 'en',
      currency: null,
      parse_confidence: 0,
      lines: [],
    }
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    raw: false,
    defval: null,
  })

  // 헤더 → ColumnRule 인덱스 (norm key 로 lookup)
  const ruleByNormKey = new Map<string, ColumnRule>()
  for (const [headerName, rule] of Object.entries(template.column_map)) {
    ruleByNormKey.set(norm(headerName), rule)
  }

  // 실제 row keys → norm key
  const sampleRow = rows[0] ?? {}
  const keyMap = new Map<string, string>() // norm(header) → actual key
  for (const k of Object.keys(sampleRow)) keyMap.set(norm(k), k)

  // row_filter
  const filter = template.row_filter ?? {}

  const lines: DeterministicParseResult['lines'] = []
  let primaryPo: string | null = null
  let primarySp: string | null = null
  let primaryCurrency: string | null = null

  for (const row of rows) {
    // row_filter 검사 — 모든 조건 통과해야 채택
    let filterPass = true
    for (const [headerName, allowedVals] of Object.entries(filter)) {
      const actualKey = keyMap.get(norm(headerName))
      const cellVal = actualKey ? String(row[actualKey] ?? '').trim() : ''
      if (!allowedVals.includes(cellVal)) {
        filterPass = false
        break
      }
    }
    if (!filterPass) continue

    // 헤더 룰 적용
    const fieldValues: Record<string, unknown> = {}
    for (const [normKey, rule] of ruleByNormKey.entries()) {
      const actualKey = keyMap.get(normKey)
      if (!actualKey) continue
      fieldValues[rule.field] = applyParser(row[actualKey], rule)
    }

    // po_number 가 없으면 skip (PO 안 들어있는 행 — 메타/요약 가능성)
    const linePo = (fieldValues.po_number as string | null) ?? null
    if (!linePo) continue

    if (!primaryPo) primaryPo = linePo
    if (!primarySp && fieldValues.sp_name) primarySp = fieldValues.sp_name as string
    if (!primaryCurrency && fieldValues.raw_currency) primaryCurrency = fieldValues.raw_currency as string

    // 표준 필드 + extra
    const standardFields = new Set([
      'po_number',
      'raw_description',
      'raw_color',
      'raw_qty',
      'raw_unit_price',
      'raw_currency',
      'delivery_date',
      'destination',
      'sp_name',
      'brand',
      'line_no',
    ])
    const extra: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(fieldValues)) {
      if (!standardFields.has(k) && v != null && v !== '') extra[k] = v
    }

    lines.push({
      line_number: Number(fieldValues.line_no) || lines.length + 1,
      po_number: linePo,
      sp_name: (fieldValues.sp_name as string | null | undefined) ?? null,
      raw_description: (fieldValues.raw_description as string | undefined) ?? undefined,
      raw_color: (fieldValues.raw_color as string | null | undefined) ?? null,
      raw_qty: (fieldValues.raw_qty as number | null | undefined) ?? null,
      raw_unit_price: (fieldValues.raw_unit_price as number | null | undefined) ?? null,
      raw_currency:
        (fieldValues.raw_currency as string | null | undefined) ?? primaryCurrency ?? null,
      delivery_date: (fieldValues.delivery_date as string | null | undefined) ?? null,
      destination: (fieldValues.destination as string | null | undefined) ?? null,
      ...(Object.keys(extra).length > 0 ? { extra } : {}),
    })
  }

  return {
    po_number: primaryPo,
    sp_name: primarySp,
    brand: template.brand_default ?? null,
    detected_language: 'en',
    currency: primaryCurrency,
    parse_confidence: lines.length > 0 ? 1.0 : 0,
    lines,
  }
}
