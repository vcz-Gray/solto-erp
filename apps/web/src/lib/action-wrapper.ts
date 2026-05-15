/**
 * Server Action 공통 래퍼 — D10 §1.3
 * 인증 + 권한 + 감사 + 에러 핸들링 자동 처리
 *
 * NOTE: 'use server'를 여기 두지 않음 — 이 파일은 유틸리티.
 * 각 액션 파일(actions/*.ts)에서 'use server'를 선언하고,
 * 이 래퍼를 import해서 사용한다.
 */

import { getUserContext } from '@/lib/rbac'
import type { UserContext, ActionResult } from '@solto/shared'
import { AppError } from '@solto/shared'

interface ActionOptions {
  /** 특정 역할만 허용 */
  requiredRoles?: string[]
  /** 특정 브랜드 접근 필요 */
  requiredBrand?: string
  /** 감사 로그 액션명 */
  auditAction?: string
  /** 인증 불필요 (공개 API) */
  public?: boolean
}

/**
 * 모든 Server Action은 이 래퍼를 통해 실행
 *
 * @example
 * export const getWeeklyOrders = createAction(
 *   { requiredRoles: ['mk_order', 'coach_order', 'admin'] },
 *   async (input, ctx) => {
 *     // ... 비즈니스 로직
 *   }
 * )
 */
export function createAction<TInput, TOutput>(
  options: ActionOptions,
  handler: (input: TInput, ctx: UserContext) => Promise<TOutput>,
) {
  return async (input: TInput): Promise<ActionResult<TOutput>> => {
    try {
      // 1. 인증 + 컨텍스트
      let ctx: UserContext
      if (options.public) {
        // 공개 API: 인증 없이 기본 컨텍스트 사용
        try {
          ctx = await getUserContext()
        } catch {
          ctx = {
            userId: 'anonymous',
            email: '',
            displayName: null,
            role: 'anonymous',
            allowedBrands: [],
            departmentId: null,
            location: 'KR',
            locale: 'ko',
            timezone: 'Asia/Seoul',
            canViewMargin: false,
            canViewBuyingPrice: false,
            canViewSellingPrice: false,
            canViewBankAccount: false,
          }
        }
      } else {
        ctx = await getUserContext()
      }

      // 2. 역할 체크 (public이면 스킵)
      if (!options.public && options.requiredRoles && options.requiredRoles.length > 0 && !options.requiredRoles.includes(ctx.role)) {
        return {
          success: false,
          error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다.' },
        }
      }

      // 3. 브랜드 체크
      if (options.requiredBrand && !ctx.allowedBrands.includes(options.requiredBrand)) {
        return {
          success: false,
          error: { code: 'BRAND_ACCESS_DENIED', message: '해당 브랜드에 접근할 수 없습니다.' },
        }
      }

      // 4. 핸들러 실행
      const result = await handler(input, ctx)

      // 5. 감사 로그 (TODO: logAudit 구현 후 활성화)
      // if (options.auditAction) {
      //   await logAudit({ action: options.auditAction, userId: ctx.userId, result: 'SUCCESS' })
      // }

      return { success: true, data: result }
    } catch (error) {
      // 6. 비즈니스 에러
      if (error instanceof AppError) {
        return {
          success: false,
          error: { code: error.code, message: error.message, details: error.details },
        }
      }

      // 7. 예상치 못한 에러 → Sentry (TODO: 설치 후 활성화)
      // captureException(error)
      console.error('[Action Error]', error)
      return {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: '서버 오류가 발생했습니다.' },
      }
    }
  }
}
