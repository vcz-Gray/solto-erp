import 'server-only'

import * as XLSX from 'xlsx'
import { detectPoTemplate, matchMkItem, normalizeColor, PO_TEMPLATES } from '@/lib/po-templates'
import {
  loadTemplates as loadDbTemplates,
  detectTemplate as detectDbTemplate,
  parseWithTemplate as parseWithDbTemplate,
  diffHeaders as diffDbHeaders,
} from '@/lib/po-template-engine'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { normalizeDescription, enqueueUnmatched } from '@/actions/product-codes'

const STORAGE_BUCKET = 'po-files'
// OpenRouter 단일 게이트웨이 정책 (D06/D10) — OpenAI 직접 호출 폐지
import { chat, MODELS } from '@/lib/openrouter'

type SupabaseAdmin = ReturnType<typeof createServiceRoleClient>

interface RawParseLine {
  line_number?: number
  /** 한 파일에 여러 PO 가 있는 경우(예: 코치 RMS export 53컬럼), 라인이 속한 PO 번호.
   *  단일 PO 파일이면 빈 값 가능 — normalize 가 raw.po_number 로 채움. */
  po_number?: string | null
  /** 라인별 SP — RMS Details 처럼 한 파일에 여러 SP 가 섞인 경우. 단일 SP 파일이면 비어있음. */
  sp_name?: string | null
  raw_description?: string
  description?: string
  raw_color?: string | null
  color?: string | null
  raw_qty?: number | string | null
  qty?: number | string | null
  quantity?: number | string | null
  raw_unit_price?: number | string | null
  unit_price?: number | string | null
  currency?: string | null
  raw_currency?: string | null
  division?: string | null
  extracted_division?: string | null
  delivery_date?: string | null
  destination?: string | null
  extracted_thickness?: string | null
  extracted_backing?: string | null
}

interface RawParseResult {
  /** 단일 PO 파일에서는 헤더 PO# (= 모든 라인의 po_number). 멀티 PO 파일이면 첫 PO 또는 null. */
  po_number?: string | null
  sp_name?: string | null
  brand?: string | null
  detected_language?: string | null
  currency?: string | null
  parse_confidence?: number | null
  lines?: RawParseLine[]
}

/** parse_result.pos — UI 가 PO 별 탭/그룹을 그릴 수 있도록 라인 인덱스 보존 */
interface PoGroup {
  po_number: string
  sp_id: string | null
  sp_name: string | null
  sp_confidence: number
  brand: string | null
  line_count: number
  /** lines[] 배열 안에서 이 PO 에 속하는 라인의 0-base 인덱스 */
  line_indices: number[]
}

interface ParseLine {
  line_number: number
  /** 멀티 PO 파일에서 이 라인이 속한 PO 번호. 단일 PO 파일이면 header.po_number 와 동일. */
  po_number: string | null
  raw_description: string
  raw_color: string | null
  raw_qty: number | null
  raw_unit_price: number | null
  raw_currency: string | null
  matched_item_id: string | null
  matched_item_name: string | null
  match_confidence: number
  match_method: 'EXACT' | 'ALIAS' | 'EMBEDDING' | 'NONE'
  matched_color_id: string | null
  matched_color_name: string | null
  color_confidence: number
  suggestions: { item_id: string; item_name: string; similarity: number; match_reason: string }[]
  extracted_division: string | null
  extracted_thickness: string | null
  extracted_backing: string | null
  warnings: { type: string; message: string }[]
}

function modelName() {
  // 우선: 명시적 환경변수 → MODELS.PARSE_FAST (gpt-5.4) → 호출부에서 신뢰도 부족 시 PARSE_ACCURATE escalate
  return (
    process.env.PO_PARSE_MODEL ??
    process.env.OPENROUTER_PARSE_MODEL ??
    MODELS.PARSE_FAST
  )
}

async function appendLog(
  supabase: SupabaseAdmin,
  poFileId: string,
  stage: string,
  level: 'info' | 'warn' | 'error',
  message: string,
  detail?: Record<string, unknown>,
) {
  try {
    await supabase.rpc('append_po_log', {
      p_po_file_id: poFileId,
      p_stage: stage,
      p_level: level,
      p_message: message.slice(0, 1000),
      p_detail: detail ? JSON.parse(JSON.stringify(detail)) : null,
    })
  } catch {
    // Logging must not block parsing.
  }
}

async function markFailed(supabase: SupabaseAdmin, poFileId: string, message: string) {
  await appendLog(supabase, poFileId, 'FAILED', 'error', message)
  await supabase
    .from('po_files')
    .update({
      status: 'FAILED',
      error_message: message.slice(0, 500),
      parse_finished_at: new Date().toISOString(),
    })
    .eq('po_file_id', poFileId)
}

