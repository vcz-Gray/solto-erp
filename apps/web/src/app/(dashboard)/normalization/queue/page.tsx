'use client'

/**
 * 미매칭 확인 큐 — D09 Screen M2.4
 * 참조: D06 §3.2 Description 정규화 엔진
 *       D09 Screen 02 (PO 파싱 정규화 3단계)
 *       RPT-001 (Description 정규화 분석 보고서)
 *       승인 시 → item_aliases에 자동 등록 → 다음번 자동 매칭
 */

import { useState, useMemo } from 'react'
import { MOCK_UNMATCHED_QUEUE, type MockUnmatchedAlias } from '@/lib/mock-data'
import { formatDate } from '@solto/shared'

type QueueFilter = '전체' | 'PENDING' | 'APPROVED' | 'REJECTED'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'badge-yellow',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
}

const CONFIDENCE_COLOR = (confidence: number) => {
  if (confidence >= 0.85) return 'text-green-600'
  if (confidence >= 0.70) return 'text-yellow-600'
  return 'text-red-600'
}

const CONFIDENCE_LABEL = (confidence: number) => {
  if (confidence >= 0.85) return '자동 매칭'
  if (confidence >= 0.70) return 'AI 추천'
  return '수동 확인'
}

export default function NormalizationQueuePage() {
  const [statusFilter, setStatusFilter] = useState<QueueFilter>('전체')
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const filtered = useMemo(() =>
    MOCK_UNMATCHED_QUEUE.filter(item => {
      if (statusFilter !== '전체' && item.status !== statusFilter) return false
      return true
    }),
  [statusFilter])

  const pendingCount = MOCK_UNMATCHED_QUEUE.filter(q => q.status === 'PENDING').length
  const approvedCount = MOCK_UNMATCHED_QUEUE.filter(q => q.status === 'APPROVED').length
  const rejectedCount = MOCK_UNMATCHED_QUEUE.filter(q => q.status === 'REJECTED').length

  const handleApprove = (item: MockUnmatchedAlias) => {
    alert(`승인: "${item.original_description}" → ${item.ai_suggested_item}\nitem_aliases에 등록됩니다 (목업)`)
  }

  const handleReject = (item: MockUnmatchedAlias) => {
    alert(`거부: "${item.original_description}" (목업)`)
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">확인 큐 (미매칭 Alias)</h1>
          <p className="text-sm text-muted-foreground mt-1">PO 파싱 시 자동 매칭 실패한 Description을 확인/승인합니다</p>
        </div>
      </div>

      {/* 상태 카드 */}
      <div className="grid gap-4 md:grid-cols-3">
        <button
          onClick={() => setStatusFilter(statusFilter === 'PENDING' ? '전체' : 'PENDING')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'PENDING' ? 'ring-2 ring-yellow-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">미확인</p>
          <p className="text-2xl font-bold text-yellow-600">{pendingCount}건</p>
        </button>
        <button
          onClick={() => setStatusFilter(statusFilter === 'APPROVED' ? '전체' : 'APPROVED')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'APPROVED' ? 'ring-2 ring-green-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">승인 완료</p>
          <p className="text-2xl font-bold text-green-600">{approvedCount}건</p>
        </button>
        <button
          onClick={() => setStatusFilter(statusFilter === 'REJECTED' ? '전체' : 'REJECTED')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'REJECTED' ? 'ring-2 ring-red-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">거부</p>
          <p className="text-2xl font-bold text-red-600">{rejectedCount}건</p>
        </button>
      </div>

      {/* 큐 목록 */}
      <div className="space-y-3">
        {filtered.map(item => (
          <div key={item.id} className="card-elevated overflow-hidden">
            {/* 헤더 */}
            <div
              className={`p-4 cursor-pointer hover:bg-muted/20 transition-colors ${
                item.status === 'PENDING' ? 'border-l-4 border-l-yellow-400' :
                item.status === 'APPROVED' ? 'border-l-4 border-l-green-400' :
                'border-l-4 border-l-red-400'
              }`}
              onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm">{item.original_description}</span>
                    <span className={`badge-status ${STATUS_COLORS[item.status]}`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                    <span>SP: {item.source_sp}</span>
                    <span>PO: {item.source_po}</span>
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${CONFIDENCE_COLOR(item.ai_confidence)}`}>
                    {(item.ai_confidence * 100).toFixed(0)}%
                  </span>
                  <p className={`text-xs ${CONFIDENCE_COLOR(item.ai_confidence)}`}>
                    {CONFIDENCE_LABEL(item.ai_confidence)}
                  </p>
                </div>
              </div>
            </div>

            {/* 상세 (확장) */}
            {expandedId === item.id && (
              <div className="border-t bg-muted/10 p-4 space-y-3">
                {/* AI 후보 */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2">AI 추천 후보</h4>
                  {item.ai_candidates.length === 0 ? (
                    <p className="text-xs text-red-500">매칭 후보가 없습니다. 직접 검색 또는 신규 등록이 필요합니다.</p>
                  ) : (
                    <div className="space-y-1">
                      {item.ai_candidates.map((candidate, idx) => (
                        <div key={candidate.item_id} className={`flex items-center justify-between p-2 rounded text-xs ${
                          idx === 0 ? 'bg-primary/5 border border-primary/20' : 'bg-muted/30'
                        }`}>
                          <div className="flex items-center gap-2">
                            {idx === 0 && <span className="px-1 py-0.5 rounded bg-primary/10 text-primary text-[10px]">최우선</span>}
                            <span className="font-mono font-medium">{candidate.item_id}</span>
                            <span>{candidate.item_name}</span>
                          </div>
                          <span className={`font-bold ${CONFIDENCE_COLOR(candidate.confidence)}`}>
                            {(candidate.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 액션 버튼 */}
                {item.status === 'PENDING' && (
                  <div className="flex gap-2 pt-2">
                    {item.ai_candidates.length > 0 && (
                      <button
                        onClick={() => handleApprove(item)}
                        className="h-8 px-4 rounded bg-green-600 text-white text-xs hover:bg-green-700"
                      >
                        승인 (→ Alias 등록)
                      </button>
                    )}
                    <button
                      onClick={() => handleReject(item)}
                      className="h-8 px-4 rounded bg-red-50 text-red-600 text-xs hover:bg-red-100 border border-red-200"
                    >
                      거부
                    </button>
                    <button className="h-8 px-4 rounded border text-xs hover:bg-muted">
                      다른 아이템 검색
                    </button>
                    <button className="h-8 px-4 rounded border text-xs hover:bg-muted">
                      신규 아이템 등록
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg font-medium">항목이 없습니다</p>
            <p className="text-sm mt-1">선택한 상태의 미매칭 항목이 없습니다.</p>
          </div>
        )}
      </div>

      <div className="text-xs text-muted-foreground">
        ※ 승인 시 item_aliases에 자동 등록 → 다음 PO 파싱에서 자동 매칭됩니다. 신뢰도 기준: 85%↑ 자동, 70~84% AI추천, 70%↓ 수동.
      </div>
    </div>
  )
}
