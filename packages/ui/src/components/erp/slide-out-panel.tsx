'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

export type SlidePanelSide = 'right' | 'left'
export type SlidePanelSize = 'sm' | 'md' | 'lg'

const SIZE_CLS: Record<SlidePanelSize, string> = {
  sm: 'w-[360px]',
  md: 'w-[440px]',
  lg: 'w-[560px]',
}

/**
 * 표준 슬라이드아웃 패널 — 우측(또는 좌측)에서 등장하는 사이드 패널.
 * ChangeHistoryPanel, PoLogPanel 등 전용 패널 구현 시 이 컴포넌트로 wrap.
 */
export function SlideOutPanel({
  open,
  onClose,
  title,
  subtitle,
  side = 'right',
  size = 'md',
  headerExtra,
  children,
  closeOnBackdrop = true,
  className,
}: {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  subtitle?: React.ReactNode
  side?: SlidePanelSide
  size?: SlidePanelSize
  headerExtra?: React.ReactNode
  children: React.ReactNode
  closeOnBackdrop?: boolean
  className?: string
}) {
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!open || !mounted) return null

  const sideCls = side === 'right' ? 'right-0 border-l animate-in slide-in-from-right' : 'left-0 border-r animate-in slide-in-from-left'

  const panel = (
    <>
      <div
        className="fixed inset-0 bg-black/30 z-[100]"
        onClick={closeOnBackdrop ? onClose : undefined}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'fixed top-0 h-full bg-card shadow-2xl z-[101] flex flex-col duration-200',
          SIZE_CLS[size],
          sideCls,
          className,
        )}
      >
        <div className="flex items-start justify-between p-4 border-b shrink-0">
          <div className="flex-1 min-w-0">
            {title && <h3 className="text-sm font-semibold">{title}</h3>}
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-1">
            {headerExtra}
            <button
              type="button"
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground p-1"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </>
  )

  return createPortal(panel, document.body)
}