function parseNumber(value: unknown): number | null {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const parsed = Number(String(value).replace(/[$,\s]/g, ''))
  return Number.isFinite(parsed) ? parsed : null
}

function cleanCellValue(value: unknown): string {
  if (value == null) return ''
  return String(value)
    .replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/gi, '')
    .replace(/<phoneticPr\b[^>]*\/?>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim()
}

/** XLSX bytes → workbook (한 번 파싱해서 텍스트 직렬화와 템플릿 매칭 양쪽에 재사용) */
function readWorkbook(bytes: Uint8Array): XLSX.WorkBook | null {
  try {
    return XLSX.read(bytes, { type: 'array', cellDates: true, cellText: false })
  } catch {
    return null
  }
}

function spreadsheetTextFromWorkbook(workbook: XLSX.WorkBook, filename: string): string {
  if (workbook.SheetNames.length === 0) return `[FILE: ${filename}]\n`

  // 모든 시트를 직렬화 — LLM 한테 어느 시트가 PO 데이터인지 직접 판단하게 함.
  // (이전엔 SheetNames[0] 만 읽어서 RMS export 처럼 첫 시트가 메타였던 경우 PO 데이터 누락)
  const FILE_ROW_BUDGET = 1500 // 전체 파일 합계 한도 — RMS 145행 × 60컬럼 정도까지 여유 (Claude/GPT 1M ctx)
  const COL_LIMIT = 64
  const parts: string[] = [`[FILE: ${filename}]`]
  let remaining = FILE_ROW_BUDGET

  for (const sheetName of workbook.SheetNames) {
    if (remaining <= 0) {
      parts.push(`[...TRUNCATED at row budget ${FILE_ROW_BUDGET}]`)
      break
    }
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) continue
    const rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      raw: false,
      defval: '',
    }) as unknown[][]
    const take = rows.slice(0, remaining)
    remaining -= take.length
    const body = take
      .map((row) => row.slice(0, COL_LIMIT).map(cleanCellValue).join('\t'))
      .filter((row) => row.trim().length > 0)
    if (body.length > 0) {
      parts.push(`=== Sheet: ${sheetName} (${rows.length} rows total, ${take.length} shown) ===`)
      parts.push(body.join('\n'))
    }
  }

  return parts.join('\n')
}

function textFromBytes(bytes: Uint8Array, filename: string): string {
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 160_000))
  return `[FILE: ${filename}]\n${text}`
}

function buildPrompt(filename: string, hint?: { sp_name?: string; sp_key?: string; reason?: string }) {
  const hintBlock = hint?.sp_name
    ? `\n\nSP CONTEXT HINT (auto-detected, may be wrong):
- sp_name: ${hint.sp_name}
- sp_key: ${hint.sp_key ?? ''}
- reason: ${hint.reason ?? ''}
Use this as a strong hint for sp_name and brand. Verify against PO content.\n\nKnown SP catalogue (20+):\n${PO_TEMPLATES.map((t) => `- ${t.sp_key}: ${t.sp_name} (${t.identifiers.slice(0, 3).join(', ')})`).join('\n')}`
    : `\n\nKnown SP catalogue (try to match sp_name to one of these):\n${PO_TEMPLATES.map((t) => `- ${t.sp_name} (${t.identifiers.slice(0, 3).join(', ')})`).join('\n')}`

  return `You are a Purchase Order parser for Solto ERP, a synthetic leather fabric trading company.
The PO may be in English, Chinese, Korean, or Vietnamese.

Important:
- "sp_name" means the buyer/customer that issued the PO or owns the order.
- Do not use SOLTO, SOLTO INDUSTRIES, supplier, vendor, seller, shipper, or manufacturer names as sp_name.
- In JS/MMK style order sheets, JS CORPORATION is the customer and SOLTO INDUSTRIES is the supplier.${hintBlock}

Extract a single JSON object with this exact schema. Return JSON only, no markdown:
{
  "po_number": string | null,       // primary PO# (단일 PO 파일이면 그 PO#, 멀티 PO 파일이면 첫 번째 PO#)
  "po_issue_date": string | null,   // YYYY-MM-DD — PO 발행/작성 일자 (DATE / PO Date / 발행일 등 라벨)
  "sp_name": string | null,         // primary SP (멀티 PO 면 첫 번째 라인의 SP)
  "brand": "MK" | "COACH" | "KS" | "DOMESTIC" | null,
  "detected_language": "en" | "zh_cn" | "zh_tw" | "ko" | "vi",
  "currency": "USD" | "KRW" | "VND" | null,
  "parse_confidence": number,
  "lines": [
    {
      "line_number": number,
      "po_number": string | null,    // ★ 라인이 속한 PO#. 멀티 PO 파일이면 라인마다 다를 수 있음.
                                     //   단일 PO 파일이면 null 가능 (top-level po_number 와 동일하다고 간주)
      "raw_description": string,
      "raw_color": string | null,
      "raw_qty": number,
      "raw_unit_price": number | null,
      "raw_currency": "USD" | "KRW" | "VND" | null,
      "delivery_date": string | null,
      "destination": string | null,
      "extracted_division": "OUTLET" | "MAINLINE" | null,
      "extracted_thickness": string | null,
      "extracted_backing": string | null
    }
  ]
}

Multi-PO files (★ 중요):
- 한 파일에 여러 PO 번호가 섞여 있는 경우(예: 코치 RMS export Details 시트의 "SP RMPO #" 컬럼,
  또는 시몬느/리스트형 양식)에는 라인의 "po_number" 를 라인 단위로 정확히 채워주세요.
- 같은 PO# 의 라인들이 인접해 있지 않을 수도 있으니, 각 행을 그 행의 PO# 컬럼 값으로 정확히 태깅하세요.
- top-level "po_number" 는 파일 안의 첫 번째 라인의 PO# 로 두세요 (참고용).
- 단일 PO 파일이면 라인마다 동일한 po_number 를 적어도 되고, null 로 두어도 됩니다 (서버가 top-level 값으로 폴백).

Brand inference: PO# starting with MK/MKTE means MK, RMPO/MPO/T- prefix or "FS-YYYYMM-" pattern means COACH, KS- means KS, otherwise DOMESTIC.
Be conservative. Do not invent missing quantities, prices, colors, or delivery dates.
Skip rows that are obviously metadata/headers (e.g. "Export time", "Filter Condition", "FG Production Month").
File name: ${filename}`
}

