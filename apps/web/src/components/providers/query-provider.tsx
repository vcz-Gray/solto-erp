'use client'

/**
 * TanStack Query 클라이언트 프로바이더
 * 개발 모드에서 ReactQueryDevtools 활성화
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useState } from 'react'
import { TooltipProvider } from '@solto/ui'

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1분 — Realtime 으로 변경 즉시 invalidate 되므로 staleTime 늘려도 안전
            gcTime: 5 * 60 * 1000, // 5분
            // Realtime 으로 푸시 수신 중이므로 윈도우 포커스마다 refetch 불필요 (탭 전환 시 storm 방지)
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              // 4xx는 재시도 안 함
              const code = (error as { status?: number })?.status
              if (code != null && code >= 400 && code < 500) return false
              return failureCount < 2
            },
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={client}>
      <TooltipProvider delayDuration={200}>
        {children}
        {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
      </TooltipProvider>
    </QueryClientProvider>
  )
}
