'use server'

/**
 * 정규화 Server Actions — D09 Screen M2
 * 참조: D06 §3.2 Description 정규화 엔진
 *       D04 §8 token_dictionary, RPT-001
 *
 * NOTE: token_dictionary 테이블이 types.ts에 미정의
 *       → supabase gen types 실행 후 타입 안전 버전으로 전환
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

// ============================================================
// 토큰 사전 — D09 Screen M2 (dictionary)
// ============================================================

/** 토큰 사전 조회 */
export const getTokenDictionary = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'] },
  async (input: { category?: string; search?: string }) => {
    const supabase = await createServerSupabaseClient()

    // token_dictionary는 types.ts에 미정의 → rpc 또는 raw query 사용
    // TODO: supabase gen types 실행 후 .from('token_dictionary') 로 전환
    const { data, error } = await supabase
      .rpc('get_token_dictionary' as never, {
        p_category: input.category ?? null,
        p_search: input.search ?? null,
      } as never)

    // 임시: rpc 없으면 빈 배열
    if (error) {
      console.warn('[getTokenDictionary] RPC not available:', error.message)
      return []
    }
    return data ?? []
  }
)

// TODO: 토큰 추가/수정 — supabase gen types 후 구현
// export const upsertToken = createAction(...)

// TODO: 미매칭 큐 조회/승인
// export const getUnmatchedQueue = createAction(...)
// export const approveUnmatched = createAction(...)
