/**
 * OpenRouter 클라이언트 — 모든 AI 호출 단일 게이트웨이
 *
 * 정책 (2026-01 OpenRouter 카탈로그 기준):
 *   - PO 텍스트 파싱: openai/gpt-5.4 (정확도/비용 균형) → 신뢰도 < 0.7 시 anthropic/claude-sonnet-latest fallback
 *   - 이미지 OCR (PO 스캔/사진): openai/gpt-5.4 (multimodal) → 부족 시 google/gemini-flash-latest
 *   - 한국어 요약(MK Comment AI 등): anthropic/claude-sonnet-latest
 *   - 임베딩: openai/text-embedding-3-small (1536 dims, 정규화 매칭용)
 *   - 모델 상수 상세: 아래 MODELS 표 참조.
 *
 * 환경변수:
 *   OPENROUTER_API_KEY — 필수
 *   OPENROUTER_SITE_URL — 선택 (HTTP-Referer 헤더)
 *   OPENROUTER_APP_NAME — 선택 (X-Title 헤더)
 *
 * 안전:
 *   - 서버 전용 (action / Edge Function에서만 호출)
 *   - 클라이언트 번들에 포함되지 않도록 'server-only' 보호
 */

import 'server-only'

const BASE_URL = 'https://openrouter.ai/api/v1'

function headers() {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) throw new Error('OPENROUTER_API_KEY missing')
  return {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...(process.env.OPENROUTER_SITE_URL ? { 'HTTP-Referer': process.env.OPENROUTER_SITE_URL } : {}),
    ...(process.env.OPENROUTER_APP_NAME ? { 'X-Title': process.env.OPENROUTER_APP_NAME } : {}),
  }
}

// ─────────────────────────────────────────────────
// Chat completion (텍스트 + 비전)
// ─────────────────────────────────────────────────

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string | ChatContent[]
}

export type ChatContent =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string; detail?: 'low' | 'high' | 'auto' } }
  | { type: 'file'; file: { filename: string; file_data: string } }

export interface ChatOptions {
  model: string
  messages: ChatMessage[]
  temperature?: number
  max_tokens?: number
  /** JSON 모드 강제 (model이 지원할 때) */
  response_format?: { type: 'json_object' } | { type: 'json_schema'; json_schema: object }
  /** 프롬프트 캐싱 (Anthropic 모델만) */
  cache_control?: boolean
}

export interface ChatResult {
  content: string
  model: string
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
  finish_reason: string
}

export async function chat(opts: ChatOptions): Promise<ChatResult> {
  const body = {
    model: opts.model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0,
    max_tokens: opts.max_tokens ?? 4096,
    ...(opts.response_format ? { response_format: opts.response_format } : {}),
  }

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`OpenRouter chat failed (${res.status}): ${text.slice(0, 500)}`)
  }

  const data = (await res.json()) as {
    id: string
    model: string
    choices: { message: { content: string }; finish_reason: string }[]
    usage: ChatResult['usage']
  }

  return {
    content: data.choices[0]?.message.content ?? '',
    model: data.model,
    usage: data.usage,
    finish_reason: data.choices[0]?.finish_reason ?? 'unknown',
  }
}

/** JSON 응답 파싱 + 재시도 (모델이 invalid JSON 반환할 경우) */
export async function chatJson<T>(opts: ChatOptions): Promise<{ data: T; result: ChatResult }> {
  const result = await chat({ ...opts, response_format: { type: 'json_object' } })
  try {
    return { data: JSON.parse(result.content) as T, result }
  } catch (err) {
    // 한 번 더 시도: 모델에게 JSON만 응답하도록 강조
    const retry = await chat({
      ...opts,
      messages: [
        ...opts.messages,
        { role: 'assistant', content: result.content },
        { role: 'user', content: 'Respond with valid JSON only. No markdown, no commentary.' },
      ],
      response_format: { type: 'json_object' },
    })
    return { data: JSON.parse(retry.content) as T, result: retry }
  }
}

