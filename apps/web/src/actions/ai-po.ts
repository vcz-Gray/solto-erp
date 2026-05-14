'use server'

import * as XLSX from 'xlsx'
import { detectPoTemplate, matchMkItem, normalizeColor } from '@/lib/po-templates'
import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
// OpenRouter 단일 게이트웨이 (D06/D10)
import { chat, MODELS } from '@/lib/openrouter'

type ParsedPOLine = {
  line_number: number
  raw_description: string
  normalized_description: string
  normalized_confidence: number
  raw_color: string
  normalized_color: string | null
  qty: number
  unit_price: number
  unit: string
  division: string | null
  destination: string | null
  delivery_date: string | null
  match_status: 'auto' | 'suggest' | 'review' | 'manual'
  warnings: string[]
  suggestions?: Array<{ name: string; reason: string; score: number }>
  extracted_backing?: string | null
  extracted_thickness?: string | null
}

export type ParsedPOResult = {
  filename: string
  file_format: string
  po_number: string | null
  sp_name: string | null
  brand: string | null
  parse_method: 'XLSX' | 'OPENAI' | 'TEMPLATE'
  parse_confidence: number
  model: string
  lines: ParsedPOLine[]
}

const PO_PARSE_MODEL = process.env.PO_PARSE_MODEL ?? process.env.OPENROUTER_PARSE_MODEL ?? MODELS.PARSE_FAST

function normalizeDescription(raw: string): { normalized: string; confidence: number; warnings: string[] } {
  const warnings: string[] = []
  let text = raw.toUpperCase()
  text = text.replace(/^\(MK\)\s*/, '')
  text = text.replace(/-?\s*SOLTO\s*\(?A\)?/g, '')
  text = text.replace(/\([^)]*(OUTLET|MAIN|CM|MM|BACKING)[^)]*\)/g, '')
  text = text.replace(/[-_/]+/g, ' ')
  text = text.replace(/\s+/g, ' ').trim()

  if (text.includes('BIAGIO') || text.includes('SEMI LUX')) return { normalized: 'MK SIG SEMI LUX SM', confidence: 0.82, warnings }
  if (text.includes('POP PEBBLE')) return { normalized: 'POP PEBBLE PVC', confidence: 0.86, warnings }
  if (text.includes('SAFFIANO') || text.includes('SAFF')) return { normalized: 'MK SOLTO SAFFIANO PVC 1.0mm', confidence: 0.76, warnings: ['REVIEW_PRICE_THICKNESS', ...warnings] }
  if (text.includes('DOUBLE SIDED') || text.includes('DBLSD')) return { normalized: `DBLSD ${text.replace(/DOUBLE SIDED|DBLSD/g, '').trim()}`.trim(), confidence: 0.78, warnings }
  if (text.includes('COATED TWILL') || text.includes('SIG')) {
    const size = text.includes('MD') ? 'MD' : 'SM'
    return { normalized: `MK SIG ${size}`, confidence: 0.9, warnings }
  }

  warnings.push('LOW_CONFIDENCE')
  return { normalized: text, confidence: 0.55, warnings }
}

function guessFileFormat(file: File): string {
  const name = file.name.toLowerCase()
  if (name.endsWith('.xlsx')) return 'XLSX'
  if (name.endsWith('.xls')) return 'XLS'
  if (name.endsWith('.csv')) return 'CSV'
  if (name.endsWith('.pdf')) return 'PDF'
  if (/\.(png|jpe?g|webp|gif)$/.test(name)) return 'IMG'
  return file.type || 'UNKNOWN'
}

function extractString(row: unknown[], indexes: number[]): string {
  for (const idx of indexes) {
    const value = row[idx]
    if (value !== null && value !== undefined && String(value).trim()) return String(value).trim()
  }
  return ''
}

function parseNumber(value: unknown): number {
  if (typeof value === 'number') return value
  const normalized = String(value ?? '').replace(/[$,\s]/g, '')
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}

