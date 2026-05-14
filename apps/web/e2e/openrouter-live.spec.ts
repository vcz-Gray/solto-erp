/**
 * OpenRouter 실키 라이브 호출 검증 (2026-01 카탈로그 매핑)
 * - server-only 가드 우회를 위해 fetch 직접 호출
 */
import { test, expect } from '@playwright/test'

const KEY = process.env.OPENROUTER_API_KEY ?? ''

const MODELS = {
  PARSE_FAST: 'openai/gpt-5.4',
  PARSE_ACCURATE: 'anthropic/claude-sonnet-4.6',
  VISION_FALLBACK: 'google/gemini-2.5-flash',
  KO_SUMMARY: 'anthropic/claude-sonnet-4.6',
} as const

async function callOpenRouter(model: string, prompt: string, json = false) {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 300,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
      messages: [{ role: 'user', content: prompt }],
    }),
  })
  if (!r.ok) {
    const text = await r.text()
    throw new Error(`HTTP ${r.status}: ${text.slice(0, 500)}`)
  }
  return (await r.json()) as {
    model: string
    choices: { message: { content: string } }[]
    usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
  }
}

test.describe('OpenRouter 라이브 호출 검증', () => {
  test.skip(!KEY || KEY.includes('PLACEHOLDER'), 'OPENROUTER_API_KEY 미설정')

  test('PARSE_FAST gpt-5.4 — JSON mode', async () => {
    try {
      const r = await callOpenRouter(
        MODELS.PARSE_FAST,
        'Return JSON: {"ping":"pong","model":"<your model name>"}',
        true,
      )
      console.log('  → model:', r.model, '| tokens:', r.usage.total_tokens)
      console.log('  → content:', r.choices[0]?.message.content?.slice(0, 200))
      expect(r.choices[0]?.message.content).toContain('pong')
    } catch (e) {
      console.error('  ❌', (e as Error).message)
      throw e
    }
  })

  test('PARSE_ACCURATE claude-sonnet-4.6 — 한국어 응답', async () => {
    try {
      const r = await callOpenRouter(
        MODELS.PARSE_ACCURATE,
        '한국어로 "안녕하세요 솔토 ERP"라고만 답하세요.',
      )
      console.log('  → model:', r.model, '| tokens:', r.usage.total_tokens)
      console.log('  → content:', r.choices[0]?.message.content?.slice(0, 200))
      expect(r.choices[0]?.message.content).toContain('안녕')
    } catch (e) {
      console.error('  ❌', (e as Error).message)
      throw e
    }
  })

  test('VISION_FALLBACK gemini-2.5-flash', async () => {
    try {
      const r = await callOpenRouter(MODELS.VISION_FALLBACK, 'Say "ok" only.')
      console.log('  → model:', r.model, '| tokens:', r.usage.total_tokens)
      console.log('  → content:', r.choices[0]?.message.content?.slice(0, 100))
      expect(r.choices[0]?.message.content?.toLowerCase()).toContain('ok')
    } catch (e) {
      console.error('  ❌', (e as Error).message)
      throw e
    }
  })

  test('KO_SUMMARY = sonnet-4.6 — MK 코멘트 분석 시뮬', async () => {
    try {
      const r = await callOpenRouter(
        MODELS.KO_SUMMARY,
        '다음 영문 코멘트를 분석해 JSON으로 답해. {"classification":"APPROVED_WITH_COMMENTS|REJECTED|APPROVED","summary_kr":"한국어 한 문장"}\n\nBase: OK. Tonal Dots: too dark, needs lighter. Optic White: OK. Please resubmit tonal.',
        true,
      )
      console.log('  → model:', r.model, '| tokens:', r.usage.total_tokens)
      const raw = r.choices[0]?.message.content?.trim() ?? ''
      console.log('  → content:', raw.slice(0, 400))
      const json = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ''))
      expect(json.classification).toBeTruthy()
      expect(json.summary_kr).toBeTruthy()
    } catch (e) {
      console.error('  ❌', (e as Error).message)
      throw e
    }
  })
})
