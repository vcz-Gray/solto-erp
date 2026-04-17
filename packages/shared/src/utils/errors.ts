/**
 * 커스텀 에러 클래스 (D10 §1.4)
 */

import { ERROR_CODES, type ErrorCode } from '../types/api'

export class AppError extends Error {
  code: ErrorCode
  details?: Record<string, string>

  constructor(code: ErrorCode, message?: string, details?: Record<string, string>) {
    super(message || ERROR_CODES[code] || 'Unknown error')
    this.name = 'AppError'
    this.code = code
    this.details = details
  }
}

export class AuthError extends AppError {
  constructor(code: 'UNAUTHENTICATED' | 'INACTIVE_USER' | 'FORBIDDEN' | 'BRAND_ACCESS_DENIED') {
    super(code)
  }
}

export class ValidationError extends AppError {
  constructor(details: Record<string, string>) {
    super('VALIDATION_ERROR', '입력값이 올바르지 않습니다.', details)
  }
}

export class ConflictError extends AppError {
  constructor(message?: string) {
    super('CONFLICT', message || '다른 사용자에 의해 수정되었습니다.')
  }
}