async function callOpenRouter(input: {
  filename: string
  mimeType: string
  bytes: Uint8Array
  text?: string
  supplementalText?: string
  templateHint?: { sp_name?: string; sp_key?: string; reason?: string }
}) {
  const prompt = buildPrompt(input.filename, input.templateHint)
  const userContent: Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string; detail?: 'low' | 'high' | 'auto' } }
  > = [{ type: 'text', text: prompt }]

  if (input.supplementalText?.trim()) {
    userContent.push({
      type: 'text',
      text: `[EMAIL CONTEXT]\n${input.supplementalText.trim().slice(0, 16000)}`,
    })
  }

  // 텍스트 소스 우선 (XLSX/CSV 추출 결과)
  if (input.text != null) {
    userContent.push({ type: 'text', text: input.text })
  } else if (input.mimeType.startsWith('image/')) {
    // 이미지 PO → multimodal vision
    userContent.push({
      type: 'image_url',
      image_url: {
        url: `data:${input.mimeType};base64,${Buffer.from(input.bytes).toString('base64')}`,
        detail: 'high',
      },
    })
  } else if (input.mimeType === 'application/pdf') {
    // OpenRouter `file` content 타입 — Claude Sonnet 4.6 / GPT-5.4 PDF 직접 지원
    ;(userContent as Array<unknown>).push({
      type: 'file',
      file: {
        filename: input.filename,
        file_data: `data:application/pdf;base64,${Buffer.from(input.bytes).toString('base64')}`,
      },
    })
  } else {
    userContent.push({
      type: 'text',
      text: `(binary content omitted — ${input.mimeType}, ${input.bytes.byteLength} bytes — extract text or convert to image first)`,
    })
  }

  const result = await chat({
    model: modelName(),
    temperature: 0,
    // 멀티 PO 파일(코치 RMS 145행 등) 대응 — 라인당 ~80토큰 × 200라인 + 헤더 여유
    max_tokens: 32_000,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: userContent }],
  })

  const text = result.content
  const jsonText = text.replace(/^```json\s*|\s*```$/g, '').trim()
  return {
    raw: JSON.parse(jsonText) as RawParseResult,
    usage: {
      input_tokens: result.usage.prompt_tokens,
      output_tokens: result.usage.completion_tokens,
    },
  }
}

function tokenSimilarity(a: string, b: string): number {
  const aa = new Set(a.toLowerCase().split(/\s+/).filter(Boolean))
  const bb = new Set(b.toLowerCase().split(/\s+/).filter(Boolean))
  if (aa.size === 0 || bb.size === 0) return 0
  const inter = new Set([...aa].filter((x) => bb.has(x)))
  const union = new Set([...aa, ...bb])
  return inter.size / union.size
}

