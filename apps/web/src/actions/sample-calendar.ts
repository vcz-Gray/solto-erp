'use server'

/**
 * 샘플 납기 캘린더 + Google Calendar + D-2/D-3 알람
 * 원천: COD __ai-needs #4 "샘플 납기 → 캘린더 자동 저장 + 2~3일 전 알람"
 * D09 정합: 신규 사이드바/페이지 0건. dev-chart 내 Coach 샘플 패널의 view 모드.
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

const READ = ['admin', 'executive', 'coach_order', 'development', 'vn_pdt_mk']

export interface SampleEvent {
  sample_id: number
  date: string
  date_type: 'ETD' | 'IO'
  d_minus: number | null
  is_overdue: boolean
  sr_number: string | null
  cm_number: string | null
  item_id: string
  item_name: string | null
  color: string | null
  season: string | null
  season_stage: string | null
  allocation_status: 'DONE' | 'PENDING' | null
  sp_name: string | null
}

function calcDMinus(date: string | null): { d: number | null; overdue: boolean } {
  if (!date) return { d: null, overdue: false }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(date + 'T00:00:00')
  const d = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  return { d, overdue: d < 0 }
}

export const getSampleDueEvents = createAction(
  { requiredRoles: READ },
  async (input: {
    from?: string
    to?: string
    season?: string
    only_pending?: boolean
  }): Promise<SampleEvent[]> => {
    const supabase = await createServerSupabaseClient()
    let q = supabase
      .from('sample_orders')
      .select(
        `*,
         items:item_id(common_name),
         color_variants:color_id(color_name_en),
         business_partners:sp_id(kr_display_name, legal_name)`,
      )
      .order('etd', { ascending: true, nullsFirst: false })
      .limit(2000)
    if (input.from) q = q.gte('etd', input.from)
    if (input.to) q = q.lte('etd', input.to)
    if (input.season) q = q.eq('season', input.season)
    if (input.only_pending) q = q.eq('allocation_status', 'PENDING')

    const { data, error } = await q
    if (error) throw error
    const rows = (data ?? []) as unknown as Array<{
      sample_id: number
      etd: string | null
      io_date: string | null
      sr_number: string | null
      cm_number: string | null
      item_id: string
      color_id: string | null
      color_full_name: string | null
      season: string | null
      season_stage: string | null
      allocation_status: 'DONE' | 'PENDING' | null
      items: { common_name: string | null } | null
      color_variants: { color_name_en: string | null } | null
      business_partners: { kr_display_name: string | null; legal_name: string | null } | null
    }>

    const events: SampleEvent[] = []
    for (const r of rows) {
      const date = r.etd ?? r.io_date
      if (!date) continue
      const { d, overdue } = calcDMinus(date)
      events.push({
        sample_id: r.sample_id,
        date,
        date_type: r.etd ? 'ETD' : 'IO',
        d_minus: d,
        is_overdue: overdue,
        sr_number: r.sr_number,
        cm_number: r.cm_number,
        item_id: r.item_id,
        item_name: r.items?.common_name ?? null,
        color: r.color_full_name ?? r.color_variants?.color_name_en ?? r.color_id ?? null,
        season: r.season,
        season_stage: r.season_stage,
        allocation_status: r.allocation_status,
        sp_name:
          r.business_partners?.kr_display_name ?? r.business_partners?.legal_name ?? null,
      })
    }
    return events
  },
)

export const buildGoogleCalendarUrl = createAction(
  { requiredRoles: READ },
  async (input: { sample_id: number }): Promise<{ url: string; ics_filename: string; ics_content: string }> => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('sample_orders')
      .select(
        `*,
         items:item_id(common_name),
         color_variants:color_id(color_name_en),
         business_partners:sp_id(kr_display_name, legal_name)`,
      )
      .eq('sample_id', input.sample_id)
      .maybeSingle()
    if (error) throw error
    if (!data) throw new Error('SAMPLE_NOT_FOUND')

    const row = data as unknown as {
      sample_id: number
      etd: string | null
      io_date: string | null
      sr_number: string | null
      cm_number: string | null
      season: string | null
      season_stage: string | null
      color_full_name: string | null
      items: { common_name: string | null } | null
      color_variants: { color_name_en: string | null } | null
      business_partners: { kr_display_name: string | null; legal_name: string | null } | null
    }

    const date = row.etd ?? row.io_date
    if (!date) throw new Error('NO_DATE')
    const ymd = date.replace(/-/g, '')
    const next = new Date(date + 'T00:00:00')
    next.setDate(next.getDate() + 1)
    const nextYmd = next.toISOString().slice(0, 10).replace(/-/g, '')

    const title = [
      '[Coach Sample ETD]',
      row.cm_number,
      row.items?.common_name ?? '',
      row.color_full_name ?? row.color_variants?.color_name_en ?? '',
    ].filter(Boolean).join(' · ')

    const details = [
      `SR#: ${row.sr_number ?? '-'}`,
      `CM#: ${row.cm_number ?? '-'}`,
      `Season: ${row.season ?? '-'} ${row.season_stage ?? ''}`,
      `SP: ${row.business_partners?.kr_display_name ?? '-'}`,
      `(자동 생성 — 솔토 ERP)`,
    ].join('\n')

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${ymd}/${nextYmd}`,
      details,
    })
    const url = `https://calendar.google.com/calendar/render?${params.toString()}`

    const dtstamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Solto ERP//Coach Sample//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:solto-sample-${row.sample_id}@solto.biz`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${ymd}`,
      `DTEND;VALUE=DATE:${nextYmd}`,
      `SUMMARY:${title.replace(/[,;]/g, ' ')}`,
      `DESCRIPTION:${details.replace(/\n/g, '\\n')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title} D-3`, 'TRIGGER:-P3D', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title} D-2`, 'TRIGGER:-P2D', 'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')

    return { url, ics_filename: `coach-sample-${row.sample_id}.ics`, ics_content: ics }
  },
)

export const getUpcomingDueSamples = createAction(
  { requiredRoles: READ },
  async () => {
    const supabase = await createServerSupabaseClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const from = today.toISOString().slice(0, 10)
    const max = new Date(today)
    max.setDate(max.getDate() + 3)
    const to = max.toISOString().slice(0, 10)

    const { data, error } = await supabase
      .from('sample_orders')
      .select(`sample_id, sr_number, etd, allocation_status, items:item_id(common_name)`)
      .gte('etd', from)
      .lte('etd', to)
      .eq('allocation_status', 'PENDING')
      .order('etd', { ascending: true })
      .limit(50)
    if (error) throw error
    const rows = (data ?? []) as unknown as Array<{
      sample_id: number
      sr_number: string | null
      etd: string | null
      items: { common_name: string | null } | null
    }>
    return rows.map((r) => {
      const { d } = calcDMinus(r.etd)
      return {
        sample_id: r.sample_id,
        sr_number: r.sr_number,
        etd: r.etd,
        d_minus: d,
        item_name: r.items?.common_name ?? null,
      }
    })
  },
)
