'use client'

import * as React from 'react'
import { cn } from '../../lib/utils'

export interface TabItem {
  key: string
  label: React.ReactNode
  icon?: React.ComponentType<{ className?: string }>
  count?: number
  disabled?: boolean
}

/**
 * 표준 탭 — 하단 border 스타일.
 * controlled: value + onChange.
 */
export function ErpTabs({
  items,
  value,
  onChange,
  className,
}: {
  items: readonly TabItem[]
  value: string
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <div className={cn('flex gap-1 border-b', className)} role="tablist">
      {items.map((it) => {
        const active = it.key === value
        const Icon = it.icon
        return (
          <button
            key={it.key}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={it.disabled}
            onClick={() => onChange(it.key)}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 text-sm border-b-2 -mb-px transition-colors',
              active
                ? 'border-primary text-foreground font-medium'
                : 'border-transparent text-muted-foreground hover:text-foreground',
              it.disabled && 'opacity-50 cursor-not-allowed',
            )}
          >
            {Icon && <Icon className="h-4 w-4" />}
            <span>{it.label}</span>
            {it.count != null && (
              <span className="ml-0.5 text-xs text-muted-foreground">({it.count.toLocaleString()})</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
