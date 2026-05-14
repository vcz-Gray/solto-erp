'use client'

/**
 * 알림 센터 — D09 Screen 18
 *
 * 실제 DB 연동 + 페이지네이션 + 타입/읽음 필터.
 * 디자인은 헤더 NotificationsBell 팝오버와 통일된 시각 언어.
 */

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useQueryState, parseAsString, parseAsInteger } from 'nuqs'
import { useT } from '@/i18n/use-t'
import { formatRelativeTime } from '@solto/shared'
import { PageHeader, Button, cn } from '@solto/ui'
import { Check, CheckCheck, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { createClient as createBrowserSupabaseClient } from '@solto/supabase/client'
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type NotificationRow,
} from '@/actions/notifications'

const ICON_BY_CATEGORY: Record<string, string> = {
  receivable_overdue: '🔴',
  pi_overdue: '🟡',
  po_parsed: '🔵',
  bs_approval: '✅',
  mk_comment: '💬',
  nc_detected: '⚠️',
  announcement: '📢',
}
function iconFor(n: NotificationRow): string {
  return ICON_BY_CATEGORY[n.category ?? ''] ?? '🔔'
}

const TYPE_OPTIONS: { value: string; labelKey: string; labelEn: string }[] = [
  { value: 'all', labelKey: 'filter_type_all', labelEn: 'All types' },
  { value: 'SYSTEM', labelKey: 'filter_type_system', labelEn: 'System' },
  { value: 'ANOMALY', labelKey: 'filter_type_anomaly', labelEn: 'Anomaly' },
  { value: 'APPROVAL', labelKey: 'filter_type_approval', labelEn: 'Approval' },
  { value: 'TASK', labelKey: 'filter_type_task', labelEn: 'Task' },
  { value: 'ANNOUNCEMENT', labelKey: 'filter_type_announcement', labelEn: 'Announcement' },
]

const PAGE_SIZE = 30

export default function NotificationsPage() {
  const t = useT('notifications')
  const router = useRouter()
  const qc = useQueryClient()

  const [filter, setFilter] = useQueryState('filter', parseAsString.withDefault('all'))
  const [type, setType] = useQueryState('type', parseAsString.withDefault('all'))
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1))

  const listQ = useQuery({
    queryKey: ['my-notifications-full', { filter, type, page }],
    queryFn: async () => {
      const r = await getMyNotifications({
        page,
        pageSize: PAGE_SIZE,
        unread_only: filter === 'unread',
        type: type === 'all' ? undefined : type,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  // Realtime — 신규 INSERT 시 본인이면 새로고침
  useEffect(() => {
    const sb = createBrowserSupabaseClient()
    let userId: string | null = null
    void sb.auth.getUser().then(({ data }) => {
      userId = data.user?.id ?? null
    })
    const ch = sb
      .channel('notifications-page')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        (payload) => {
          const row = (payload.new as { user_id?: string } | null) ?? (payload.old as { user_id?: string } | null)
          if (row?.user_id && row.user_id === userId) {
            qc.invalidateQueries({ queryKey: ['my-notifications-full'] })
            qc.invalidateQueries({ queryKey: ['my-notifications'] })
          }
        },
      )
      .subscribe()
    return () => {
      void sb.removeChannel(ch)
    }
  }, [qc])

  const readOneMut = useMutation({
    mutationFn: async (id: string) => {
      const r = await markNotificationRead({ id })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications-full'] })
      qc.invalidateQueries({ queryKey: ['my-notifications'] })
    },
  })

  const readAllMut = useMutation({
    mutationFn: async () => {
      const r = await markAllNotificationsRead({})
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-notifications-full'] })
      qc.invalidateQueries({ queryKey: ['my-notifications'] })
    },
  })

  const items = listQ.data?.items ?? []
  const total = listQ.data?.total ?? 0
  const unreadCount = listQ.data?.unread_count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="p-6 space-y-4 max-w-4xl mx-auto w-full">
      <PageHeader
        title={t('center_title', 'Notification Center')}
        subtitle={
          unreadCount > 0
            ? t('subtitle_unread', `${unreadCount} unread`, { n: unreadCount })
            : t('subtitle_all_read', 'All caught up')
        }
        actions={
          unreadCount > 0 ? (
            <Button size="sm" variant="outline" onClick={() => readAllMut.mutate()} disabled={readAllMut.isPending}>
              <CheckCheck className="h-3.5 w-3.5" />
              {t('mark_all_read', 'Mark all read')}
            </Button>
          ) : null
        }
      />

      {/* 필터 바 */}
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <div className="flex gap-1">
          {(['all', 'unread'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f === 'all' ? null : f)
                setPage(null)
              }}
              className={cn(
                'px-3 py-1.5 text-xs rounded-md transition-colors',
                filter === f || (f === 'all' && filter === 'all')
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80',
              )}
            >
              {f === 'all'
                ? t('filter_all', 'All')
                : t('filter_unread_n', `Unread (${unreadCount})`, { n: unreadCount })}
            </button>
          ))}
        </div>
        <div className="h-5 w-px bg-border mx-1" />
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value === 'all' ? null : e.target.value)
            setPage(null)
          }}
          className="erp-select text-xs"
        >
          {TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {t(o.labelKey, o.labelEn)}
            </option>
          ))}
        </select>
        <span className="ml-auto text-xs text-muted-foreground">
          {t('total_count', `Total ${total}`, { n: total })}
        </span>
      </div>

      {/* 알림 리스트 */}
      <div className="card-elevated overflow-hidden">
        {listQ.isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-sm text-muted-foreground">
            {t('empty', 'No notifications')}
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((n) => (
              <li
                key={n.id}
                className={cn(
                  'flex items-start gap-3 px-4 py-3 transition-colors cursor-pointer',
                  n.is_read ? 'opacity-60 hover:bg-muted/40' : 'hover:bg-muted/60',
                )}
                onClick={() => {
                  if (!n.is_read) readOneMut.mutate(n.id)
                  if (n.link) router.push(n.link)
                }}
              >
                <span className="text-lg mt-0.5 shrink-0">{iconFor(n)}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-sm', !n.is_read && 'font-semibold')}>{n.title}</span>
                    {!n.is_read && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                    {n.type && (
                      <span className="badge-status bg-muted text-[10px] uppercase tracking-wide">{n.type}</span>
                    )}
                  </div>
                  {n.body && <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>}
                  <span className="text-[10px] text-muted-foreground">{formatRelativeTime(n.created_at)}</span>
                </div>
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      readOneMut.mutate(n.id)
                    }}
                    className="text-muted-foreground hover:text-foreground shrink-0 p-1.5"
                    title={t('mark_read', 'Mark as read')}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {t('prev', 'Prev')}
          </Button>
          <span className="text-xs text-muted-foreground px-2">
            {t('page_of', `Page ${page} of ${totalPages}`, { page, total: totalPages })}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
          >
            {t('next', 'Next')}
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