// ─────────────────────────────────────────────────
// Embeddings
// ─────────────────────────────────────────────────

export interface EmbeddingOptions {
  model?: string
  input: string | string[]
}

export interface EmbeddingResult {
  vectors: number[][]
  model: string
  usage: { prompt_tokens: number; total_tokens: number }
}

export async function embed(opts: EmbeddingOptions): Promise<EmbeddingResult> {
  const model = opts.model ?? 'openai/text-embedding-3-small'
  const res = await fetch(`${BASE_URL}/embeddings`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model,
      input: opts.input,
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`OpenRouter embed failed (${res.status}): ${text.slice(0, 500)}`)
  }
  const data = (await res.json()) as {
    model: string
    data: { embedding: number[]; index: number }[]
    usage: EmbeddingResult['usage']
  }
  return {
    vectors: data.data.sort((a, b) => a.index - b.index).map((d) => d.embedding),
    model: data.model,
    usage: data.usage,
  }
}

// ─────────────────────────────────────────────────
// 모델 상수 (변경 단일 지점)
// ─────────────────────────────────────────────────

/**
 * 2026-01 OpenRouter 카탈로그 실측 기반 (GET /api/v1/models)
 * 가격 단위: $/1M tokens (input / output)
 *
 * | 용도 | 모델 | 단가 | 근거 |
 * |---|---|---|---|
 * | PARSE_FAST     | openai/gpt-5.4                  | $2.5 / $15  | JSON mode 안정, 1M ctx, vision, 가성비 SOTA |
 * | PARSE_ACCURATE | anthropic/claude-sonnet-latest  | $3   / $15  | 복잡한 SP 양식·중국어 PO, 한국어 추론 SOTA |
 * | VISION         | openai/gpt-5.4                  | $2.5 / $15  | 이미지 PO 구조화 추출 우수 |
 * | VISION_FALLBACK| google/gemini-flash-latest      | $0.5 / $3   | 5× 저렴, 1M ctx, vision |
 * | KO_SUMMARY     | anthropic/claude-sonnet-latest  | $3   / $15  | MK Comment / Coach trial 한국어 — 품질 결정적 |
 * | BULK_CHEAP     | google/gemini-3.1-flash-lite    | $0.25 / $1.5| 마스터데이터 bulk 파싱 (10× 저렴) |
 * | EMBED          | openai/text-embedding-3-small   | (변경 없음) | 1536 dims, 정규화 매칭 |
 *
 * 운영 전략: PARSE_FAST 1차 → 신뢰도 < 0.7 시 PARSE_ACCURATE escalate.
 * 런타임 override: PO_PARSE_MODEL / MASTER_DATA_MODEL / OPENROUTER_PARSE_MODEL 환경변수.
 */
export const MODELS = {
  /** PO 파싱 1차 — 정확도/비용 균형 (vision + JSON mode + 1M ctx) */
  PARSE_FAST: 'openai/gpt-5.4',
  /** PO 파싱 fallback — 신뢰도 부족 시 / 복잡한 SP 양식 / 중국어 PO */
  PARSE_ACCURATE: 'anthropic/claude-sonnet-4.6',
  /** 이미지 OCR (멀티모달) — PO 사진/스캔 PDF */
  VISION: 'openai/gpt-5.4',
  /** 이미지 OCR fallback — 저비용 대안 (1M ctx 유지) */
  VISION_FALLBACK: 'google/gemini-2.5-flash',
  /** 한국어 요약 — MK Comment AI / Coach trial 코멘트 한국어 변환 */
  KO_SUMMARY: 'anthropic/claude-sonnet-4.6',
  /** 마스터데이터 bulk 파싱 — 비용 우선 (대량 아이템/SP 자동 분류) */
  BULK_CHEAP: 'google/gemini-3.1-flash-lite',
  /** 임베딩 (정규화 매칭) — 1536 dims */
  EMBED: 'openai/text-embedding-3-small',
} as const