async function parseSpreadsheet(file: File): Promise<ParsedPOResult> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? '']
  const rows = sheet ? XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) : []
  const fileText = rows.slice(0, 25).flat().join(' ')
  const poNumberPattern = new RegExp('\\b(?:PO|P/O|ORDER)\\s*#?\\s*[:：]?\\s*([A-Z0-9/ -]{5,40})', 'i')
  const poNumber =
    fileText.match(poNumberPattern)?.[1]?.trim() ??
    file.name.replace(/\.[^.]+$/, '')

  // P1: SP 템플릿 자동 감지 (라이브러리 = PO-001~030 / 20+ SP)
  const detected = detectPoTemplate(fileText, file.name, poNumber)
  const tpl = detected.template

  // 컬럼 인덱스: 템플릿 정의 우선, 미매칭이면 휴리스틱 폴백
  const colsDesc = tpl?.xlsx_columns?.description ?? [4, 5, 0, 1]
  const colsColor = tpl?.xlsx_columns?.color ?? [11, 7, 6, 2]
  const colsQty = tpl?.xlsx_columns?.qty ?? [12, 10, 7, 3]
  const colsPrice = tpl?.xlsx_columns?.unit_price ?? [13, 8, 4]
  const colsDest = tpl?.xlsx_columns?.destination ?? [14, 9]
  const headerRow = tpl?.xlsx_columns?.header_row ?? 0

  let currentDescription = ''
  const lines: ParsedPOLine[] = []
  const tplWarnings: string[] = []
  if (tpl) tplWarnings.push(`SP_TEMPLATE_${tpl.sp_key}`)

  rows.forEach((row, idx) => {
    if (idx < headerRow) return
    const cells = row as unknown[]
    const description = extractString(cells, colsDesc)
    const color = extractString(cells, colsColor)
    const qty = parseNumber(cells[colsQty[0] ?? 0] ?? cells[colsQty[1] ?? 0] ?? cells[colsQty[2] ?? 0])
    const unitPrice = parseNumber(cells[colsPrice[0] ?? 0] ?? cells[colsPrice[1] ?? 0])

    if (description && !color && qty === 0) {
      currentDescription = description
      return
    }

    if ((description || currentDescription) && color && qty > 0) {
      const rawDescription = currentDescription || description
      const itemMatch = matchMkItem(rawDescription)
      const colorMatch = normalizeColor(color)
      const warnings = [...itemMatch.warnings, ...colorMatch.warnings, ...tplWarnings]

      // 추천 후보 (정규화 결과의 변형) — D09 §2.6 suggestions
      const suggestions: Array<{ name: string; reason: string; score: number }> = []
      if (itemMatch.base_construction) {
        suggestions.push({
          name: itemMatch.normalized,
          reason: itemMatch.size_class
            ? `${itemMatch.base_construction} + ${itemMatch.size_class}`
            : itemMatch.base_construction,
          score: itemMatch.confidence,
        })
        if (itemMatch.sub_line) {
          suggestions.push({
            name: `${itemMatch.base_construction} ${itemMatch.size_class ?? ''} (${itemMatch.sub_line})`.trim(),
            reason: `Sub-line ${itemMatch.sub_line}`,
            score: itemMatch.confidence - 0.05,
          })
        }
        if (itemMatch.backing) {
          suggestions.push({
            name: `${itemMatch.base_construction} ${itemMatch.size_class ?? ''} w/ ${itemMatch.backing}`.trim(),
            reason: `Backing ${itemMatch.backing}`,
            score: itemMatch.confidence - 0.1,
          })
        }
      }

      lines.push({
        line_number: lines.length + 1,
        raw_description: rawDescription,
        normalized_description: itemMatch.normalized,
        normalized_confidence: itemMatch.confidence,
        raw_color: color,
        normalized_color: colorMatch.normalized,
        qty,
        unit_price: unitPrice,
        unit: 'M',
        division: /OUTLET/i.test(fileText) ? 'OUTLET' : /MAIN/i.test(fileText) ? 'MAINLINE' : itemMatch.sub_line,
        destination: extractString(cells, colsDest) || null,
        delivery_date: null,
        match_status: itemMatch.confidence >= 0.85 ? 'auto' : itemMatch.confidence >= 0.7 ? 'review' : 'manual',
        warnings,
        suggestions,
        extracted_backing: itemMatch.backing,
        extracted_thickness: null,
      })
    }
  })

  const brand = tpl?.sp_key.includes('COACH') || fileText.toUpperCase().includes('COACH') ? 'COACH' : 'MK'

  return {
    filename: file.name,
    file_format: guessFileFormat(file),
    po_number: poNumber,
    sp_name: tpl?.sp_name ?? null,
    brand,
    parse_method: tpl ? 'TEMPLATE' : 'XLSX',
    parse_confidence: tpl
      ? Math.max(detected.confidence, lines.length > 0 ? 0.88 : 0.4)
      : lines.length > 0
        ? 0.72
        : 0.2,
    model: tpl ? `template:${tpl.sp_key}` : 'xlsx-heuristic',
    lines,
  }
}

function buildPrompt(fileName: string) {
  return `You are a PO parser for SOLTO Industries, a synthetic leather ERP.
Parse the attached PO file into JSON. The source can be PDF, image, English, Korean, or Chinese.
Return only valid JSON:
{
  "po_number": string | null,
  "sp_name": string | null,
  "brand": "MK" | "COACH" | "KS" | "DOMESTIC" | null,
  "parse_confidence": number,
  "lines": [{
    "line_number": number,
    "raw_description": string,
    "raw_color": string,
    "qty": number,
    "unit_price": number,
    "unit": string,
    "division": string | null,
    "destination": string | null,
    "delivery_date": string | null
  }]
}
File name: ${fileName}`
}