async function normalize(supabase: SupabaseAdmin, raw: RawParseResult, poFileId: string | null) {
  const spName = raw.sp_name?.trim() || null
  let spId: string | null = null
  let spConfidence = 0

  if (spName) {
    const { data } = await supabase
      .from('business_partners')
      .select('bp_id, kr_display_name, legal_name')
      .or(`legal_name.ilike.%${spName}%,kr_display_name.ilike.%${spName}%`)
      .limit(1)
      .maybeSingle()
    if (data) {
      spId = data.bp_id
      spConfidence = 0.85
    }
  }

  const lines: ParseLine[] = []
  for (const line of raw.lines ?? []) {
    const rawDescription = String(line.raw_description ?? line.description ?? '').trim()
    if (!rawDescription) continue

    // D06 §3.2 Step 1: token_dictionary canonical_form 정규화
    const normalizedDescription = await normalizeDescription(rawDescription).catch(() => rawDescription)
    const matchKey = normalizedDescription || rawDescription

    const rawColor = (line.raw_color ?? line.color ?? null) ? String(line.raw_color ?? line.color) : null
    let matchedItemId: string | null = null
    let matchedItemName: string | null = null
    let matchConfidence = 0
    let matchMethod: ParseLine['match_method'] = 'NONE'
    const suggestions: ParseLine['suggestions'] = []

    // 1) exact ILIKE alias 매칭 (정규화된 키로)
    const { data: aliasExact } = await supabase
      .from('item_aliases')
      .select('item_id, alias_name, items:item_id(common_name)')
      .ilike('alias_name', matchKey)
      .limit(1)
      .maybeSingle()
    if (aliasExact) {
      matchedItemId = aliasExact.item_id
      matchedItemName = (aliasExact.items as { common_name?: string } | null)?.common_name ?? null
      matchConfidence = 0.95
      matchMethod = 'ALIAS'
    }

    // 2) substring 매칭 — alias_name이 rawDescription의 substring이거나 그 반대
    if (!matchedItemId) {
      const { data: aliases } = await supabase
        .from('item_aliases')
        .select('item_id, alias_name, items:item_id(common_name)')
        .limit(1000)
      const rawLc = matchKey.toLowerCase()
      let best: { item_id: string; alias_name: string; common_name?: string; score: number } | null = null
      for (const a of aliases ?? []) {
        const aliasLc = (a.alias_name ?? '').toLowerCase().trim()
        if (!aliasLc) continue
        let score = 0
        if (rawLc.includes(aliasLc)) score = aliasLc.length / Math.max(rawLc.length, 1)
        else if (aliasLc.includes(rawLc)) score = rawLc.length / Math.max(aliasLc.length, 1)
        else {
          // 토큰 자카드 (구두점 제거)
          const tok = (s: string) => new Set(s.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean))
          const a1 = tok(rawLc), a2 = tok(aliasLc)
          const inter = [...a1].filter((x) => a2.has(x)).length
          const uni = new Set([...a1, ...a2]).size
          score = uni ? inter / uni : 0
        }
        if (score > 0.4 && (!best || score > best.score)) {
          best = {
            item_id: a.item_id,
            alias_name: a.alias_name ?? '',
            common_name: (a.items as { common_name?: string } | null)?.common_name,
            score,
          }
        }
      }
      if (best) {
        matchedItemId = best.item_id
        matchedItemName = best.common_name ?? null
        matchConfidence = Math.min(0.95, 0.7 + best.score * 0.25)
        matchMethod = 'ALIAS'
      }
    }

    if (!matchedItemId) {
      const query = matchKey.split(/\s+/).slice(0, 4).join('%')
      const { data: similarItems } = await supabase
        .from('items')
        .select('item_id, common_name')
        .ilike('common_name', `%${query}%`)
        .limit(8)

      for (const item of similarItems ?? []) {
        const similarity = tokenSimilarity(matchKey, item.common_name ?? '')
        suggestions.push({
          item_id: item.item_id,
          item_name: item.common_name ?? '',
          similarity,
          match_reason: 'token overlap',
        })
      }

      suggestions.sort((a, b) => b.similarity - a.similarity)
      const top = suggestions[0]
      if (top) {
        matchConfidence = top.similarity
        if (top.similarity >= 0.85) {
          matchedItemId = top.item_id
          matchedItemName = top.item_name
          matchMethod = 'EMBEDDING'
        }
      }
    }

    let matchedColorId: string | null = null
    let matchedColorName: string | null = null
    let colorConfidence = 0
    if (rawColor && matchedItemId) {
      // PostgREST .or() 의 콤마/공백/dash escape 이슈 회피 — 두 번 분리 query
      const safe = rawColor.replace(/[%,()]/g, ' ').trim()
      const tryFields: Array<'color_name_en' | 'color_name_zh_cn'> = ['color_name_en', 'color_name_zh_cn']
      for (const fld of tryFields) {
        const { data: color } = await supabase
          .from('color_variants')
          .select('color_id, color_name_en, color_name_zh_cn')
          .eq('item_id', matchedItemId)
          .ilike(fld, `%${safe}%`)
          .limit(1)
          .maybeSingle()
        if (color) {
          matchedColorId = color.color_id
          matchedColorName = color.color_name_en ?? color.color_name_zh_cn
          colorConfidence = 0.95
          break
        }
      }
    }

    const warnings: ParseLine['warnings'] = []
    if (matchConfidence < 0.85) {
      warnings.push({ type: 'LOW_CONFIDENCE', message: `Item match ${(matchConfidence * 100).toFixed(0)}%` })
    }

    // P1: 정규화 패턴 30+ (MK 변형) — 매칭 안 됐을 때 추가 suggestion
    const itemMatch = matchMkItem(rawDescription)
    if (!matchedItemId && itemMatch.confidence >= 0.7) {
      suggestions.unshift({
        item_id: `__pattern:${itemMatch.normalized}`,
        item_name: itemMatch.normalized,
        similarity: itemMatch.confidence,
        match_reason: `Pattern: ${itemMatch.base_construction ?? '?'} / ${itemMatch.size_class ?? '?'}${itemMatch.sub_line ? ' / ' + itemMatch.sub_line : ''}`,
      })
      if (itemMatch.warnings.includes('CHINESE_DETECTED')) {
        warnings.push({ type: 'CHINESE_DETECTED', message: 'Chinese detected — verify color/item name' })
      }
    }
    // P1: 컬러 다국어 정규화
    if (rawColor) {
      const cn = normalizeColor(rawColor)
      if (cn.warnings.includes('CHINESE_DETECTED')) {
        warnings.push({ type: 'CHINESE_DETECTED', message: `Color auto-translated: "${rawColor}" → "${cn.normalized}"` })
      }
    }

    // D06 §3.2 Step 4: 매칭 실패 시 unmatched_alias_queue에 적재 (관리자 확인)
    if (!matchedItemId) {
      const top = suggestions[0]
      await enqueueUnmatched({
        po_file_id: poFileId,
        raw_description: rawDescription,
        raw_color: rawColor,
        source_sp_id: spId,
        source_brand: raw.brand ?? null,
        suggested_item_id: top && !top.item_id.startsWith('__pattern:') ? top.item_id : null,
        suggested_score: top?.similarity ?? null,
        suggestions: suggestions.slice(0, 3).map((s) => ({
          item_id: s.item_id,
          item_name: s.item_name,
          similarity: s.similarity,
          reason: s.match_reason,
        })),
      }).catch((e) => console.warn('[po-parser] enqueueUnmatched skipped:', e))
    }

    // 라인 PO# — LLM 이 라인별로 채웠으면 그 값, 아니면 top-level po_number 로 폴백
    const linePoNumber = (line.po_number?.trim() || null) ?? (raw.po_number?.trim() || null) ?? null

    lines.push({
      line_number: Number(line.line_number) || lines.length + 1,
      po_number: linePoNumber,
      raw_description: rawDescription,
      raw_color: rawColor,
      raw_qty: parseNumber(line.raw_qty ?? line.qty ?? line.quantity),
      raw_unit_price: parseNumber(line.raw_unit_price ?? line.unit_price),
      raw_currency: (line.raw_currency ?? line.currency ?? raw.currency ?? null) as string | null,
      matched_item_id: matchedItemId,
      matched_item_name: matchedItemName,
      match_confidence: matchConfidence,
      match_method: matchMethod,
      matched_color_id: matchedColorId,
      matched_color_name: matchedColorName,
      color_confidence: colorConfidence,
      suggestions: suggestions.slice(0, 3),
      extracted_division: (line.extracted_division ?? line.division ?? null) as string | null,
      extracted_thickness: line.extracted_thickness ?? null,
      extracted_backing: line.extracted_backing ?? null,
      warnings,
    })
  }

  // ─── Multi-PO 그룹핑 + 그룹별 SP 매칭 ──────────────────────────────
  // raw.lines 의 sp_name (라인별) 을 그대로 보존하기 위해 별도 맵 필요
  // (위 lines[] 는 ParseLine 으로 변환되었고 sp_name 필드 없음)
  const lineSpNames: (string | null)[] = (raw.lines ?? []).map((l) => l.sp_name?.trim() || null)

  const groupMap = new Map<string, number[]>()
  for (let i = 0; i < lines.length; i++) {
    const key = lines[i]!.po_number || raw.po_number || ''
    if (!key) continue
    if (!groupMap.has(key)) groupMap.set(key, [])
    groupMap.get(key)!.push(i)
  }

  // SP 매칭 — 그룹별 첫 라인의 sp_name 기준. 같은 SP 이름이면 캐시.
  const spCache = new Map<string, { sp_id: string | null; sp_name: string | null; sp_confidence: number }>()
  spCache.set('__primary__', { sp_id: spId, sp_name: spName, sp_confidence: spConfidence })
  if (spName) spCache.set(spName.toLowerCase(), { sp_id: spId, sp_name: spName, sp_confidence: spConfidence })

  async function resolveSp(name: string | null): Promise<{ sp_id: string | null; sp_name: string | null; sp_confidence: number }> {
    if (!name) return spCache.get('__primary__')!
    const k = name.toLowerCase()
    const hit = spCache.get(k)
    if (hit) return hit
    try {
      const { data } = await supabase
        .from('business_partners')
        .select('bp_id, kr_display_name, legal_name')
        .or(`legal_name.ilike.%${name}%,kr_display_name.ilike.%${name}%`)
        .limit(1)
        .maybeSingle()
      const resolved = { sp_id: data?.bp_id ?? null, sp_name: name, sp_confidence: data ? 0.85 : 0 }
      spCache.set(k, resolved)
      return resolved
    } catch {
      const resolved = { sp_id: null, sp_name: name, sp_confidence: 0 }
      spCache.set(k, resolved)
      return resolved
    }
  }

  const pos: PoGroup[] = []
  if (groupMap.size === 0 && lines.length > 0) {
    pos.push({
      po_number: raw.po_number ?? '',
      sp_id: spId,
      sp_name: spName,
      sp_confidence: spConfidence,
      brand: raw.brand ?? null,
      line_count: lines.length,
      line_indices: lines.map((_, i) => i),
    })
  } else {
    for (const [poNum, idx] of groupMap.entries()) {
      // 그룹의 첫 라인의 sp_name 으로 BP 매칭. 라인에 없으면 primary.
      const firstLineIdx = idx[0]!
      const lineSp = lineSpNames[firstLineIdx] ?? null
      const resolved = await resolveSp(lineSp)
      pos.push({
        po_number: poNum,
        sp_id: resolved.sp_id,
        sp_name: resolved.sp_name,
        sp_confidence: resolved.sp_confidence,
        brand: raw.brand ?? null,
        line_count: idx.length,
        line_indices: idx,
      })
    }
  }

  return {
    header: {
      sp_id: spId,
      sp_name: spName,
      sp_confidence: spConfidence,
      po_number: pos[0]?.po_number ?? raw.po_number ?? null,
      po_issue_date: (raw as { po_issue_date?: string | null }).po_issue_date ?? null,
      brand: raw.brand ?? null,
      detected_language: raw.detected_language ?? 'en',
    },
    lines,
    pos,
  }
}

