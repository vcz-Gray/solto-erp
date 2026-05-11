'use client'

/**
 * MK Comment AI 섹션 — TrialSidePanel 내부 collapsible section
 * 원천: INT-005 MK 개발팀 #2
 * D09 정합: 사이드바/페이지 추가 없음. 트라이얼 우측 패널 안에서만 노출.
 */

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@solto/ui'
import { Sparkles, ChevronDown, ChevronRight, Check } from 'lucide-react'
import { toast } from 'sonner'
import {
  analyzeMkComment,
  applyMkComment,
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

interface Props {
  trialId: number
  onApplied?: () => void
}

export function MkCommentAiSection({ trialId, onApplied }: Props) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [raw, setRaw] = useState('')
  const [analysis, setAnalysis] = useState<MkCommentAnalysis | null>(null)
  const [applied, setApplied] = useState(false)

  const analyzeMut = useMutation({
    mutationFn: async () => {
      const r = await analyzeMkComment({ raw_text: raw })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: (d) => {
      setAnalysis(d.analysis)
      setApplied(false)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const applyMut = useMutation({
    mutationFn: async () => {
      if (!analysis) throw new Error('NO_ANALYSIS')
      const r = await applyMkComment({ trial_id: trialId, analysis, raw_text: raw })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success('트라이얼에 반영됨')
      setApplied(true)
      qc.invalidateQueries({ queryKey: ['color-trials'] })
      qc.invalidateQueries({ queryKey: ['trial-events', trialId] })
      onApplied?.()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <section className="border-b">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full p-4 text-left flex items-center gap-2 hover:bg-accent"
      >
        {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        <Sparkles className="size-4 text-blue-600" />
        <span className="text-xs font-semibold">MK Comment AI 분석</span>
      </button>

      {open && (
        <div className="p-4 pt-0 space-y-3">
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="MK 영문 코멘트 붙여넣기..."
            className="erp-input w-full min-h-[100px] font-mono text-xs"
          />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">{raw.length} chars</span>
            <Button
              size="sm"
              onClick={() => analyzeMut.mutate()}
              disabled={!raw.trim() || analyzeMut.isPending}
            >
              <Sparkles className="size-3" />
              {analyzeMut.isPending ? '분석 중…' : 'AI 분석'}
            </Button>
          </div>

          {analysis && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`px-2 py-0.5 rounded ${
                    CLASSIFICATION_BADGE[analysis.classification] ?? 'bg-gray-100'
                  }`}
                >
                  {CLASSIFICATION_LABEL[analysis.classification] ?? analysis.classification}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  신뢰도 {(analysis.confidence * 100).toFixed(0)}%
                </span>
                {analysis.trial_round_hint && (
                  <span className="text-[10px] text-muted-foreground">
                    추정 {analysis.trial_round_hint}차
                  </span>
                )}
              </div>

              <div className="rounded border bg-blue-50 dark:bg-blue-950/30 p-2 space-y-1">
                <p className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 uppercase">
                  공장 전달용 요약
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

              {analysis.comment_base && (
                <p className="text-xs"><span className="text-muted-foreground">BASE: </span>{analysis.comment_base}</p>
              )}
              {analysis.comment_tonal && (
                <p className="text-xs"><span className="text-muted-foreground">TONAL: </span>{analysis.comment_tonal}</p>
              )}
              {analysis.comment_optic && (
                <p className="text-xs"><span className="text-muted-foreground">OPTIC: </span>{analysis.comment_optic}</p>
              )}

              <div className="flex items-center justify-end gap-2">
                {applied && (
                  <span className="text-xs text-green-700 flex items-center gap-1">
                    <Check className="size-3" /> 반영 완료
                  </span>
                )}
                <Button
                  size="sm"
                  onClick={() => applyMut.mutate()}
                  disabled={applyMut.isPending || applied}
                >
                  {applyMut.isPending ? '반영 중…' : '트라이얼에 자동 반영'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
