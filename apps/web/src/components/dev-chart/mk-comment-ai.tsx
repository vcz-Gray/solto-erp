'use client'

/**
 * MK Comment AI 섹션 — DevDetailPanel 내부 (시스템 A: development_*)
 * 원천: INT-005 #2, MKD-007, MKD-009, D06 §3.5, S06 §6a
 *
 * 흐름: paste(EN) → analyze → auto-match candidates → 선택 → apply
 *   - applyMkComment 가 development_trials INSERT + development_charts UPDATE
 *     + color_standards UPDATE + 다음 차수 자동 슬롯 + 알림 한 번에 처리
 *
 * paste UI는 폴백 — Phase 2에서 Gmail Inbox sub-view 추가 예정.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@solto/ui'
import { Sparkles, ChevronDown, ChevronRight, Check, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import {
  analyzeMkComment,
  applyMkComment,
  matchDevChartCandidates,
  type MkCommentAnalysis,
} from '@/actions/mk-comment'

const CLASSIFICATION_BADGE: Record<string, string> = {
  APPROVED: 'bg-green-100 text-green-700',
  APPROVED_WITH_COMMENTS: 'bg-blue-100 text-blue-700',
  REJECTED: 'bg-red-100 text-red-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  DROP: 'bg-gray-100 text-gray-700',
}

const CLASSIFICATION_LABEL: Record<string, string> = {
  APPROVED: '승인',
  APPROVED_WITH_COMMENTS: '조건부 승인',
  REJECTED: '리젝트',
  PENDING: '보류',
  DROP: 'DROP',
}

interface ChartCandidate {
  dev_id: number
  request_date: string | null
  season: string | null
  brand: string | null
  item_id: string | null
  item_name_raw: string | null
  color_name: string | null
  status: string | null
  latest_trial_no: number | null
  working_factory: string | null
}

interface Props {
  /** 현재 열려있는 dev_id (사이드 패널 컨텍스트). 없으면 매칭 단계부터 시작. */
  currentDevId?: number | null
  onApplied?: () => void
}

