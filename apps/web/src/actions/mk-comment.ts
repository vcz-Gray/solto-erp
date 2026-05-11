'use server'

/**
 * MK Comment AI 자동 정리
 * 원천: INT-005 MK 개발팀 #2 — 영문 → 한국어 핵심 요약 + 분류
 *
 * D09 정합: 신규 사이드바 항목/페이지 없음. TrialSidePanel 내부에 흡수.
 * 흐름: paste(EN) → analyze (LLM) → trial.ai_summary_kr 및 events 자동 반영.
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { chatJson, MODELS } from '@/lib/openrouter'

const WRITE = ['admin', 'mk_order', 'development']

export interface MkCommentAnalysis {
  classification: 'APPROVED' | 'APPROVED_WITH_COMMENTS' | 'REJECTED' | 'PENDING' | 'DROP'
  confidence: number
  trial_round_hint: number | null
  comment_base: string | null
  comment_tonal: string | null
  comment_optic: string | null
  comment_general: string | null
  summary_kr: string
  action_items_kr: string[]
}

const SYSTEM_PROMPT = `당신은 MK 뉴욕 컬러 디렉터의 영문 코멘트를 베트남/한국 공장 담당자에게 전달하기 위해 분석하는 AI입니다.

작업:
1) 승인 분류 (APPROVED/APPROVED_WITH_COMMENTS/REJECTED/PENDING/DROP)
2) BASE/TONAL/OPTIC 분해 (있는 경우)
3) 공장 담당자가 즉시 행동할 수 있는 **한국어 핵심 요약** + 액션 아이템

JSON 스키마:
{
  "classification": "APPROVED|APPROVED_WITH_COMMENTS|REJECTED|PENDING|DROP",
  "confidence": 0.0~1.0,
  "trial_round_hint": number|null,
  "comment_base": string|null,
  "comment_tonal": string|null,
  "comment_optic": string|null,
  "comment_general": string|null,
  "summary_kr": string (2~4문장),
  "action_items_kr": string[]
}

규칙:
- "approved" / "OK to bulk" = APPROVED
- "approved with comments" / "OK but..." = APPROVED_WITH_COMMENTS
- "rejected" / "redo" / "resubmit" / "too dark/light" = REJECTED
- "hold" / "pending" = PENDING
- "drop" / "cancel" = DROP
- 한국어 요약은 정중한 평어체 ("~해주세요" 톤)`

export const analyzeMkComment = createAction(
  { requiredRoles: WRITE },
  async (input: { raw_text: string }) => {
    if (!input.raw_text?.trim()) throw new Error('EMPTY_COMMENT')
    const { data } = await chatJson<MkCommentAnalysis>({
      model: MODELS.PARSE_FAST,
      temperature: 0,
      max_tokens: 1500,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `MK 영문 코멘트:\n\n---\n${input.raw_text}\n---\n\nJSON만 응답.`,
        },
      ],
    })
    return { analysis: data }
  },
)

const STATUS_MAP: Record<MkCommentAnalysis['classification'], string> = {
  APPROVED: 'APPROVED',
  APPROVED_WITH_COMMENTS: 'APPROVED_WITH_COMMENTS',
  REJECTED: 'REJECTED',
  PENDING: 'SUBMITTED',
  DROP: 'ARCHIVED',
}

const STATUS_COLOR_MAP: Record<MkCommentAnalysis['classification'], string> = {
  APPROVED: 'APPROVED',
  APPROVED_WITH_COMMENTS: 'APPROVED',
  REJECTED: 'DROP_HOLD',
  PENDING: 'PENDING_TRIAL',
  DROP: 'DROP_HOLD',
}

export const applyMkComment = createAction(
  { requiredRoles: WRITE },
  async (
    input: { trial_id: number; analysis: MkCommentAnalysis; raw_text: string },
    ctx,
  ) => {
    const supabase = await createServerSupabaseClient()
    const { analysis } = input

    const patch: Record<string, unknown> = {
      status: STATUS_MAP[analysis.classification],
      status_color: STATUS_COLOR_MAP[analysis.classification],
      ai_summary_kr: analysis.summary_kr,
      updated_at: new Date().toISOString(),
    }
    if (analysis.comment_base) patch.comment_base = analysis.comment_base
    if (analysis.comment_tonal) patch.comment_tonal = analysis.comment_tonal
    if (analysis.comment_optic) patch.comment_optic = analysis.comment_optic
    if (analysis.comment_general) patch.comment_general = analysis.comment_general

    const { error: trialErr } = await supabase
      .from('color_trials')
      .update(patch)
      .eq('trial_id', input.trial_id)
    if (trialErr) throw trialErr

    const eventType =
      analysis.classification === 'APPROVED'
        ? 'APVD'
        : analysis.classification === 'DROP'
          ? 'DROP'
          : 'COMMENT'
    const { error: evtErr } = await supabase.from('color_trial_events').insert({
      trial_id: input.trial_id,
      event_date: new Date().toISOString().slice(0, 10),
      event_type: eventType,
      notes_en: input.raw_text.slice(0, 2000),
      notes_ko: [
        analysis.summary_kr,
        analysis.action_items_kr?.length
          ? `\n액션:\n${analysis.action_items_kr.map((a) => `- ${a}`).join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join(''),
      created_by: ctx.userId ?? null,
    })
    if (evtErr) throw evtErr

    return { ok: true }
  },
)
