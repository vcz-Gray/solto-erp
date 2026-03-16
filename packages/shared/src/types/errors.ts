// 공통 에러 및 결과 타입 정의

export type ErrorCode =
    | 'VALIDATION_ERROR'
    | 'NOT_FOUND'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'CONFLICT'
    | 'SEASON_CLOSED'
    | 'DUPLICATE'
    | 'AUTH_ERROR'
    | 'INTERNAL_ERROR';

export type ActionResult<T = void> =
    | { success: true; data: T }
    | { success: false; error: ErrorCode; message: string };
