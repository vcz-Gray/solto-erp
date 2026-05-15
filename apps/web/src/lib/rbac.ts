/**
 * RBAC (역할 기반 접근 제어) — D10 §1.2
 *
 * 성능 최적화: React.cache() 로 동일 요청 내에서 단 한 번만 auth+profile fetch.
 * layout / i18n/request / 모든 Server Action 이 호출해도 cache hit → 4-round-trip → 1.
 */
import { cache } from 'react'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Database } from '@solto/supabase/types'
import {
  type UserContext,
  ROLE_BRAND_ACCESS,
  MARGIN_VISIBLE_ROLES,
  BUYING_PRICE_VISIBLE_ROLES,
  AuthError,
} from '@solto/shared'
import { getDevAuthRole } from '@/lib/dev-auth'

/**
 * 현재 사용자의 컨텍스트를 반환
 * 모든 Server Action의 첫 줄에서 호출
 * React.cache: 같은 server-side request 안에서 호출 결과 공유
 */
export const getUserContext = cache(async (): Promise<UserContext> => {
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    throw new AuthError('UNAUTHENTICATED')
  }

  type ProfileRow = Pick<
    Database['public']['Tables']['user_profiles']['Row'],
    'role' | 'department_id' | 'location' | 'locale' | 'timezone' | 'is_active' | 'display_name'
  >
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, department_id, location, locale, timezone, is_active, display_name')
    .eq('id', user.id)
    .single<ProfileRow>()

  const devRole = getDevAuthRole()

  if ((!profile || !profile.is_active) && !devRole) {
    throw new AuthError('INACTIVE_USER')
  }

  const role = devRole || (profile?.role as string) || 'viewer'
  const allowedBrands = ROLE_BRAND_ACCESS[role] ?? []

  return {
    userId: user.id,
    email: user.email ?? '',
    displayName: profile?.display_name ?? null,
    role,
    allowedBrands,
    departmentId: profile?.department_id ?? null,
    location: (profile?.location as 'KR' | 'VN') || 'KR',
    locale: profile?.locale || 'ko',
    timezone: profile?.timezone || 'Asia/Seoul',
    canViewMargin: MARGIN_VISIBLE_ROLES.includes(role),
    canViewBuyingPrice: BUYING_PRICE_VISIBLE_ROLES.includes(role),
    canViewSellingPrice: BUYING_PRICE_VISIBLE_ROLES.includes(role),
    canViewBankAccount: ['admin', 'accounting'].includes(role),
  }
})

/**
 * 브랜드 필터 반환 (전체 접근 역할은 null)
 */
export function getBrandFilter(ctx: UserContext): string[] | null {
  if (ctx.allowedBrands.length >= 4) return null // admin/executive = 전체
  return ctx.allowedBrands
}
