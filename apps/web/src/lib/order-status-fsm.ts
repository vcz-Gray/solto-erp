/**
 * sales_orders.status 상태 머신 가드 — D02 워크플로
 *
 * 합법적인 전이만 허용. 인라인 편집 등에서 사용자가 CLOSED → DRAFT 같은
 * 비정상 전이를 강제로 시도하는 경우 차단.
 *
 * 정상 전이:
 *   DRAFT          → CONFIRMED        (PI 발행)
 *   DRAFT          → CANCELLED
 *   CONFIRMED      → IN_PRODUCTION    (STPO 발행)
 *   CONFIRMED      → DRAFT            (PI 취소)
 *   CONFIRMED      → CANCELLED
 *   IN_PRODUCTION  → READY_TO_SHIP    (부킹 잡힘)
 *   IN_PRODUCTION  → CANCELLED
 *   READY_TO_SHIP  → PARTIALLY_SHIPPED
 *   READY_TO_SHIP  → SHIPPED
 *   READY_TO_SHIP  → CANCELLED
 *   PARTIALLY_SHIPPED → SHIPPED       (전량 출하 완료)
 *   PARTIALLY_SHIPPED → CLOSED        (남은 수량 포기/정산)
 *   SHIPPED        → CLOSED            (정산 완료)
 *   CANCELLED, CLOSED → (terminal)
 */

export type OrderStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'READY_TO_SHIP'
  | 'PARTIALLY_SHIPPED'
  | 'SHIPPED'
  | 'CLOSED'
  | 'CANCELLED'

export const ORDER_STATUSES: OrderStatus[] = [
  'DRAFT',
  'CONFIRMED',
  'IN_PRODUCTION',
  'READY_TO_SHIP',
  'PARTIALLY_SHIPPED',
  'SHIPPED',
  'CLOSED',
  'CANCELLED',
]

/** 각 상태에서 전이 가능한 다음 상태 집합 */
const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PRODUCTION', 'DRAFT', 'CANCELLED'],
  IN_PRODUCTION: ['READY_TO_SHIP', 'CANCELLED'],
  READY_TO_SHIP: ['PARTIALLY_SHIPPED', 'SHIPPED', 'CANCELLED'],
  PARTIALLY_SHIPPED: ['SHIPPED', 'CLOSED'],
  SHIPPED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
}

export function isAllowedTransition(from: string | null | undefined, to: string): boolean {
  if (!from) return to === 'DRAFT' // 신규 행
  if (from === to) return true // no-op
  const f = from as OrderStatus
  if (!ALLOWED[f]) return false
  return ALLOWED[f].includes(to as OrderStatus)
}

export function assertAllowedTransition(from: string | null | undefined, to: string): void {
  if (!isAllowedTransition(from, to)) {
    throw new Error(`INVALID_STATUS_TRANSITION: ${from ?? 'null'} → ${to}`)
  }
}
