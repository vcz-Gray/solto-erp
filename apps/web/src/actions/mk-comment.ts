'use server'

/**
 * MK Comment AI 자동 정리 — D06 §3.5 정합 (2026-05-12 재구현)
 *
 * 원천: INT-005 MK개발팀 #2 / MKD-007 / MKD-009 / D06 §3.5 / S06 §6a
 *
 * ★★★ 정답 시스템: 시스템 A (development_charts + development_trials + color_standards)
 * ★★★ color_trials는 Coach 전용 (시스템 B). MK 코멘트는 절대 거기에 쓰지 않는다.
 *
 * 진짜 흐름:
 *   [1] Gmail inbox 모니터링 (Phase 2 — 아직 미구현)
 *   [2] /development/dev-chart Inbox sub-view (F6에서 구현)
 *   [3] AI 파싱 + 매칭 (현재 단계: paste box → analyzeMkComment)
 *   [4] applyMkComment: development_trials INSERT + development_charts UPDATE
 *       + color_standards UPDATE + 다음 차수 자동 슬롯 + 알림
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { chatJson, MODELS } from '@/lib/openrouter'

const READ = ['admin', 'executive', 'mk_order', 'development', 'vn_pdt_mk']
const WRITE = ['admin', 'mk_order', 'development']

export interface MkCommentAnalysis {
  classification: 'APPROVED' | 'APPROVED_WITH_COMMENTS' | 'REJECTED' | 'PENDING' | 'DROP'
  confidence: number
  item_hint: string | null
  color_hint: string | null
  season_hint: string | null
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
2) BASE / TONAL DOTS / OPTIC WHITE DOTS 3요소 분해 (MKD-009 형식)
3) 아이템/컬러/시즌 추출 (있는 경우)
4) 공장 담당자가 즉시 행동할 수 있는 **한국어 핵심 요약** + 액션 아이템

JSON 스키마:
{
  "classification": "APPROVED|APPROVED_WITH_COMMENTS|REJECTED|PENDING|DROP",
  "confidence": 0.0~1.0,
  "item_hint": string|null,         // "MK SIG SM" 등
  "color_hint": string|null,        // "BROWN" 등
  "season_hint": string|null,       // "FA'26", "SP27" 등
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
- "hold" / "pending" / "TBD" = PENDING
- "drop" / "cancel" / "not pursuing" = DROP
- 한국어 요약은 정중한 평어체 ("~해주세요" 톤)`

// ============================================================
// 1단계: 영문 코멘트 분석 (테이블 미수정)
// ============================================================

export const analyzeMkComment = createAction(
  { requiredRoles: WRITE },
  async (input: { raw_text: string }) => {
    if (!input.raw_text?.trim()) throw new Error('EMPTY_COMMENT')
    const { data } = await chatJson<MkCommentAnalysis>({
      model: MODELS.KO_SUMMARY,  // 한국어 요약 품질 우선 (claude-sonnet-latest)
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

// ============================================================
// 2단계: development_charts 자동 매칭 (item/color/season 힌트 기반)
// ============================================================

export const matchDevChartCandidates = createAction(
  { requiredRoles: READ },
  async (input: { item_hint?: string | null; color_hint?: string | null; season_hint?: string | null }) => {
    const supabase = await createServerSupabaseClient()
    let q = supabase
      .from('development_charts')
      .select(
        'dev_id, request_date, season, brand, item_id, item_name_raw, color_name, status, latest_trial_no, working_factory',
      )
      .is('deleted_at', null)
      .order('request_date', { ascending: false, nullsFirst: false })
      .limit(20)
    if (input.season_hint) q = q.ilike('season', `%${input.season_hint.replace(/['\s]/g, '')}%`)
    if (input.item_hint) q = q.or(`item_name_raw.ilike.%${input.item_hint}%,item_id.ilike.%${input.item_hint}%`)
    if (input.color_hint) q = q.ilike('color_name', `%${input.color_hint}%`)
    const { data, error } = await q
    if (error) throw error
    return data ?? []
  },
)

// ============================================================
// 3단계: 자동 반영 (development_trials INSERT + development_charts UPDATE
//                    + color_standards UPDATE + 다음 차수 자동 슬롯)
// ============================================================

// classification → development_charts.status
const DEV_CHART_STATUS_MAP: Record<MkCommentAnalysis['classification'], string> = {
  APPROVED: 'APPROVED',
  APPROVED_WITH_COMMENTS: 'APPROVED',
  REJECTED: 'PENDING_TRIAL', // 다음 차수 대기
  PENDING: 'PENDING_TRIAL',
  DROP: 'DROP',
}

// classification → development_trials.result
const TRIAL_RESULT_MAP: Record<MkCommentAnalysis['classification'], string> = {
  APPROVED: 'APPROVED',
  APPROVED_WITH_COMMENTS: 'APPROVED_WITH_COMMENTS',
  REJECTED: 'REJECTED',
  PENDING: 'PENDING',
  DROP: 'DROP',
}

// classification → color_standards.status
const STD_STATUS_MAP: Record<MkCommentAnalysis['classification'], string | null> = {
  APPROVED: 'APPROVED',
  APPROVED_WITH_COMMENTS: 'APPROVED',
  REJECTED: null, // 변경 없음
  PENDING: null,
  DROP: null,
}

export const applyMkComment = createAction(
  { requiredRoles: WRITE },
  async (
    input: {
      dev_id: number
      analysis: MkCommentAnalysis
      raw_text: string
      submit_date?: string | null
      manual_override?: {
        result?: string
        comment_ko?: string
        comment_en?: string
      } | null
    },
    _ctx,
  ) => {
    const supabase = await createServerSupabaseClient()
    const { analysis } = input

    // ─── 1) development_charts 헤더 조회 (현재 trial_no 파악) ───
    const { data: chart, error: chartErr } = await supabase
      .from('development_charts')
      .select('dev_id, item_id, color_name, latest_trial_no, trial_count')
      .eq('dev_id', input.dev_id)
      .maybeSingle()
    if (chartErr) throw chartErr
    if (!chart) throw new Error('DEV_CHART_NOT_FOUND')

    const nextTrialNo = (chart.latest_trial_no ?? 0) + 1
    const submitDate = input.submit_date ?? new Date().toISOString().slice(0, 10)

    // BASE/TONAL/OPTIC 합본 → comment_en (D06 §3.5 패턴)
    const autoComposedEn =
      [
        analysis.comment_base ? `Base: ${analysis.comment_base}` : null,
        analysis.comment_tonal ? `Tonal Dots: ${analysis.comment_tonal}` : null,
        analysis.comment_optic ? `Optic White Dots: ${analysis.comment_optic}` : null,
        analysis.comment_general,
      ]
        .filter(Boolean)
        .join('\n') || input.raw_text
    const composedEn = input.manual_override?.comment_en ?? autoComposedEn

    const composedKo =
      input.manual_override?.comment_ko ??
      [
        analysis.summary_kr,
        analysis.action_items_kr?.length
          ? `\n액션:\n${analysis.action_items_kr.map((a) => `- ${a}`).join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('')

    const trialResult = input.manual_override?.result ?? TRIAL_RESULT_MAP[analysis.classification]

    // ─── 2) development_trials INSERT (이번 차수) ───
    const { error: trialErr } = await supabase.from('development_trials').insert({
      dev_id: input.dev_id,
      trial_no: nextTrialNo,
      submit_date: submitDate,
      comment_en: composedEn,
      comment_ko: composedKo,
      result: trialResult,
      rejection_reason:
        analysis.classification === 'REJECTED'
          ? analysis.action_items_kr?.[0] ?? analysis.summary_kr
          : null,
    })
    if (trialErr) throw trialErr

    // ─── 3) development_charts UPDATE ───
    const newChartStatus = DEV_CHART_STATUS_MAP[analysis.classification]
    const { error: chartUpdErr } = await supabase
      .from('development_charts')
      .update({
        latest_trial_no: nextTrialNo,
        latest_etd: submitDate,
        trial_count: (chart.trial_count ?? 0) + 1,
        status: newChartStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('dev_id', input.dev_id)
    if (chartUpdErr) throw chartUpdErr

    // ─── 4) color_standards UPDATE (APPROVED 시 — D04c §1.1) ───
    const stdStatus = STD_STATUS_MAP[analysis.classification]
    if (stdStatus && chart.item_id) {
      const { error: stdErr } = await supabase
        .from('color_standards')
        .update({
          mk_ny_comment: composedEn.slice(0, 2000),
          mk_ny_comment_ko: composedKo.slice(0, 2000),
          status: stdStatus,
          approval_date: stdStatus === 'APPROVED' ? submitDate : undefined,
          updated_at: new Date().toISOString(),
        })
        .eq('item_id', chart.item_id)
        .ilike('raw_color_name', `%${chart.color_name ?? ''}%`)
      if (stdErr) console.error('color_standards update non-blocking error:', stdErr)
    }

    // ─── 5) REJECTED 시 다음 차수 자동 슬롯 (MKD-009 §ERP #3) ───
    if (analysis.classification === 'REJECTED') {
      const { error: nextErr } = await supabase.from('development_trials').insert({
        dev_id: input.dev_id,
        trial_no: nextTrialNo + 1,
        result: 'PENDING',
      })
      if (nextErr) console.error('next trial slot non-blocking error:', nextErr)
    }

    // ─── 6) 알림 발송 (R03/R10) — D06 §3.5 ───
    // 개발팀(role='development') 유저 모두에게 발송
    try {
      const { data: devUsers } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('role', 'development')
        .eq('is_active', true)
      if (devUsers && devUsers.length > 0) {
        const rows = devUsers.map((u) => ({
          user_id: u.id,
          category: 'mk_comment',
          title: `MK 코멘트 도착 — ${chart.color_name ?? ''}`,
          body: composedKo.slice(0, 500),
          link: `/development/dev-chart?dev_id=${input.dev_id}`,
          is_read: false,
        }))
        await (
          supabase as unknown as { from: (n: string) => ReturnType<typeof supabase.from> }
        )
          .from('notifications')
          .insert(rows as never)
      }
    } catch (e) {
      console.warn('notification skipped:', e)
    }

    return {
      ok: true,
      dev_id: input.dev_id,
      trial_no: nextTrialNo,
      next_pending_trial_no:
        analysis.classification === 'REJECTED' ? nextTrialNo + 1 : null,
      chart_status: newChartStatus,
      std_status_updated: stdStatus !== null,
    }
  },
)
