'use client'

/**
 * 행 라벨 색상 팝오버 (Mac Finder 태그 UX)
 *
 * 위클리 행의 라벨 버튼 클릭 → 7개 색상 + "라벨 제거" 표시.
 * 선택 시 본인에게만 행 배경색 적용.
 */

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Tag } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { listRowLabels, setRowLabel, type LabelColor } from '@/actions/row-labels'

const COLORS: { value: LabelColor; bg: string; labelKey: string; en: string }[] = [
  { value: 'red', bg: 'bg-red-500', labelKey: 'red', en: 'Red' },
  { value: 'orange', bg: 'bg-orange-500', labelKey: 'orange', en: 'Orange' },
  { value: 'yellow', bg: 'bg-yellow-400', labelKey: 'yellow', en: 'Yellow' },
  { value: 'green', bg: 'bg-green-500', labelKey: 'green', en: 'Green' },
  { value: 'blue', bg: 'bg-blue-500', labelKey: 'blue', en: 'Blue' },
  { value: 'purple', bg: 'bg-purple-500', labelKey: 'purple', en: 'Purple' },
  { value: 'gray', bg: 'bg-gray-400', labelKey: 'gray', en: 'Gray' },
]

export const ROW_LABEL_BG: Record<LabelColor, string> = {
  red: 'bg-red-200',
  orange: 'bg-orange-200',
  yellow: 'bg-yellow-200',
  green: 'bg-green-200',
  blue: 'bg-blue-200',
  purple: 'bg-purple-200',
  gray: 'bg-slate-300',
}

/** sticky 셀에 적용할 inline color (Tailwind 200 톤 매핑) */
export const ROW_LABEL_CSS_BG: Record<LabelColor, string> = {
  red: 'rgb(254 202 202)',     // red-200
  orange: 'rgb(254 215 170)',  // orange-200
  yellow: 'rgb(254 240 138)',  // yellow-200
  green: 'rgb(187 247 208)',   // green-200
  blue: 'rgb(191 219 254)',    // blue-200
  purple: 'rgb(233 213 255)',  // purple-200
  gray: 'rgb(203 213 225)',    // slate-300
}

/** hover 시 한 단계 더 진한 톤 (300 매핑) */
export const ROW_LABEL_CSS_BG_HOVER: Record<LabelColor, string> = {
  red: 'rgb(252 165 165)',     // red-300
  orange: 'rgb(253 186 116)',  // orange-300
  yellow: 'rgb(253 224 71)',   // yellow-300
  green: 'rgb(134 239 172)',   // green-300
  blue: 'rgb(147 197 253)',    // blue-300
  purple: 'rgb(216 180 254)',  // purple-300
  gray: 'rgb(148 163 184)',    // slate-400
}

/** 전체 행 라벨 일괄 조회 — 위클리 페이지에서 한 번만 호출 후 행에 매핑 */
export function useRowLabels(tableName: string, recordIds: string[]) {
  return useQuery({
    queryKey: ['row-labels', tableName, recordIds.sort().join(',')],
    enabled: recordIds.length > 0,
    queryFn: () => listRowLabels({ table_name: tableName, record_ids: recordIds }),
  })
}

export function RowLabelButton({
  tableName,
  recordId,
  current,
  tooltip,
  onChanged,
}: {
  tableName: string
  recordId: string
  current: LabelColor | null
  tooltip?: string
  /** 라벨 변경 직후 상위 컴포넌트가 즉시 UI 반영하도록 호출 (낙관적 업데이트) */
  onChanged?: (color: LabelColor | null) => void
}) {
  const t = useT('row_label')
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')

  const mut = useMutation({
    mutationFn: async (color: LabelColor | null) => {
      const r = await setRowLabel({
        table_name: tableName,
        record_id: recordId,
        color,
        note: color ? note || null : null,
      })
      if (!r.success) throw new Error(r.error.message)
      return { color }
    },
    onSuccess: (res) => {
      // 상위에 낙관적 반영 신호 — getWeeklyOrders 가 임베드해서 다음 invalidate 까지 로컬 오버레이 사용
      onChanged?.(res.color)
      qc.invalidateQueries({ queryKey: ['row-labels', tableName] })
      qc.invalidateQueries({ queryKey: ['weekly'] })
      setOpen(false)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const activeColor = current ? COLORS.find((c) => c.value === current) : null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="h-5 w-5 rounded-full inline-flex items-center justify-center hover:bg-muted"
          aria-label={tooltip ?? t('aria_label', 'Row label')}
          title={tooltip ?? t('aria_label', 'Row label')}
          onClick={(e) => e.stopPropagation()}
        >
          {activeColor ? (
            <span className={`h-3 w-3 rounded-full ${activeColor.bg}`} />
          ) : (
            <Tag className="h-3 w-3 text-muted-foreground" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-56 p-2 z-[180]"
        align="start"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-xs text-muted-foreground px-2 py-1">{recordId}</div>
        <div className="grid grid-cols-7 gap-1.5 px-2 py-1">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              title={t(`color_${c.labelKey}`, c.en)}
              onClick={() => mut.mutate(c.value)}
              disabled={mut.isPending}
              className={`h-6 w-6 rounded-full ${c.bg} hover:ring-2 hover:ring-offset-1 hover:ring-foreground/40 transition ${current === c.value ? 'ring-2 ring-offset-1 ring-foreground' : ''}`}
            />
          ))}
        </div>
        <input
          className="mt-2 h-7 w-full rounded border px-2 text-xs"
          placeholder={t('note_placeholder', 'Memo (optional)')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {current && (
          <button
            type="button"
            onClick={() => mut.mutate(null)}
            disabled={mut.isPending}
            className="mt-2 w-full text-xs text-danger hover:bg-red-50 rounded py-1"
          >
            {t('remove_label', 'Remove label')}
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}
