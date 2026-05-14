'use client'

/**
 * 알림 벨 (헤더) — 클릭 시 팝오버로 최근 알림 표시
 *
 * - getMyNotifications 로 최근 20개 + 미읽음 카운트
 * - Realtime 구독: 신규 INSERT 시 카운트/리스트 즉시 갱신
 * - 항목 클릭 → markNotificationRead + 링크 이동
 * - "모두 읽음" / "전체 보기" 액션
 */

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Check, CheckCheck, Loader2 } from 'lucide-react'
import { Popover, PopoverTrigger, PopoverContent } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatRelativeTime } from '@solto/shared'
import { createClient as createBrowserSupabaseClient } from '@solto/supabase/client'
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type NotificationRow,
} from '@/actions/notifications'
import { cn } from '@solto/ui'
import { toast } from 'sonner'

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

export function NotificationsBell() {
  const t = useT('notifications')
  const router = useRouter()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)

  const notifQ = useQuery({
    queryKey: ['my-notifications'],
    queryFn: async () => {
      const r = await getMyNotifications({ limit: 20 })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    refetchInterval: 30_000,
  })

  // Realtime — INSERT 시 invalidate
  useEffect(() => {
    const sb = createBrowserSupabaseClient()
    let userId: string | null = null
    void sb.auth.getUser().then(({ data }) => {
      userId = data.user?.id ?? null
    })
    const ch = sb
      .channel('notifications-bell')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const row = payload.new as {
            user_id?: string
            title?: string
            body?: string
            link?: string
            category?: string
          } | null
          if (!row?.user_id || row.user_id !== userId) return
          qc.invalidateQueries({ queryKey: ['my-notifications'] })
          qc.invalidateQueries({ queryKey: ['my-notifications-full'] })
          // 전역 토스트 — 어느 페이지에 있더라도 즉시 표시
          toast.message(row.title ?? t('new_notification', 'New notification'), {
            description: row.body ?? undefined,
            action: row.link
              ? {
                  label: t('open', 'Open'),
                  onClick: () => router.push(row.link as string),
                }
              : undefined,
            duration: 8000,
          })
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications'] }),
  })

  const readAllMut = useMutation({
    mutationFn: async () => {
      const r = await markAllNotificationsRead({})
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications'] }),
  })

  const items = notifQ.data?.items ?? []
  const unreadCount = notifQ.data?.unread_count ?? 0

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          title={t('title', 'Notifications')}
        >
          <Bell className="h-4 w-4" />
          <span className="hidden sm:inline whitespace-nowrap">{t('title', 'Notifications')}</span>
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">{t('title', 'Notifications')}</span>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => readAllMut.mutate()}
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                disabled={readAllMut.isPending}
              >
                <CheckCheck className="h-3 w-3" />
                {t('mark_all_read', 'Mark all read')}
              </button>
            )}
          </div>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {notifQ.isLoading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              {t('empty', 'No notifications')}
            </div>
          ) : (
            <ul className="divide-y">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={cn(
                    'flex items-start gap-2 px-3 py-2.5 transition-colors cursor-pointer',
                    n.is_read ? 'opacity-60 hover:bg-muted/40' : 'hover:bg-muted/60',
                  )}
                  onClick={() => {
                    if (!n.is_read) readOneMut.mutate(n.id)
                    if (n.link) {
                      setOpen(false)
                      router.push(n.link)
                    }
                  }}
                >
                  <span className="text-base mt-0.5 shrink-0">{iconFor(n)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('text-xs', !n.is_read && 'font-semibold')}>
                        {n.title}
                      </span>
                      {!n.is_read && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                    </div>
                    {n.body && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelativeTime(n.created_at)}
                    </span>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        readOneMut.mutate(n.id)
                      }}
                      className="text-muted-foreground hover:text-foreground shrink-0 p-1"
                      title={t('mark_read', 'Mark as read')}
                    >
                      <Check className="h-3 w-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t px-3 py-2 text-center">
          <Link
            href="/notifications"
            className="text-xs text-primary hover:underline"
            onClick={() => setOpen(false)}
          >
            {t('view_all', 'View all')}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