export async function processPoFile(poFileId: string, forceMethod?: string) {
  const supabase = createServiceRoleClient()

  try {
    const { data: poFile, error: fileError } = await supabase
      .from('po_files')
      .select('po_file_id, original_filename, file_format, storage_path, source_email_id, source_attachment_id')
      .eq('po_file_id', poFileId)
      .single()
    if (fileError || !poFile) throw new Error(`PO file not found: ${poFileId}`)

    await supabase
      .from('po_files')
      .update({
        status: 'PARSING',
        error_message: null,
        parse_started_at: new Date().toISOString(),
        parse_finished_at: null,
        processing_log: [],
      })
      .eq('po_file_id', poFileId)

    await appendLog(supabase, poFileId, 'STORAGE_FETCH', 'info', 'Fetching file...', {
      filename: poFile.original_filename,
    })

    const { data: blob, error: downloadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(poFile.storage_path)
    if (downloadError || !blob) throw new Error(`Storage download failed: ${downloadError?.message}`)

    const bytes = new Uint8Array(await blob.arrayBuffer())
    const format = poFile.file_format
    const filename = poFile.original_filename
    const mimeType = blob.type || 'application/octet-stream'

    await appendLog(supabase, poFileId, 'AI_PARSE', 'info', `Parsing with ${modelName()}...`, {
      runtime: 'vercel-serverless',
      format,
    })

    // XLSX 면 workbook 한 번만 파싱 (DB 템플릿 매칭 + LLM 텍스트 양쪽 재사용)
    const workbook =
      format === 'XLS' || format === 'XLSX' ? readWorkbook(bytes) : null

    // === [Phase A] code_master 'po_template' DB 템플릿 매칭 시도 ===
    let raw: RawParseResult | null = null
    let usage: { input_tokens: number; output_tokens: number } | undefined
    let parseSource: 'TEMPLATE_DETERMINISTIC' | 'LLM' = 'LLM'
    let matchedTemplateCode: string | null = null
    let supplementalText: string | undefined

    if (workbook) {
      try {
        const dbTemplates = await loadDbTemplates()
        const m = detectDbTemplate(workbook, filename, dbTemplates)
        if (m) {
          await appendLog(
            supabase,
            poFileId,
            'TEMPLATE_DETERMINISTIC',
            'info',
            `DB 템플릿 매칭: ${m.template.label} (sheet=${m.sheet_name})`,
            { template_code: m.template.code, sheet: m.sheet_name },
          )
          // Drift 검사 — 컬럼 헤더 시그니처 비교. extra/missing 보고.
          const drift = diffDbHeaders(workbook, m.sheet_name, m.template)
          if (drift.extra_in_sheet.length > 0 || drift.missing_in_sheet.length > 0) {
            await appendLog(
              supabase,
              poFileId,
              'TEMPLATE_DRIFT',
              drift.missing_in_sheet.length > 0 ? 'warn' : 'info',
              `Header drift detected — extra=${drift.extra_in_sheet.length} missing=${drift.missing_in_sheet.length}`,
              drift,
            )
          }
          const det = parseWithDbTemplate(workbook, m.template, m.sheet_name)
          // RawParseResult 형태로 변환
          raw = {
            po_number: det.po_number,
            sp_name: det.sp_name,
            brand: det.brand,
            detected_language: det.detected_language,
            currency: det.currency,
            parse_confidence: det.parse_confidence,
            lines: det.lines.map((l) => ({
              line_number: l.line_number,
              po_number: l.po_number ?? null,
              sp_name: l.sp_name ?? null,
              raw_description: l.raw_description,
              raw_color: l.raw_color,
              raw_qty: l.raw_qty,
              raw_unit_price: l.raw_unit_price,
              raw_currency: l.raw_currency ?? null,
              delivery_date: l.delivery_date ?? null,
              destination: l.destination ?? null,
            })),
          }
          parseSource = 'TEMPLATE_DETERMINISTIC'
          matchedTemplateCode = m.template.code
        }
      } catch (e) {
        await appendLog(supabase, poFileId, 'TEMPLATE_DETERMINISTIC', 'warn',
          `Template engine failed, falling back to LLM: ${(e as Error).message}`)
      }
    }

    // === [Phase B] 템플릿 매칭 안 됐으면 기존 LLM 흐름 ===
    if (!raw) {
      const text =
        workbook
          ? spreadsheetTextFromWorkbook(workbook, filename)
          : format === 'CSV'
            ? new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 160_000))
            : format === 'EMAIL'
              ? textFromBytes(bytes, filename)
              : undefined

      // Email 출처 PO — 이메일 본문 + 형제 첨부파일을 LLM 보조 컨텍스트로 추가
      if (poFile.source_email_id) {
        const { data: emailContext } = await supabase
          .from('email_inbox')
          .select('subject, from_address, body_text, body_preview')
          .eq('email_id', poFile.source_email_id)
          .maybeSingle()

        const attachmentContextParts: string[] = []
        const { data: relatedAttachments } = await supabase
          .from('email_attachments')
          .select('attachment_id, filename, storage_path, mime_type')
          .eq('email_id', poFile.source_email_id)
          .neq('attachment_id', poFile.source_attachment_id ?? '')
          .order('created_at', { ascending: true })

        for (const attachment of relatedAttachments ?? []) {
          if (!attachment.storage_path) continue
          try {
            const { data: siblingBlob, error: siblingError } = await supabase.storage
              .from(STORAGE_BUCKET)
              .download(attachment.storage_path)
            if (siblingError || !siblingBlob) continue
            const siblingBytes = new Uint8Array(await siblingBlob.arrayBuffer())
            const siblingFormat = attachment.filename ? attachment.filename.toLowerCase().split('.').pop() ?? '' : ''
            let siblingText: string | undefined
            if (siblingFormat === 'xls' || siblingFormat === 'xlsx' || siblingFormat === 'xlsm' || siblingFormat === 'csv') {
              const siblingWb = readWorkbook(siblingBytes)
              siblingText = siblingWb
                ? spreadsheetTextFromWorkbook(siblingWb, attachment.filename ?? 'attachment')
                : textFromBytes(siblingBytes, attachment.filename ?? 'attachment')
            } else if (/text|csv|xml|html|json/i.test(attachment.mime_type ?? '') || siblingFormat === 'txt') {
              siblingText = textFromBytes(siblingBytes, attachment.filename ?? 'attachment')
            }
            if (siblingText?.trim()) {
              attachmentContextParts.push(
                `[ATTACHMENT: ${attachment.filename ?? attachment.attachment_id}]\n${siblingText.trim().slice(0, 6000)}`,
              )
            }
          } catch {
            // ignore sibling extraction failures
          }
        }

        if (emailContext || attachmentContextParts.length > 0) {
          supplementalText = [
            emailContext
              ? [
                  `Subject: ${emailContext.subject ?? ''}`,
                  `From: ${emailContext.from_address ?? ''}`,
                  '',
                  emailContext.body_text?.trim() || emailContext.body_preview?.trim() || '',
                ]
                  .filter(Boolean)
                  .join('\n')
              : '',
            ...attachmentContextParts,
          ]
            .filter(Boolean)
            .join('\n\n')
        }
      }

      // P1: SP 템플릿 hint (LLM 에 힌트 주입 — Phase A 폴백 케이스)
      const previewText = text ?? new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 4096))
      const detected = detectPoTemplate(previewText, filename, undefined)
      if (detected.template) {
        await appendLog(supabase, poFileId, 'TEMPLATE_DETECT', 'info',
          `SP 템플릿 감지: ${detected.template.sp_name}`, {
            sp_key: detected.template.sp_key,
            confidence: detected.confidence,
            reason: detected.reason,
          })
      }
      const llm = await callOpenRouter({
        filename,
        mimeType,
        bytes,
        text,
        supplementalText,
        templateHint: detected.template
          ? {
              sp_name: detected.template.sp_name,
              sp_key: detected.template.sp_key,
              reason: detected.reason,
            }
          : undefined,
      })
      raw = llm.raw
      usage = llm.usage
    }

    await appendLog(supabase, poFileId, 'NORMALIZE', 'info', 'Normalizing parsed lines...')
    const { header, lines, pos } = await normalize(supabase, raw, poFileId)
    const confidence =
      raw.parse_confidence ??
      (lines.length > 0 ? lines.reduce((sum, line) => sum + line.match_confidence, 0) / lines.length : 0)

    if (pos.length > 1) {
      await appendLog(supabase, poFileId, 'MULTI_PO', 'info',
        `Multi-PO detected: ${pos.length} POs in one file (${lines.length} lines total)`,
        { pos: pos.map((p) => ({ po_number: p.po_number, line_count: p.line_count })) })
    }

    // parse_method 는 VARCHAR(15) 제약 — 값을 짧게 유지. 템플릿 코드는 parse_result.matched_template_code 로 별도 보존.
    const methodShort =
      forceMethod ??
      (parseSource === 'TEMPLATE_DETERMINISTIC' ? 'TEMPLATE' : 'LLM')
    const result = {
      status: 'PARSED',
      parse_method: methodShort,
      parse_source: parseSource,
      matched_template_code: matchedTemplateCode,
      parse_confidence: confidence,
      header,
      lines,
      pos,
      provenance: {
        source_email_id: poFile.source_email_id ?? null,
        source_attachment_id: poFile.source_attachment_id ?? null,
        email_body_used: Boolean(supplementalText?.trim()),
      },
      errors: [],
      llm_usage:
        parseSource === 'LLM'
          ? {
              input_tokens: usage?.input_tokens ?? 0,
              output_tokens: usage?.output_tokens ?? 0,
              model: modelName(),
            }
          : { input_tokens: 0, output_tokens: 0, model: 'deterministic' },
    }

    await supabase
      .from('po_files')
      .update({
        status: 'PARSED',
        parse_method: result.parse_method,
        parse_confidence: confidence,
        parse_result: result as never,
        line_count: lines.length,
        sp_id: header.sp_id,
        brand: header.brand,
        error_message: null,
        parse_finished_at: new Date().toISOString(),
      })
      .eq('po_file_id', poFileId)

    await appendLog(supabase, poFileId, 'COMPLETE', 'info', 'Done', { line_count: lines.length })

    // 업로더에게 알림 — 분석 완료, 확정 필요
    try {
      const { data: poRow } = await supabase
        .from('po_files')
        .select('collected_by_user_id, original_filename')
        .eq('po_file_id', poFileId)
        .maybeSingle()
      const uploaderId = (poRow as { collected_by_user_id?: string | null } | null)?.collected_by_user_id
      const filename = (poRow as { original_filename?: string } | null)?.original_filename ?? ''
      if (uploaderId) {
        await (supabase as unknown as { from: (n: string) => ReturnType<typeof supabase.from> })
          .from('notifications')
          .insert({
            user_id: uploaderId,
            type: 'TASK',
            category: 'po_parsed',
            title: 'AI 분석 완료 — 확정 필요',
            body: `${filename} 분석이 완료되었습니다. PO 상세에서 위클리 반영을 확정해 주세요.`,
            link: `/po/parse/${poFileId}`,
            is_read: false,
          } as never)
      }
    } catch (e) {
      console.warn('[po-parser] notification insert skipped:', e)
    }

    return result
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await markFailed(supabase, poFileId, message)
    throw error
  }
}
