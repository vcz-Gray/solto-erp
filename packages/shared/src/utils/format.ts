/**
 * 공통 포매터 유틸리티 (D10 §5.1)
 * 타임존 변환은 date-fns-tz 설치 후 추가 예정
 */

/**
 * 통화 포맷 — USD / KRW / VND 대응
 */
export function formatCurrency(
  amount: number | null | undefined,
  currency: string = 'USD',
): string {
  if (amount == null || isNaN(amount)) return '-'

  const config: Record<string, { symbol: string; decimals: number; locale: string }> = {
    USD: { symbol: '$', decimals: 2, locale: 'en-US' },
    KRW: { symbol: '₩', decimals: 0, locale: 'ko-KR' },
    VND: { symbol: '₫', decimals: 0, locale: 'vi-VN' },
  }

  const c = config[currency] ?? config['USD']!
  return `${c.symbol}${amount.toLocaleString(c.locale, {
    minimumFractionDigits: c.decimals,
    maximumFractionDigits: c.decimals,
  })}`
}

/**
 * 날짜 포맷 — YYYY.MM.DD (한국 기본)
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '-'

  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}

/**
 * 날짜+시간 포맷 — YYYY.MM.DD HH:MM
 */
export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '-'

  const dateStr = formatDate(d)
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${dateStr} ${hours}:${minutes}`
}

/**
 * 숫자 포맷 — 천단위 콤마
 */
export function formatNumber(num: number | null | undefined): string {
  if (num == null || isNaN(num)) return '-'
  return num.toLocaleString('ko-KR')
}

/**
 * 수량 포맷 (미터)
 */
export function formatQuantity(qty: number | null | undefined, unit: string = 'M'): string {
  if (qty == null || isNaN(qty)) return '-'
  return `${qty.toLocaleString('ko-KR')}${unit}`
}

/**
 * 마진율 포맷
 */
export function formatMarginPct(pct: number | null | undefined): string {
  if (pct == null || isNaN(pct)) return '-'
  return `${pct.toFixed(1)}%`
}

/**
 * 파일 크기 포맷
 */
export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null || isNaN(bytes)) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

/**
 * 상대 시간 ("3시간 전", "어제")
 */
export function formatRelativeTime(date: string | Date | null | undefined, locale: string = 'ko'): string {
  if (!date) return '-'
  const target = date instanceof Date ? date : new Date(date)
  if (isNaN(target.getTime())) return '-'

  const now = new Date()
  const diffMs = now.getTime() - target.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (locale === 'ko') {
    if (diffMin < 1) return '방금 전'
    if (diffMin < 60) return `${diffMin}분 전`
    if (diffHour < 24) return `${diffHour}시간 전`
    if (diffDay < 7) return `${diffDay}일 전`
    return formatDate(target)
  }

  // English fallback
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return formatDate(target)
}

/**
 * 상태 뱃지 색상
 */
export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'gray',
    CONFIRMED: 'blue',
    IN_PRODUCTION: 'yellow',
    READY_TO_SHIP: 'orange',
    PARTIALLY_SHIPPED: 'orange',
    SHIPPED: 'green',
    CLOSED: 'green',
    DELIVERED: 'green',
    CANCELLED: 'red',
    OVERDUE: 'red',
    PASS: 'green',
    FAIL: 'red',
    PENDING: 'gray',
    APPROVED: 'green',
    APPROVED_WITH_COMMENTS: 'yellow',
    REJECTED: 'red',
    CARRY_OVER: 'blue',
    ARCHIVED: 'gray',
    ACTIVE: 'green',
    INACTIVE: 'gray',
    OPEN: 'blue',
    BOOKING_REQUESTED: 'blue',
    BOOKED: 'blue',
    PACKED: 'yellow',
    IN_TRANSIT: 'orange',
    PARSING: 'blue',
    PARSED: 'yellow',
    FAILED: 'red',
  }
  return map[status] || 'gray'
}

/**
 * 인보이스 번호에서 타입 추출
 */
export function getInvoiceType(invoiceNumber: string | null): string | null {
  if (!invoiceNumber) return null
  const match = invoiceNumber.match(/ST-\d{2}-([KVG0])/)
  return match?.[1] ?? null
}