export function MkCommentAiSection({ currentDevId, onApplied }: Props) {
  const t = useT('dev_chart')
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [raw, setRaw] = useState('')
  const [analysis, setAnalysis] = useState<MkCommentAnalysis | null>(null)
  const [selectedDevId, setSelectedDevId] = useState<number | null>(currentDevId ?? null)
  const [applied, setApplied] = useState<{ trial_no: number; next: number | null } | null>(null)

  // 1단계 분석
  const analyzeMut = useMutation({
    mutationFn: async () => {
      const r = await analyzeMkComment({ raw_text: raw })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: (d) => {
      setAnalysis(d.analysis)
      setApplied(null)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // 2단계 자동 매칭 — item/color/season 힌트로 development_charts 후보 조회
  const matchQ = useQuery({
    queryKey: [
      'mk-comment-match',
      analysis?.item_hint,
      analysis?.color_hint,
      analysis?.season_hint,
    ],
    enabled: !!analysis && !currentDevId,
    queryFn: async () => {
      const r = await matchDevChartCandidates({
        item_hint: analysis?.item_hint,
        color_hint: analysis?.color_hint,
        season_hint: analysis?.season_hint,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data as unknown as ChartCandidate[]
    },
  })

  // 3단계 자동 반영
  const applyMut = useMutation({
    mutationFn: async () => {
      if (!analysis) throw new Error('NO_ANALYSIS')
      const devId = currentDevId ?? selectedDevId
      if (!devId) throw new Error('NO_DEV_CHART_SELECTED')
      const r = await applyMkComment({
        dev_id: devId,
        analysis,
        raw_text: raw,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: (d) => {
      toast.success(t('toast_applied', '개발차트에 자동 반영됨 — {n}차 등록', { n: d.trial_no }))
      setApplied({ trial_no: d.trial_no, next: d.next_pending_trial_no })
      qc.invalidateQueries({ queryKey: ['dev-charts'] })
      qc.invalidateQueries({ queryKey: ['dev-trials'] })
      qc.invalidateQueries({ queryKey: ['color-standards'] })
      onApplied?.()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const activeDevId = currentDevId ?? selectedDevId

  return (
    <section className="border-b">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full p-4 text-left flex items-center gap-2 hover:bg-accent"
      >
        {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        <Sparkles className="size-4 text-blue-600" />
        <span className="text-xs font-semibold">{t('section_title', 'MK Comment AI 분석 → 개발차트 자동 반영')}</span>
        <span className="text-[10px] text-muted-foreground ml-auto">
          {t('section_hint_phase2', '(Phase 2: Gmail Inbox 자동 인입)')}
        </span>
      </button>

      {open && (
        <div className="p-4 pt-0 space-y-3">
          <p className="text-[10px] text-amber-700 bg-amber-50 dark:bg-amber-950/20 p-2 rounded">
            <AlertTriangle className="size-3 inline mr-1" />
            {t('fallback_desc', '폴백 흐름: 메일 본문/이미지를 붙여넣으면 AI 분석 → 개발차트 자동 매칭 → 트라이얼 자동 등록 + STD 자동 갱신 + 다음 차수 슬롯 생성 (D06 §3.5)')}
          </p>

          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={t('ph_comment_paste', 'MK NY 영문 코멘트 붙여넣기...\n\n예시:\nBase: OK\nTonal Dots: too dark, needs to be lighter\nOptic White: OK\n\nPlease resubmit with corrected tonal dots.')}
            className="erp-input w-full min-h-[140px] font-mono text-xs"
          />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">{raw.length} chars</span>
            <Button
              size="sm"
              onClick={() => analyzeMut.mutate()}
              disabled={!raw.trim() || analyzeMut.isPending}
            >
              <Sparkles className="size-3" />
              {analyzeMut.isPending ? t('btn_analyzing', 'AI 분석 중…') : t('btn_analyze', 'AI 분석')}
            </Button>
          </div>

          {analysis && (
            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`px-2 py-0.5 rounded ${
                    CLASSIFICATION_BADGE[analysis.classification] ?? 'bg-gray-100'
                  }`}
                >
                  {t(`cls_${analysis.classification.toLowerCase()}`, CLASSIFICATION_LABEL[analysis.classification] ?? analysis.classification)}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {t('confidence', '신뢰도')} {(analysis.confidence * 100).toFixed(0)}%
                </span>
                {analysis.trial_round_hint && (
                  <span className="text-[10px] text-muted-foreground">
                    {t('estimated_round', '추정 {n}차', { n: analysis.trial_round_hint })}
                  </span>
                )}
              </div>

              <div className="rounded border bg-blue-50 dark:bg-blue-950/30 p-2 space-y-1">
                <p className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 uppercase">
                  {t('summary_label', '공장 전달용 요약 (한국어)')}
                </p>
                <p className="text-xs whitespace-pre-wrap">{analysis.summary_kr}</p>
                {analysis.action_items_kr?.length > 0 && (
                  <ul className="text-xs list-disc list-inside mt-1.5 space-y-0.5">
                    {analysis.action_items_kr.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                )}
              </div>

              {(analysis.comment_base || analysis.comment_tonal || analysis.comment_optic) && (
                <div className="grid grid-cols-1 gap-1 text-xs">
                  {analysis.comment_base && (
                    <p>
                      <span className="text-muted-foreground">BASE: </span>
                      {analysis.comment_base}
                    </p>
                  )}
                  {analysis.comment_tonal && (
                    <p>
                      <span className="text-muted-foreground">TONAL DOTS: </span>
                      {analysis.comment_tonal}
                    </p>
                  )}
                  {analysis.comment_optic && (
                    <p>
                      <span className="text-muted-foreground">OPTIC WHITE: </span>
                      {analysis.comment_optic}
                    </p>
                  )}
                </div>
              )}

              {/* 자동 매칭 — currentDevId 없을 때만 후보 표시 */}
              {!currentDevId && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase">
                    {t('matched_candidates', '매칭된 개발차트 후보')}
                    {analysis.item_hint && ` (item: ${analysis.item_hint})`}
                    {analysis.color_hint && ` (color: ${analysis.color_hint})`}
                  </p>
                  {matchQ.isLoading && (
                    <p className="text-[10px] text-muted-foreground">{t('searching', '검색 중…')}</p>
                  )}
                  {matchQ.data && matchQ.data.length === 0 && (
                    <p className="text-[10px] text-amber-700">
                      {t('no_match', '매칭 후보 없음. 개발차트 먼저 등록하거나 수동 검색 필요.')}
                    </p>
                  )}
                  {matchQ.data &&
                    matchQ.data.slice(0, 6).map((c) => {
                      const sel = selectedDevId === c.dev_id
                      return (
                        <button
                          key={c.dev_id}
                          onClick={() => setSelectedDevId(c.dev_id)}
                          className={`w-full text-left text-[10px] px-2 py-1.5 rounded border transition ${
                            sel
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                              : 'hover:bg-accent'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium">
                              D-{String(c.dev_id).padStart(4, '0')} · {c.item_name_raw ?? c.item_id}
                            </span>
                            <span className="text-muted-foreground">
                              {c.season} · {c.brand} · {t('trial_n', '{n}차', { n: c.latest_trial_no ?? 0 })}
                            </span>
                          </div>
                          <p className="text-muted-foreground">
                            {c.color_name} · status: {c.status}
                          </p>
                        </button>
                      )
                    })}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                {applied && (
                  <span className="text-xs text-green-700 flex items-center gap-1">
                    <Check className="size-3" />
                    {t('registered_round', '{n}차 등록 완료', { n: applied.trial_no })}
                    {applied.next && ` ${t('next_slot', '(다음 {n}차 슬롯 자동 생성)', { n: applied.next })}`}
                  </span>
                )}
                <Button
                  size="sm"
                  onClick={() => applyMut.mutate()}
                  disabled={!activeDevId || applyMut.isPending || !!applied}
                >
                  {applyMut.isPending
                    ? t('btn_applying', '반영 중…')
                    : currentDevId
                      ? t('btn_apply_current', '이 개발차트에 자동 반영')
                      : t('btn_apply_selected', '선택한 차트에 자동 반영')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
