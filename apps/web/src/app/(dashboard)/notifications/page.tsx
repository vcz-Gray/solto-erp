'use client'

import { useState } from 'react'
import { MOCK_NOTIFICATIONS } from '@/lib/mock-data'
import { formatRelativeTime } from '@solto/shared'

export default function NotificationsPage() {
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const filtered = filter === 'unread'
    ? MOCK_NOTIFICATIONS.filter(n => !n.is_read)
    : MOCK_NOTIFICATIONS

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">알림 센터</h1>
        <div className="flex gap-1">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-sm rounded ${filter === 'all' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          >전체</button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 text-sm rounded ${filter === 'unread' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          >미읽음 ({MOCK_NOTIFICATIONS.filter(n => !n.is_read).length})</button>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map(n => (
          <a
            key={n.id}
            href={n.link}
            className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${
              n.is_read ? 'bg-card opacity-60' : 'bg-card hover:bg-muted'
            }`}
          >
            <span className="text-lg mt-0.5">
              {n.category === 'receivable_overdue' ? '🔴' :
               n.category === 'pi_overdue' ? '🟡' :
               n.category === 'po_parsed' ? '🔵' :
               n.category === 'bs_approval' ? '✅' : '📢'}
            </span>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className={`text-sm ${n.is_read ? '' : 'font-semibold'}`}>{n.title}</span>
                {!n.is_read && <span className="h-2 w-2 rounded-full bg-primary" />}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{n.body}</p>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {formatRelativeTime(n.created_at)}
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}
