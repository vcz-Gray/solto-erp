// po-llm-parser — PO 파일 → 구조화된 결과(po_files.parse_result JSONB)
//
// 입력: { po_file_id: string, force_method?: 'TEMPLATE' | 'LLM' | 'OCR_LLM' | 'MANUAL' }
//
// 처리 단계 (각 단계마다 Realtime parse_progress emit):
//   1. STORAGE_FETCH  — Storage에서 파일 다운로드
//   2. TEXT_EXTRACT   — PDF/XLSX/IMG → 텍스트 또는 이미지 base64
//   3. LLM_PARSE      — OpenRouter (anthropic/claude-haiku-4.5)
//   4. NORMALIZE      — token_dictionary + item_aliases + 유사도
//   5. COMPLETE       — po_files UPDATE status=PARSED
//
// 모든 AI 호출은 OpenRouter 단일 게이트웨이.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const STORAGE_BUCKET = 'po-files'

const MODELS = {
  PARSE_FAST: 'anthropic/claude-haiku-4.5',
  PARSE_ACCURATE: 'anthropic/claude-sonnet-4.5',
  VISION: 'anthropic/claude-haiku-4.5',
}

interface ParseLine {
  line_number: number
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

interface ParseResult {
  status: 'PARSED' | 'FAILED'
  parse_method: string
  parse_confidence: number
  header: {
    sp_id: string | null
    sp_name: string | null
    sp_confidence: number
    po_number: string | null
    brand: string | null
    detected_language: string
  }
  lines: ParseLine[]
  errors: { line_number: number; error_type: string; message: string }[]
  llm_usage?: { input_tokens: number; output_tokens: number; model: string }
}

async function emitProgress(
  supabase: ReturnType<typeof createClient>,
  poFileId: string,
  stage: string,
  progress: number,
  message: string,
  detail?: Record<string, unknown>,
) {
  // 1) 영속 로그 기록
  await appendLog(supabase, poFileId, stage, 'info', message, detail)
  // 2) Realtime broadcast
  const ch = supabase.channel(`po_files:${poFileId}`)
  await ch.send({ type: 'broadcast', event: 'parse_progress', payload: { stage, progress, message } })
  await ch.unsubscribe()
}

async function appendLog(
  supabase: ReturnType<typeof createClient>,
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
    // 로그 실패는 무시 — 본 처리에 영향 없음
  }
}

// 단일 fetch 타임아웃 헬퍼 (밀리초)
async function fetchWithTimeout(url: string, init: RequestInit & { timeoutMs?: number }): Promise<Response> {
  const ctrl = new AbortController()
  const tid = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 60_000)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } finally {
    clearTimeout(tid)
  }
}

async function openRouterChat(
  messages: { role: string; content: unknown }[],
  opts?: { model?: string; jsonMode?: boolean; max_tokens?: number },
): Promise<{ content: string; model: string; usage: { prompt_tokens: number; completion_tokens: number } }> {
  const apiKey = Deno.env.get('OPENROUTER_API_KEY')
  if (!apiKey) throw new Error('OPENROUTER_API_KEY missing')
  const body: Record<string, unknown> = {
    model: opts?.model ?? MODELS.PARSE_FAST,
    messages,
    temperature: 0,
    max_tokens: opts?.max_tokens ?? 4096,
  }
  if (opts?.jsonMode) body.response_format = { type: 'json_object' }
  const r = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': Deno.env.get('OPENROUTER_SITE_URL') ?? '',
      'X-Title': Deno.env.get('OPENROUTER_APP_NAME') ?? 'Solto ERP',
    },
    body: JSON.stringify(body),
    timeoutMs: 60_000, // 60초
  })
  if (!r.ok) {
    const errBody = (await r.text()).slice(0, 500)
    throw new Error(`OpenRouter ${r.status}: ${errBody}`)
  }
  const data = (await r.json()) as {
    model: string
    choices: { message: { content: string } }[]
    usage: { prompt_tokens: number; completion_tokens: number }
  }
  return { content: data.choices[0]?.message.content ?? '', model: data.model, usage: data.usage }
}

