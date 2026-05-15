/**
 * 인증/권한 관련 타입 (D03 + D10 §1.2)
 */

/** 사용자 컨텍스트 — 모든 Server Action에서 사용 */
export interface UserContext {
  userId: string
  email: string
  displayName: string | null
  role: string
  allowedBrands: string[]
  departmentId: string | null
  location: 'KR' | 'VN'
  locale: string             // 'ko' | 'en' | 'vi' | 'zh_cn'
  timezone: string           // 'Asia/Seoul' | 'Asia/Ho_Chi_Minh'

  // 필드 가시성 (D03 §5.2)
  canViewMargin: boolean
  canViewBuyingPrice: boolean
  canViewSellingPrice: boolean
  canViewBankAccount: boolean
}

/** 사용자 프로필 (DB 행) */
export interface UserProfile {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  phone: string | null
  role: string
  department_id: string | null
  job_title: string | null
  location: 'KR' | 'VN'
  locale: string
  timezone: string
  notification_settings: NotificationSettings
  ui_settings: Record<string, unknown>
  is_active: boolean
  approved_by: string | null
  approved_at: string | null
  last_login_at: string | null
  created_at: string
}

/** 알림 설정 */
export interface NotificationSettings {
  inapp: boolean
  email: boolean
  kakao: boolean
}

/** 부서 */
export interface Department {
  id: string
  name: string
  name_en: string | null
  parent_id: string | null
  location: string | null
  sort_order: number
  head_user_id: string | null
  is_active: boolean
}

/** 역할별 브랜드 접근 매핑 (D03 §5.1) */
export const ROLE_BRAND_ACCESS: Record<string, string[]> = {
  admin:       ['COACH', 'MK', 'KS', 'DOMESTIC'],
  executive:   ['COACH', 'MK', 'KS', 'DOMESTIC'],
  mk_order:    ['MK'],
  mk_dev:      ['MK'],
  coach_order: ['COACH', 'KS'],
  coach_dev:   ['COACH', 'KS'],
  shipping:    ['COACH', 'MK', 'KS', 'DOMESTIC'],
  accounting:  ['COACH', 'MK', 'KS', 'DOMESTIC'],
  vn_sales:    ['COACH', 'MK', 'KS'],
  vn_pdt_test: ['COACH', 'MK', 'KS'],
  vn_pdt_mk:   ['MK'],
  vn_pdt_quality: ['COACH', 'MK', 'KS'],
  vn_pdt_std:  ['COACH', 'KS'],
  vn_design:   ['COACH', 'MK', 'KS'],
  vn_dev:      ['COACH', 'KS'],
  vn_finance:  ['COACH', 'MK', 'KS'],
  viewer:      ['COACH', 'MK', 'KS', 'DOMESTIC'],
}

/** 마진 접근 가능 역할 */
export const MARGIN_VISIBLE_ROLES = ['admin', 'executive']

/** 매입가 접근 가능 역할 */
export const BUYING_PRICE_VISIBLE_ROLES = [
  'admin', 'executive', 'mk_order', 'coach_order', 'shipping', 'accounting',
]
