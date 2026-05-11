'use client'

/**
 * Coach 샘플 캘린더 뷰 — coach-samples-panel 내부 view 모드
 * 원천: COD __ai-needs #4 (캘린더 자동 저장 + D-2/D-3 알람)
 * D09 정합: 사이드바/페이지 0건.
 */

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@solto/ui'
import { ExternalLink, Download, ChevronLeft, ChevronRight, Bell } from 'lucide-react'
import {
  getSampleDueEvents,
  buildGoogleCalendarUrl,
  getUpcomingDueSamples,
  type SampleEvent,
} from '@/actions/sample-calendar'
import { toast } from 'sonner'

const STAGE_BADGE: Record<string, string> = {
  PROTO: 'badge-blue',
  LO: 'badge-purple',
  DP2: 'badge-yellow',
  MW: 'badge-green',
}

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function startOfWeek(d: Date) {
  const x = new Date(d)
  x.setDate(d.getDate() - d.getDay())
  return x
}

function monthStart(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function monthEnd(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0)
}

export function SampleCalendarView() {
  const [cursor, setCursor] = useState(() => new Date())
  const [onlyPending, setOnlyPending] = useState(true)

  const from = ymd(startOfWeek(monthStart(cursor)))
  const toEnd = new Date(monthEnd(cursor))
  toEnd.setDate(toEnd.getDate() + 7)
  const to = ymd(toEnd)

  const eventsQ = useQuery({
    queryKey: ['sample-events', from, to, onlyPending],
    queryFn: async () => {
      const r = await getSampleDueEvents({ from, to, only_pending: onlyPending })
      if (!r.success) throw new Error(r.error.message)
      return r.data as unknown as SampleEvent[]
    },
  })

  const upcomingQ = useQuery({
    queryKey: ['upcoming-due-samples'],
    queryFn: async () => {
      const r = await getUpcomingDueSamples({})
      if (!r.success) throw new Error(r.error.message)
      return r.data as unknown as Array<{ sample_id: number; sr_number: string | null; etd: string | null; d_minus: number | null; item_name: string | null }>
    },
  })

  const eventsByDay = useMemo(() => {
    const m = new Map<string, SampleEvent[]>()
    for (const e of eventsQ.data ?? []) {
      const list = m.get(e.date) ?? []
      list.push(e)
      m.set(e.date, list)
    }
    return m
  }, [eventsQ.data])

  const grid = useMemo(() => {
    const start = startOfWeek(monthStart(cursor))
    const cells: Date[] = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      cells.push(d)
    }
    return cells
  }, [cursor])

  const handleGoogle = async (sample_id: number) => {
    const res = await buildGoogleCalendarUrl({ sample_id })
    if (!res.success) {
      toast.error(res.error.message)
      return
    }
    window.open(res.data.url, '_blank', 'noopener')
  }

  const handleIcs = async (sample_id: number) => {
    const res = await buildGoogleCalendarUrl({ sample_id })
    if (!res.success) {
      toast.error(res.error.message)
      return
    }
    const blob = new Blob([res.data.ics_content], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = res.data.ics_filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const currentMonth = cursor.getMonth()

  return (
    <div className="space-y-3">
      {upcomingQ.data && upcomingQ.data.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Bell className="size-4 text-amber-600" />
            <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
              D-3 이내 임박 샘플 {upcomingQ.data.length}건
            </p>
          </div>
          <div className="space-y-1">
            {upcomingQ.data.slice(0, 6).map((u) => (
              <div key={u.sample_id} className="flex items-center justify-between text-xs">
                <span>
                  <span className="font-mono mr-2">{u.sr_number ?? '-'}</span>
                  <span className="text-muted-foreground">{u.item_name} · ETD {u.etd}</span>
                </span>
                <span className={`badge-status ${(u.d_minus ?? 0) <= 1 ? 'badge-red' : 'badge-yellow'} text-[10px]`}>
                  D-{u.d_minus}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <ChevronLeft className="size-4" />
          </Button>
          <p className="text-sm font-semibold">
            {cursor.getFullYear()}년 {cursor.getMonth() + 1}월
          </p>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <ChevronRight className="size-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>오늘</Button>
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
          PENDING만
        </label>
      </div>

      <div className="rounded border overflow-hidden">
        <div className="grid grid-cols-7 bg-muted text-xs font-medium">
          {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
            <div key={d} className="p-1.5 text-center border-r last:border-r-0">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((d, i) => {
            const key = ymd(d)
            const isOther = d.getMonth() !== currentMonth
            const isToday = ymd(new Date()) === key
            const evts = eventsByDay.get(key) ?? []
            return (
              <div
                key={i}
                className={`border-r border-b last:border-r-0 min-h-[100px] p-1.5 text-xs ${
                  isOther ? 'bg-muted/30 text-muted-foreground' : ''
                } ${isToday ? 'bg-blue-50 dark:bg-blue-950/20' : ''}`}
              >
                <p className="font-mono font-medium mb-1">{d.getDate()}</p>
                <div className="space-y-0.5">
                  {evts.slice(0, 3).map((e) => (
                    <div key={e.sample_id} className="flex items-center gap-1 text-[10px]" title={`${e.cm_number} · ${e.item_name} · ${e.color}`}>
                      {e.season_stage && (
                        <span className={`badge-status ${STAGE_BADGE[e.season_stage] ?? 'badge-gray'} text-[9px] px-1 py-0`}>
                          {e.season_stage}
                        </span>
                      )}
                      <span className="truncate flex-1">{e.cm_number ?? e.item_id}</span>
                      <button onClick={() => handleGoogle(e.sample_id)} title="Google Calendar" className="p-0.5 rounded hover:bg-accent">
                        <ExternalLink className="size-3" />
                      </button>
                      <button onClick={() => handleIcs(e.sample_id)} title=".ics (D-2/D-3 알람)" className="p-0.5 rounded hover:bg-accent">
                        <Download className="size-3" />
                      </button>
                    </div>
                  ))}
                  {evts.length > 3 && (
                    <p className="text-[9px] text-muted-foreground">+{evts.length - 3} more</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground">
        .ics 다운로드는 D-2/D-3 자동 알람 포함 (Outlook/Apple Calendar 호환).
      </p>
    </div>
  )
}
