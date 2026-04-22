'use client';

/**
 * Server Action 호출 훅 — D10 §4.6 Optimistic Update 기반
 *
 * 패턴:
 *   const { data, loading, error, execute } = useAction(getItems)
 *   // 초기 로딩: loading=true
 *   // 성공: data=결과, loading=false
 *   // 실패: error=메시지, loading=false
 *
 * mock fallback:
 *   DB 미연결 상태에서는 Server Action이 실패하므로
 *   fallbackData를 제공하면 에러 시 자동으로 mock 데이터 사용
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { ActionResult } from '@solto/shared';

interface UseActionOptions<T> {
    /** 컴포넌트 마운트 시 자동 실행할 입력 (생략하면 수동 execute만) */
    initialInput?: unknown;
    /** DB 미연결 시 사용할 fallback 데이터 */
    fallbackData?: T;
    /** 자동 실행 여부 (기본: initialInput이 있으면 true) */
    autoFetch?: boolean;
}

interface UseActionReturn<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
    /** 수동 실행 (재조회, 필터 변경 시) */
    execute: (input?: unknown) => Promise<T | null>;
    /** 수동으로 데이터 교체 (낙관적 업데이트용) */
    setData: (data: T | null) => void;
}

export function useAction<TInput, TOutput>(
    action: (input: TInput) => Promise<ActionResult<TOutput>>,
    options: UseActionOptions<TOutput> = {},
): UseActionReturn<TOutput> {
    const [data, setData] = useState<TOutput | null>(options.fallbackData ?? null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const mountedRef = useRef(true);

    const execute = useCallback(
        async (input?: unknown): Promise<TOutput | null> => {
            setLoading(true);
            setError(null);
            try {
                const result = await action((input ?? options.initialInput ?? {}) as TInput);
                if (!mountedRef.current) return null;

                if (result.success) {
                    setData(result.data);
                    setLoading(false);
                    return result.data;
                } else {
                    const errMsg = result.error?.message ?? '요청 실패';
                    // DB 미연결 시 fallback
                    if (options.fallbackData) {
                        console.warn(`[useAction] ${errMsg} — using fallback data`);
                        setData(options.fallbackData);
                        setLoading(false);
                        return options.fallbackData;
                    }
                    setError(errMsg);
                    setLoading(false);
                    return null;
                }
            } catch (err) {
                if (!mountedRef.current) return null;
                const errMsg = err instanceof Error ? err.message : '서버 오류';
                // DB 미연결 시 fallback
                if (options.fallbackData) {
                    console.warn(`[useAction] ${errMsg} — using fallback data`);
                    setData(options.fallbackData);
                    setLoading(false);
                    return options.fallbackData;
                }
                setError(errMsg);
                setLoading(false);
                return null;
            }
        },
        [action, options.initialInput, options.fallbackData],
    );

    useEffect(() => {
        mountedRef.current = true;
        if (options.autoFetch !== false && options.initialInput !== undefined) {
            execute();
        }
        return () => {
            mountedRef.current = false;
        };
    }, []);

    return { data, loading, error, execute, setData };
}

/**
 * 뮤테이션 전용 훅 (생성/수정/삭제)
 * execute 호출 시에만 실행, 자동 실행 없음
 */
export function useMutation<TInput, TOutput>(
    action: (input: TInput) => Promise<ActionResult<TOutput>>,
) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const execute = useCallback(
        async (input: TInput): Promise<{ success: boolean; data?: TOutput; error?: string }> => {
            setLoading(true);
            setError(null);
            try {
                const result = await action(input);
                setLoading(false);
                if (result.success) {
                    return { success: true, data: result.data };
                } else {
                    const errMsg = result.error?.message ?? '요청 실패';
                    setError(errMsg);
                    return { success: false, error: errMsg };
                }
            } catch (err) {
                const errMsg = err instanceof Error ? err.message : '서버 오류';
                setError(errMsg);
                setLoading(false);
                return { success: false, error: errMsg };
            }
        },
        [action],
    );

    return { execute, loading, error };
}
