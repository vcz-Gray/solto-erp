/**
 * 공통 상수 (D04 ENUM 값들)
 */

// 오더 상태 (상태 머신)
export const ORDER_STATUS = {
  DRAFT: 'DRAFT',
  CONFIRMED: 'CONFIRMED',
  IN_PRODUCTION: 'IN_PRODUCTION',
  READY_TO_SHIP: 'READY_TO_SHIP',
  PARTIALLY_SHIPPED: 'PARTIALLY_SHIPPED',
  SHIPPED: 'SHIPPED',
  CLOSED: 'CLOSED',
  CANCELLED: 'CANCELLED',
} as const

// 출하 상태
export const SHIPMENT_STATUS = {
  BOOKING_REQUESTED: 'BOOKING_REQUESTED',
  BOOKED: 'BOOKED',
  PACKED: 'PACKED',
  SHIPPED: 'SHIPPED',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const

// 인보이스 상태
export const INVOICE_STATUS = {
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  SENT: 'SENT',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  CANCELLED: 'CANCELLED',
} as const

// B&S 결재 상태
export const APPROVAL_STATUS = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const

// 운송 방식
export const SHIP_MODES = ['SEA', 'AIR', 'COURIER'] as const
export type ShipMode = (typeof SHIP_MODES)[number]

// 단위
export const UNITS = ['M', 'YD'] as const

// 위치
export const LOCATIONS = ['KR', 'VN'] as const
export type Location = (typeof LOCATIONS)[number]

// B/L 타입
export const BL_TYPES = ['SURRENDER', 'ORIGINAL'] as const

// 운임 조건
export const FREIGHT_TERMS = ['COLLECT', 'PREPAID'] as const

// NC 단계
export const NC_STAGES = ['PRE_SHIPMENT', 'POST_SHIPMENT'] as const

// 테스트 결과
export const TEST_RESULTS = ['PASS', 'FAIL', 'PENDING'] as const

// 리컬러 가능 여부
export const RECOLOR_OPTIONS = ['YES', 'NO', 'PENDING'] as const

// 아이템 상태
export const ITEM_STATUS = ['ACTIVE', 'ARCHIVED', 'DISCONTINUED'] as const

// 컬러 상태
export const COLOR_STATUS = ['ACTIVE', 'CARRY_OVER', 'EXPIRED', 'ARCHIVED'] as const

// 트라이얼 상태
export const TRIAL_STATUS = [
  'SUBMITTED', 'APPROVED', 'APPROVED_WITH_COMMENTS', 'REJECTED', 'CARRY_OVER', 'ARCHIVED',
] as const

// 캐시 TTL (초)
export const CACHE_TTL = {
  CODE_MASTER: 300,       // 5분
  I18N: 300,              // 5분
  USER_PROFILE: 60,       // 1분
  ITEM_MASTER: 600,       // 10분
  BP_MASTER: 600,         // 10분
  SHIPPING_SCHEDULE: 1800, // 30분
  DASHBOARD: 60,          // 1분
  PO_TEMPLATE: 3600,      // 1시간
  TOKEN_DICT: 3600,       // 1시간
  EXCHANGE_RATE: 86400,   // 24시간
} as const