async function extractText(
  fileBytes: Uint8Array,
  format: string,
  filename: string,
): Promise<{ text: string; isImage: boolean }> {
  if (format === 'PDF' || format === 'IMG') return { text: '', isImage: true }
  if (format === 'XLS' || format === 'XLSX' || format === 'CSV' || format === 'EMAIL') {
    const dec = new TextDecoder('utf-8', { fatal: false })
    const text = dec.decode(fileBytes.slice(0, 100_000))
    return { text: `[FILE: ${filename}]\n${text}`, isImage: false }
  }
  const dec = new TextDecoder('utf-8', { fatal: false })
  return { text: dec.decode(fileBytes.slice(0, 100_000)), isImage: false }
}

async function llmParse(
  text: string,
  isImage: boolean,
  imageBase64: string | null,
  mimeType: string,
): Promise<{ raw: Record<string, unknown>; usage: { prompt_tokens: number; completion_tokens: number; model: string } }> {
  const systemPrompt = `You are a Purchase Order parser for a synthetic leather fabric trading company (Solto Industries).
The PO may be in English, Chinese (Simplified/Traditional), Korean, or Vietnamese.

Extract a single JSON object with this exact schema (no markdown, no commentary):
{
  "po_number": string | null,
  "sp_name": string | null,
  "brand": "MK" | "COACH" | "KS" | "DOMESTIC" | null,
  "detected_language": "en" | "zh_cn" | "zh_tw" | "ko" | "vi",
  "currency": "USD" | "KRW" | "VND" | null,
  "po_date": string | null,
  "lines": [
    {
      "line_number": number,
      "raw_description": string,
      "raw_color": string | null,
      "raw_qty": number,
      "raw_unit": string,
      "raw_unit_price": number,
      "delivery_date": string | null,
      "destination": string | null,
      "item_code": string | null,
      "extracted_division": "OUTLET" | "MAINLINE" | null,
      "extracted_thickness": string | null,
      "extracted_backing": string | null
    }
  ]
}

Brand inference: PO# starting with MK/MKTE → MK, RMPO/T- prefix → COACH, KS- → KS, otherwise DOMESTIC.
Be conservative — never invent data.`

  const userParts: unknown[] = []
  if (isImage && imageBase64) {
    userParts.push({
      type: 'image_url',
      image_url: { url: `data:${mimeType};base64,${imageBase64}`, detail: 'high' },
    })
    userParts.push({ type: 'text', text: 'Parse this Purchase Order and extract all line items as JSON.' })
  } else {
    userParts.push({ type: 'text', text: `Parse this Purchase Order text:\n\n${text}` })
  }

  const result = await openRouterChat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userParts },
    ],
    { model: isImage ? MODELS.VISION : MODELS.PARSE_FAST, jsonMode: true },
  )
  const raw = JSON.parse(result.content) as Record<string, unknown>
  return {
    raw,
    usage: {
      prompt_tokens: result.usage.prompt_tokens,
      completion_tokens: result.usage.completion_tokens,
      model: result.model,
    },
  }
}

