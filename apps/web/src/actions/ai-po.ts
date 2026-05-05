'use server'

import * as XLSX from 'xlsx'
import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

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
  match_status: 'auto' | 'suggest' | 'review'
  warnings: string[]
}

export type ParsedPOResult = {
  filename: string
  file_format: string
  po_number: string | null
  sp_name: string | null
  brand: string | null
  parse_method: 'XLSX' | 'OPENAI'
  parse_confidence: number
  model: string
  lines: ParsedPOLine[]
}

const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses'
const DEFAULT_MODEL = 'gpt-5.5'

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

  let currentDescription = ''
  const lines: ParsedPOLine[] = []

  rows.forEach((row) => {
    const cells = row as unknown[]
    const description = extractString(cells, [4, 5, 0, 1])
    const color = extractString(cells, [11, 7, 6, 2])
    const qty = parseNumber(cells[12] ?? cells[10] ?? cells[7] ?? cells[3])
    const unitPrice = parseNumber(cells[13] ?? cells[8] ?? cells[4])

    if (description && !color && qty === 0) {
      currentDescription = description
      return
    }

    if ((description || currentDescription) && color && qty > 0) {
      const rawDescription = currentDescription || description
      const normalized = normalizeDescription(rawDescription)
      lines.push({
        line_number: lines.length + 1,
        raw_description: rawDescription,
        normalized_description: normalized.normalized,
        normalized_confidence: normalized.confidence,
        raw_color: color,
        normalized_color: color.toUpperCase(),
        qty,
        unit_price: unitPrice,
        unit: 'M',
        division: /OUTLET/i.test(fileText) ? 'OUTLET' : /MAIN/i.test(fileText) ? 'MAINLINE' : null,
        destination: extractString(cells, [14, 9]) || null,
        delivery_date: null,
        match_status: normalized.confidence >= 0.85 ? 'auto' : 'review',
        warnings: normalized.warnings,
      })
    }
  })

  return {
    filename: file.name,
    file_format: guessFileFormat(file),
    po_number: poNumber,
    sp_name: null,
    brand: fileText.toUpperCase().includes('COACH') ? 'COACH' : 'MK',
    parse_method: 'XLSX',
    parse_confidence: lines.length > 0 ? 0.82 : 0.2,
    model: 'xlsx-local',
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

async function parseWithOpenAI(file: File): Promise<ParsedPOResult> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured')

  const model = process.env.OPENAI_MODEL ?? DEFAULT_MODEL
  const arrayBuffer = await file.arrayBuffer()
  const base64 = Buffer.from(arrayBuffer).toString('base64')
  const mime = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png')
  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: buildPrompt(file.name) },
            { type: 'input_file', filename: file.name, file_data: `data:${mime};base64,${base64}` },
          ],
        },
      ],
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenAI Responses API error: ${response.status} ${response.statusText}`)
  }

  const payload = await response.json()
  const text =
    payload.output_text ??
    payload.output?.flatMap((item: any) => item.content ?? [])
      .map((content: any) => content.text ?? '')
      .join('\n') ??
    ''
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
    model,
    lines: lines.map((line: any, index: number) => {
      const normalized = normalizeDescription(String(line.raw_description ?? line.description ?? ''))
      return {
        line_number: Number(line.line_number) || index + 1,
        raw_description: String(line.raw_description ?? line.description ?? ''),
        normalized_description: normalized.normalized,
        normalized_confidence: normalized.confidence,
        raw_color: String(line.raw_color ?? line.color ?? ''),
        normalized_color: line.raw_color ? String(line.raw_color).toUpperCase() : null,
        qty: Number(line.qty ?? line.quantity) || 0,
        unit_price: Number(line.unit_price) || 0,
        unit: String(line.unit ?? 'M'),
        division: line.division ?? null,
        destination: line.destination ?? null,
        delivery_date: line.delivery_date ?? null,
        match_status: normalized.confidence >= 0.85 ? 'auto' : 'review',
        warnings: normalized.warnings,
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
      result = format === 'XLSX' || format === 'XLS' || format === 'CSV' ? await parseSpreadsheet(file) : await parseWithOpenAI(file)
    } catch (error) {
      await (supabase as any).from('ai_po_parse_logs').insert({
        file_name: file.name,
        file_format: guessFileFormat(file),
        model: process.env.OPENAI_MODEL ?? DEFAULT_MODEL,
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
