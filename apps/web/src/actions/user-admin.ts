'use server'

/**
 * Admin User Management Server Actions
 * 참조: D09 §16 (사용자 관리), D04 user_profiles, system_settings
 *
 * 주요 액션:
 *  - approveUser(userId, role, departmentId?)
 *  - rejectUser(userId, reason)
 *  - deactivateUser(userId, reason)  ← 데이터는 보존, is_active=false
 *  - reactivateUser(userId)
 *  - setUserMfaRequired(userId, required)
 *  - resetUserMfa(userId)            ← 분실/리셋 시 등록 초기화
 *  - updateSystemMfaPolicy(allEnabled, requiredRoles)
 *
 * 모든 액션은 admin 역할만 호출 가능 (가드).
 */

import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { ActionResult } from '@solto/shared'
import type { Json } from '@solto/supabase/types'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'

async function requireAdmin() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, code: 'UNAUTHENTICATED', message: 'No active session' }

  const admin = createServiceRoleClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single()

  if (!profile?.is_active || profile.role !== 'admin') {
    return { ok: false as const, code: 'FORBIDDEN', message: 'Admin role required' }
  }

  return { ok: true as const, actorId: user.id, admin }
}

async function logEvent(
  admin: ReturnType<typeof createServiceRoleClient>,
  userId: string,
  performedBy: string,
  eventType: string,
  metadata?: Record<string, unknown>,
) {
  const reqHeaders = await headers()
  await admin.from('user_audit_events').insert({
    user_id: userId,
    event_type: eventType,
    performed_by: performedBy,
    metadata: (metadata as never) ?? null,
    ip_address: reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    user_agent: reqHeaders.get('user-agent') ?? null,
  })
}

// ============================================================
// 가입 승인/거절
// ============================================================

interface ApproveInput {
  userId: string
  role: string
  departmentId?: string | null
  jobTitle?: string | null
  location?: 'KR' | 'VN'
}

export async function approveUser(input: ApproveInput): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({
      role: input.role,
      department_id: input.departmentId ?? null,
      job_title: input.jobTitle ?? null,
      location: input.location ?? 'KR',
      is_active: true,
      approval_status: 'APPROVED',
      approved_by: ctx.actorId,
      approved_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq('id', input.userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  await logEvent(ctx.admin, input.userId, ctx.actorId, 'APPROVED', {
    role: input.role,
    department_id: input.departmentId,
  })

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

export async function rejectUser(
  userId: string,
  reason: string,
): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({
      approval_status: 'REJECTED',
      rejection_reason: reason,
      is_active: false,
      approved_by: ctx.actorId,
      approved_at: new Date().toISOString(),
    })
    .eq('id', userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  await logEvent(ctx.admin, userId, ctx.actorId, 'REJECTED', { reason })

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

// ============================================================
// 비활성화 / 재활성화 (퇴사 처리)
// ============================================================

export async function deactivateUser(
  userId: string,
  reason: string,
): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({
      is_active: false,
      deactivated_at: new Date().toISOString(),
      deactivated_by: ctx.actorId,
      deactivation_reason: reason,
    })
    .eq('id', userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  // Supabase Auth 세션 무효화 (강제 로그아웃)
  await ctx.admin.auth.admin.signOut(userId, 'global').catch(() => {})

  await logEvent(ctx.admin, userId, ctx.actorId, 'DEACTIVATED', { reason })

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

export async function reactivateUser(userId: string): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({
      is_active: true,
      deactivated_at: null,
      deactivated_by: null,
      deactivation_reason: null,
    })
    .eq('id', userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  await logEvent(ctx.admin, userId, ctx.actorId, 'REACTIVATED')

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

// ============================================================
// 역할/부서 변경
// ============================================================

export async function updateUserRole(
  userId: string,
  role: string,
  departmentId?: string | null,
  jobTitle?: string | null,
): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { data: prev } = await ctx.admin
    .from('user_profiles')
    .select('role')
    .eq('id', userId)
    .single()

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({
      role,
      department_id: departmentId ?? null,
      job_title: jobTitle ?? null,
    })
    .eq('id', userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  await logEvent(ctx.admin, userId, ctx.actorId, 'ROLE_CHANGED', {
    from: prev?.role ?? null,
    to: role,
  })

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

// ============================================================
// MFA 강제 / 리셋
// ============================================================

export async function setUserMfaRequired(
  userId: string,
  required: boolean,
): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({ mfa_required: required })
    .eq('id', userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  await logEvent(ctx.admin, userId, ctx.actorId, required ? 'MFA_FORCED_ON' : 'MFA_FORCED_OFF')

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

/**
 * MFA 리셋 — 사용자가 인증기 분실 시 등록 초기화
 * 다음 로그인 시 mfa_required면 /mfa/setup 강제됨
 */
export async function resetUserMfa(userId: string): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { error } = await ctx.admin
    .from('user_profiles')
    .update({
      mfa_enabled: false,
      mfa_totp_enabled: false,
      mfa_email_enabled: false,
      mfa_secret: null,
      mfa_enrolled_at: null,
      mfa_backup_codes: null,
    })
    .eq('id', userId)

  if (error) return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } }

  // 강제 재로그인
  await ctx.admin.auth.admin.signOut(userId, 'global').catch(() => {})

  await logEvent(ctx.admin, userId, ctx.actorId, 'MFA_RESET_BY_ADMIN')

  revalidatePath('/admin/users')
  return { success: true, data: null }
}

// ============================================================
// 시스템 MFA 정책
// ============================================================

interface SystemMfaPolicy {
  requiredForAll: boolean
  requiredRoles: string[]
}

export async function getSystemMfaPolicy(): Promise<ActionResult<SystemMfaPolicy>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const { data } = await ctx.admin
    .from('system_settings')
    .select('key, value')
    .in('key', ['mfa.required_for_all', 'mfa.required_for_roles'])

  const requiredForAll = (data?.find((s) => s.key === 'mfa.required_for_all')?.value as { enabled?: boolean })?.enabled ?? false
  const requiredRoles = (data?.find((s) => s.key === 'mfa.required_for_roles')?.value as { roles?: string[] })?.roles ?? []

  return { success: true, data: { requiredForAll, requiredRoles } }
}

export async function updateSystemMfaPolicy(
  policy: SystemMfaPolicy,
): Promise<ActionResult<null>> {
  const ctx = await requireAdmin()
  if (!ctx.ok) return { success: false, error: { code: ctx.code, message: ctx.message } }

  const upsert = async (key: string, value: Json) => {
    return ctx.admin
      .from('system_settings')
      .upsert({ key, value, updated_by: ctx.actorId, updated_at: new Date().toISOString() }, { onConflict: 'key' })
  }

  const r1 = await upsert('mfa.required_for_all', { enabled: policy.requiredForAll } as Json)
  if (r1.error) return { success: false, error: { code: 'INTERNAL_ERROR', message: r1.error.message } }

  const r2 = await upsert('mfa.required_for_roles', { roles: policy.requiredRoles } as Json)
  if (r2.error) return { success: false, error: { code: 'INTERNAL_ERROR', message: r2.error.message } }

  await logEvent(ctx.admin, ctx.actorId, ctx.actorId, 'SYSTEM_MFA_POLICY_CHANGED', {
    requiredForAll: policy.requiredForAll,
    requiredRoles: policy.requiredRoles,
  })

  revalidatePath('/admin/users')
  return { success: true, data: null }
}