async function normalize(
  supabase: ReturnType<typeof createClient>,
  raw: Record<string, unknown>,
): Promise<{ header: ParseResult['header']; lines: ParseLine[] }> {
  const rawLines = (raw.lines as Record<string, unknown>[]) ?? []

  const spName = (raw.sp_name as string) ?? null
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
      spId = data.bp_id as string
      spConfidence = 0.85
    }
  }

  const header: ParseResult['header'] = {
    sp_id: spId,
    sp_name: spName,
    sp_confidence: spConfidence,
    po_number: (raw.po_number as string) ?? null,
    brand: (raw.brand as string) ?? null,
    detected_language: (raw.detected_language as string) ?? 'en',
  }

  const lines: ParseLine[] = []
  for (const r of rawLines) {
    const rawDesc = String(r.raw_description ?? '')
    const rawColor = (r.raw_color as string) ?? null
    const lineNo = Number(r.line_number ?? lines.length + 1)

    let itemId: string | null = null
    let itemName: string | null = null
    let conf = 0
    let method: ParseLine['match_method'] = 'NONE'
    const suggestions: ParseLine['suggestions'] = []

    // 1단계: alias exact (대소문자 무시)
    const { data: aliasRow } = await supabase
      .from('item_aliases')
      .select('item_id, alias_name, items:item_id(common_name)')
      .ilike('alias_name', rawDesc)
      .limit(1)
      .maybeSingle()
    if (aliasRow) {
      itemId = aliasRow.item_id as string
      itemName = (aliasRow.items as { common_name?: string } | null)?.common_name ?? null
      conf = 0.95
      method = 'ALIAS'
    }

    // 2단계: 토큰 유사도 (jaccard)
    if (!itemId) {
      const tokens = rawDesc.split(/\s+/).slice(0, 3).join('%')
      const { data: similarItems } = await supabase
        .from('items')
        .select('item_id, common_name')
        .ilike('common_name', `%${tokens}%`)
        .limit(5)
      if (similarItems && similarItems.length > 0) {
        for (const s of similarItems) {
          const a = new Set(rawDesc.toLowerCase().split(/\s+/))
          const b = new Set(((s.common_name as string) ?? '').toLowerCase().split(/\s+/))
          const inter = new Set([...a].filter((x) => b.has(x)))
          const union = new Set([...a, ...b])
          const sim = union.size === 0 ? 0 : inter.size / union.size
          suggestions.push({
            item_id: s.item_id as string,
            item_name: (s.common_name as string) ?? '',
            similarity: sim,
            match_reason: 'token overlap',
          })
        }
        suggestions.sort((a, b) => b.similarity - a.similarity)
        const top = suggestions[0]
        if (top && top.similarity >= 0.85) {
          itemId = top.item_id
          itemName = top.item_name
          conf = top.similarity
          method = 'EMBEDDING'
        } else if (top) {
          conf = top.similarity
        }
      }
    }

    let colorId: string | null = null
    let colorName: string | null = null
    let colorConf = 0
    if (rawColor && itemId) {
      const { data: cv } = await supabase
        .from('color_variants')
        .select('color_id, color_name')
        .eq('item_id', itemId)
        .ilike('color_name', rawColor)
        .limit(1)
        .maybeSingle()
      if (cv) {
        colorId = cv.color_id as string
        colorName = cv.color_name as string
        colorConf = 0.95
      }
    }

    const warnings: ParseLine['warnings'] = []
    if (conf < 0.85) warnings.push({ type: 'LOW_CONFIDENCE', message: `Item match ${(conf * 100).toFixed(0)}%` })
    if (rawColor && /[一-鿿]/.test(rawColor)) {
      warnings.push({ type: 'CHINESE_DETECTED', message: 'Chinese color name detected' })
    }

    lines.push({
      line_number: lineNo,
      raw_description: rawDesc,
      raw_color: rawColor,
      raw_qty: Number(r.raw_qty ?? 0) || null,
      raw_unit_price: Number(r.raw_unit_price ?? 0) || null,
      raw_currency: (r.raw_currency as string) ?? null,
      matched_item_id: itemId,
      matched_item_name: itemName,
      match_confidence: conf,
      match_method: method,
      matched_color_id: colorId,
      matched_color_name: colorName,
      color_confidence: colorConf,
      suggestions: suggestions.slice(0, 3),
      extracted_division: (r.extracted_division as string) ?? null,
      extracted_thickness: (r.extracted_thickness as string) ?? null,
      extracted_backing: (r.extracted_backing as string) ?? null,
      warnings,
    })
  }

  return { header, lines }
}

