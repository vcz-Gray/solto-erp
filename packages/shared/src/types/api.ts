/**
 * 표준 API 응답 타입 (D10 §1.4)
 */

/** 성공 응답 */
export interface ActionSuccess<T> {
  success: true
  data: T
}

/** 에러 응답 */
export interface ActionError {
  success: false
  error: {
    code: string
    message: string
    details?: Record<string, string>
  }
}

/** 통합 응답 타입 */
export type ActionResult<T> = ActionSuccess<T> | ActionError

/** 페이지네이션 응답 */
export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  per_page: number
  has_more: boolean
}

/** 에러 코드 (D10 §1.4) */
export const ERROR_CODES = {
  // 인증/권한
  UNAUTHENTICATED: '로그인이 필요합니다.',
  INACTIVE_USER: '계정이 아직 승인되지 않았습니다.',
  FORBIDDEN: '접근 권한이 없습니다.',
  BRAND_ACCESS_DENIED: '해당 브랜드에 접근할 수 없습니다.',

  // 데이터
  NOT_FOUND: '데이터를 찾을 수 없습니다.',
  DUPLICATE: '이미 존재하는 데이터입니다.',
  CONFLICT: '다른 사용자에 의해 수정되었습니다. 새로고침해주세요.',
  VALIDATION_ERROR: '입력값이 올바르지 않습니다.',

  // 외부
  PARSE_FAILED: 'PO 파싱에 실패했습니다.',
  AI_ERROR: 'AI 분석 중 오류가 발생했습니다.',
  EMAIL_SEND_FAILED: '이메일 발송에 실패했습니다.',

  // 시스템
  INTERNAL_ERROR: '서버 오류가 발생했습니다.',
  RATE_LIMITED: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
} as const

export type ErrorCode = keyof typeof ERROR_CODES
