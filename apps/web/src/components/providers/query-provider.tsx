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
            staleTime: 30 * 1000, // 30초 — 위클리/PO 등 빠른 변경 가정
            gcTime: 5 * 60 * 1000, // 5분
            refetchOnWindowFocus: true,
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