async function processOne(
  supabase: ReturnType<typeof createClient>,
  poFileId: string,
  forceMethod?: string,
): Promise<ParseResult> {
  const { data: poFile, error: fileErr } = await supabase
    .from('po_files')
    .select('po_file_id, original_filename, file_format, storage_path, sp_id')
    .eq('po_file_id', poFileId)
    .single()
  if (fileErr || !poFile) throw new Error(`po_file not found: ${poFileId}`)

  await supabase
    .from('po_files')
    .update({
      status: 'PARSING',
      error_message: null,
      parse_started_at: new Date().toISOString(),
      parse_finished_at: null,
      processing_log: [],  // 새 시도 — 이전 로그 초기화 (감사 로그는 audit_log에 별도 보존)
    })
    .eq('po_file_id', poFileId)
  await emitProgress(supabase, poFileId, 'STORAGE_FETCH', 5, 'Fetching file...', { filename: poFile.original_filename })

  const { data: blob, error: dlErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(poFile.storage_path as string)
  if (dlErr || !blob) throw new Error(`Storage download failed: ${dlErr?.message}`)
  const fileBytes = new Uint8Array(await blob.arrayBuffer())
  const mimeType = blob.type || 'application/octet-stream'

  await emitProgress(supabase, poFileId, 'TEXT_EXTRACT', 20, 'Extracting text...')
  const { text, isImage } = await extractText(
    fileBytes,
    poFile.file_format as string,
    poFile.original_filename as string,
  )

  await emitProgress(supabase, poFileId, 'LLM_PARSE', 40, 'AI parsing...')
  let imageBase64: string | null = null
  if (isImage) {
    let bin = ''
    for (const b of fileBytes) bin += String.fromCharCode(b)
    imageBase64 = btoa(bin)
  }
  const { raw, usage } = await llmParse(text, isImage, imageBase64, mimeType)

  await emitProgress(supabase, poFileId, 'NORMALIZE', 75, 'Normalizing items...')
  const { header, lines } = await normalize(supabase, raw)

  const conf = lines.length > 0 ? lines.reduce((s, l) => s + l.match_confidence, 0) / lines.length : 0

  const result: ParseResult = {
    status: 'PARSED',
    parse_method: forceMethod ?? (isImage ? 'OCR_LLM' : 'LLM'),
    parse_confidence: conf,
    header,
    lines,
    errors: [],
    llm_usage: { input_tokens: usage.prompt_tokens, output_tokens: usage.completion_tokens, model: usage.model },
  }

  await emitProgress(supabase, poFileId, 'COMPLETE', 100, 'Done')

  await supabase
    .from('po_files')
    .update({
      status: 'PARSED',
      parse_method: result.parse_method,
      parse_confidence: conf,
      parse_result: result as never,
      line_count: lines.length,
      sp_id: header.sp_id,
      brand: header.brand,
      error_message: null,
      parse_finished_at: new Date().toISOString(),
    })
    .eq('po_file_id', poFileId)

  return result
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const body = (await req.json()) as { po_file_id?: string; force_method?: string }
    if (!body.po_file_id) {
      return new Response(JSON.stringify({ error: 'po_file_id required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )
    // 전체 타임아웃 — 120초. 초과 시 자동 FAILED.
    const OVERALL_TIMEOUT_MS = 120_000
    try {
      const result = await Promise.race([
        processOne(supabase, body.po_file_id, body.force_method),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Overall timeout: parse exceeded ${OVERALL_TIMEOUT_MS / 1000}s`)),
            OVERALL_TIMEOUT_MS,
          ),
        ),
      ])
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      await appendLog(supabase, body.po_file_id, 'FAILED', 'error', msg, { stack: e instanceof Error ? e.stack?.slice(0, 1000) : undefined })
      await supabase
        .from('po_files')
        .update({
          status: 'FAILED',
          error_message: msg.slice(0, 500),
          parse_finished_at: new Date().toISOString(),
        })
        .eq('po_file_id', body.po_file_id)
      await emitProgress(supabase, body.po_file_id, 'FAILED', 0, msg.slice(0, 200))
      return new Response(JSON.stringify({ status: 'FAILED', error: msg }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
