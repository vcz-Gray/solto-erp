'use client'

import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const SIZE_CLS: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-6xl',
}

/**
 * 표준 모달 — 중앙 정렬, max-h, 스크롤 본문 + 헤더/푸터 슬롯
 *
 *   <Modal open={x} onClose={...} title="..." size="lg" footer={<>...</>}>
 *     본문
 *   </Modal>
 */
export function Modal({
  open,
  onClose,
  title,
  size = 'md',
  footer,
  children,
  closeOnBackdrop = true,
  className,
}: {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  size?: ModalSize
  footer?: React.ReactNode
  children: React.ReactNode
  closeOnBackdrop?: boolean
  className?: string
}) {
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={closeOnBackdrop ? onClose : undefined}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative bg-card rounded-xl shadow-2xl w-full max-h-[90vh] flex flex-col',
          SIZE_CLS[size],
          className,
        )}
      >
        {title && (
          <div className="flex items-center justify-between p-4 border-b shrink-0">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground p-1 -m-1"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t p-4 flex justify-end gap-2 shrink-0">{footer}</div>}
      </div>
    </div>
  )
}