async function parseWithLLM(file: File): Promise<ParsedPOResult> {
  if (!process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY.includes('PLACEHOLDER')) {
    throw new Error('OPENROUTER_API_KEY not configured')
  }
  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  const mime = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png')

  // OpenRouter chat — image_url (image) 또는 텍스트 발췌. PDF는 사전에 텍스트 추출 필요.
  const userContent: Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string; detail?: 'low' | 'high' | 'auto' } }
  > = [{ type: 'text', text: buildPrompt(file.name) }]

  if (mime.startsWith('image/')) {
    const base64 = Buffer.from(bytes).toString('base64')
    userContent.push({
      type: 'image_url',
      image_url: { url: `data:${mime};base64,${base64}`, detail: 'high' },
    })
  } else if (mime === 'application/pdf') {
    throw new Error('PDF parsing requires text extraction first (use po-parser.ts main path).')
  } else {
    userContent.push({
      type: 'text',
      text: `(unsupported mime ${mime} — convert to text first)`,
    })
  }

  const result = await chat({
    model: PO_PARSE_MODEL,
    temperature: 0,
    max_tokens: 4096,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: userContent }],
  })
  const text = result.content
  const parsed = JSON.parse(String(text).replace(/^```json\s*|\s*```$/g, ''))
  const lines = Array.isArray(parsed.lines) ? parsed.lines : []

  return {
    filename: file.name,
    file_format: guessFileFormat(file),
    po_number: parsed.po_number ?? null,
    sp_name: parsed.sp_name ?? null,
    brand: parsed.brand ?? null,
    parse_method: 'OPENAI',
    parse_confidence: Number(parsed.parse_confidence) || (lines.length > 0 ? 0.75 : 0),
    model: result.model,
    lines: lines.map((line: any, index: number) => {
      const rawDesc = String(line.raw_description ?? line.description ?? '')
      const rawColor = String(line.raw_color ?? line.color ?? '')
      const itemMatch = matchMkItem(rawDesc)
      const colorMatch = normalizeColor(rawColor)
      const suggestions: Array<{ name: string; reason: string; score: number }> = []
      if (itemMatch.base_construction) {
        suggestions.push({
          name: itemMatch.normalized,
          reason: itemMatch.size_class
            ? `${itemMatch.base_construction} + ${itemMatch.size_class}`
            : itemMatch.base_construction,
          score: itemMatch.confidence,
        })
      }
      return {
        line_number: Number(line.line_number) || index + 1,
        raw_description: rawDesc,
        normalized_description: itemMatch.normalized,
        normalized_confidence: itemMatch.confidence,
        raw_color: rawColor,
        normalized_color: rawColor ? colorMatch.normalized : null,
        qty: Number(line.qty ?? line.quantity) || 0,
        unit_price: Number(line.unit_price) || 0,
        unit: String(line.unit ?? 'M'),
        division: line.division ?? itemMatch.sub_line ?? null,
        destination: line.destination ?? null,
        delivery_date: line.delivery_date ?? null,
        match_status:
          itemMatch.confidence >= 0.85 ? 'auto' : itemMatch.confidence >= 0.7 ? 'review' : 'manual',
        warnings: [...itemMatch.warnings, ...colorMatch.warnings],
        suggestions,
        extracted_backing: itemMatch.backing,
        extracted_thickness: null,
      } satisfies ParsedPOLine
    }),
  }
}

export const parsePOAsset = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'] },
  async (formData: FormData, ctx) => {
    const file = formData.get('file')
    if (!(file instanceof File)) throw new Error('file is required')

    return parsePOAssetFile(file, ctx.userId)
  },
)

export async function parsePOAssetFile(file: File, userId: string): Promise<ParsedPOResult> {
    const startedAt = Date.now()
    const supabase = await createServerSupabaseClient()
    let result: ParsedPOResult

    try {
      const format = guessFileFormat(file)
      result = format === 'XLSX' || format === 'XLS' || format === 'CSV' ? await parseSpreadsheet(file) : await parseWithLLM(file)
    } catch (error) {
      await (supabase as any).from('ai_po_parse_logs').insert({
        file_name: file.name,
        file_format: guessFileFormat(file),
        model: PO_PARSE_MODEL,
        response_confidence: null,
        line_count: null,
        latency_ms: Date.now() - startedAt,
        status: 'FAILED',
        error_message: error instanceof Error ? error.message : String(error),
        created_by: userId,
      })
      throw error
    }

    await (supabase as any).from('ai_po_parse_logs').insert({
      file_name: file.name,
      file_format: result.file_format,
      model: result.model,
      response_confidence: result.parse_confidence,
      line_count: result.lines.length,
      latency_ms: Date.now() - startedAt,
      status: 'SUCCESS',
      created_by: userId,
    })

    return result
}
