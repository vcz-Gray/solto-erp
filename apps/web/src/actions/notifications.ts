'use server'

/**
 * 알림 — D04 §System / D09 §Screen 18
 *
 * notifications 테이블: id/user_id/type/category/title/body/link/metadata/is_read/read_at/created_at
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

export interface NotificationRow {
  id: string
  user_id: string
  type: string
  category: string | null
  title: string
  body: string | null
  link: string | null
  metadata: unknown
  is_read: boolean
  read_at: string | null
  created_at: string
}

/**
 * 본인 알림 조회 — 팝오버용(limit만) / 전체 페이지용(page+pageSize) 둘 다 지원
 */
export const getMyNotifications = createAction(
  { public: true },
  async (
    input: { limit?: number; unread_only?: boolean; page?: number; pageSize?: number; type?: string },
    ctx,
  ) => {
    const userId = ctx.userId
    if (!userId)
      return {
        items: [] as NotificationRow[],
        unread_count: 0,
        total: 0,
        page: 1,
        pageSize: 0,
      }
    const supabase = await createServerSupabaseClient()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? Math.min(input.limit ?? 20, 100)
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q = (supabase as unknown as { from: (n: string) => any })
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(from, to)
    if (input.unread_only) q = q.eq('is_read', false)
    if (input.type) q = q.eq('type', input.type)
    const { data, error, count } = await q
    if (error) throw error
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { count: unreadCount } = await (supabase as unknown as { from: (n: string) => any })
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false)
    return {
      items: (data ?? []) as unknown as NotificationRow[],
      unread_count: unreadCount ?? 0,
      total: count ?? 0,
      page,
      pageSize,
    }
  },
)

/** 단일 알림 읽음 처리 */
export const markNotificationRead = createAction(
  { public: true },
  async (input: { id: string }, ctx) => {
    if (!ctx.userId) throw new Error('UNAUTHENTICATED')
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as unknown as { from: (n: string) => any })
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', input.id)
      .eq('user_id', ctx.userId)
    if (error) throw error
    return { ok: true }
  },
)

/** 본인 알림 전체 읽음 처리 */
export const markAllNotificationsRead = createAction(
  { public: true },
  async (_input: Record<string, never>, ctx) => {
    if (!ctx.userId) throw new Error('UNAUTHENTICATED')
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as unknown as { from: (n: string) => any })
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', ctx.userId)
      .eq('is_read', false)
    if (error) throw error
    return { ok: true }
  },
)
