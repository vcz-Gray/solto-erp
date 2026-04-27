'use client'

/**
 * useRealtimeTable — Supabase Realtime 행 동기화 훅
 *
 * 사용처: ErpDataTable을 사용하는 페이지에서 다른 사용자의 INSERT/UPDATE/DELETE를
 * 실시간 반영하고 싶을 때.
 *
 * 사용 예시:
 *   useRealtimeTable({
 *     supabase,
 *     table: 'sales_orders',
 *     onChange: (payload) => {
 *       // refetch 또는 로컬 state 업데이트
 *       refetch()
 *     },
 *   })
 *
 * 주의:
 *   - Supabase 프로젝트에서 Realtime publication에 해당 테이블 추가 필요
 *   - RLS 정책에 따라 일부 행만 수신될 수 있음
 */

import { useEffect } from 'react'

interface RealtimePayload<T = Record<string, unknown>> {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  new: T | null
  old: T | null
  table: string
  schema: string
  commit_timestamp: string
}

interface UseRealtimeTableOptions<T> {
  /** Supabase client (createClient 결과) */
  supabase: {
    channel: (name: string) => {
      on: (
        type: 'postgres_changes',
        filter: { event: '*' | 'INSERT' | 'UPDATE' | 'DELETE'; schema: string; table: string; filter?: string },
        callback: (payload: RealtimePayload<T>) => void,
      ) => unknown
      subscribe: () => unknown
      unsubscribe: () => Promise<unknown>
    }
  }
  table: string
  schema?: string
  /** 추가 필터 (예: 'sp_id=eq.123') */
  filter?: string
  /** 변경 이벤트 콜백 */
  onChange: (payload: RealtimePayload<T>) => void
  /** 비활성화 */
  enabled?: boolean
}

export function useRealtimeTable<T = Record<string, unknown>>({
  supabase,
  table,
  schema = 'public',
  filter,
  onChange,
  enabled = true,
}: UseRealtimeTableOptions<T>) {
  useEffect(() => {
    if (!enabled) return
    const channelName = `realtime:${schema}:${table}${filter ? `:${filter}` : ''}`
    const channel = supabase.channel(channelName)

    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema,
        table,
        ...(filter ? { filter } : {}),
      },
      onChange,
    )
    channel.subscribe()

    return () => {
      void channel.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, table, schema, filter, enabled])
}
