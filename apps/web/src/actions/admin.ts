'use server'

/**
 * 시스템 관리 Server Actions — D09 Screen 16~20
 * 참조: D04 §9 user_profiles/departments/notifications/audit_log
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Database } from '@solto/supabase'

type UserProfileUpdate = Database['public']['Tables']['user_profiles']['Update']
type NotificationUpdate = Database['public']['Tables']['notifications']['Update']

// ============================================================
// 사용자 관리 — D09 Screen 16
// ============================================================

/** 사용자 목록 조회 */
export const getUsers = createAction(
  { requiredRoles: ['admin'] },
  async (input: { is_active?: boolean }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (input.is_active !== undefined) query = query.eq('is_active', input.is_active)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

/** 사용자 승인 (가입 승인 + 역할 배정) */
export const approveUser = createAction(
  { requiredRoles: ['admin'], auditAction: 'user.approve' },
  async (input: { user_id: string; role: string; department_id?: string }, ctx) => {
    const supabase = await createServerSupabaseClient()
    const updateData: UserProfileUpdate = {
      role: input.role,
      department_id: input.department_id,
      is_active: true,
      approved_by: ctx.userId,
      approved_at: new Date().toISOString(),
    }
    const { data, error } = await supabase
      .from('user_profiles')
      .update(updateData)
      .eq('id', input.user_id)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 알림 — D09 Screen 18
// ============================================================

/** 내 알림 목록 */
export const getMyNotifications = createAction(
  { requiredRoles: [] }, // 모든 인증된 사용자
  async (input: { unread_only?: boolean; limit?: number }, ctx) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', ctx.userId)
      .order('created_at', { ascending: false })
      .limit(input.limit ?? 20)

    if (input.unread_only) query = query.eq('is_read', false)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

/** 알림 읽음 처리 */
export const markNotificationRead = createAction(
  { requiredRoles: [] },
  async (input: { notification_id: string }, ctx) => {
    const supabase = await createServerSupabaseClient()
    const notifUpdate: NotificationUpdate = {
      is_read: true,
      read_at: new Date().toISOString(),
    }
    const { error } = await supabase
      .from('notifications')
      .update(notifUpdate)
      .eq('id', input.notification_id)
      .eq('user_id', ctx.userId)
    if (error) throw error
    return { success: true }
  }
)

// ============================================================
// 감사 로그 — admin 전용
// ============================================================

/** 감사 로그 조회 */
export const getAuditLog = createAction(
  { requiredRoles: ['admin'] },
  async (input: { table_name?: string; user_id?: string; limit?: number }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('audit_log')
      .select('*')
      .order('changed_at', { ascending: false })
      .limit(input.limit ?? 100)

    if (input.table_name) query = query.eq('table_name', input.table_name)
    if (input.user_id) query = query.eq('changed_by', input.user_id)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)
