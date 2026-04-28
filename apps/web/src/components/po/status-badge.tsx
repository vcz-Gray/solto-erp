'use client'

const STATUS_META: Record<string, { icon: string; cls: string; label: string }> = {
  PENDING: { icon: '🟡', cls: 'badge-yellow', label: 'Pending' },
  PARSING: { icon: '🔵', cls: 'badge-blue', label: 'Parsing' },
  PARSED: { icon: '🟢', cls: 'badge-green', label: 'Parsed' },
  CONFIRMED: { icon: '✅', cls: 'badge-green', label: 'Confirmed' },
  FAILED: { icon: '🔴', cls: 'badge-red', label: 'Failed' },
  CANCELLED: { icon: '⏹️', cls: 'bg-gray-100 text-gray-500', label: 'Cancelled' },
}

export function PoStatusBadge({ status, t }: { status: string; t?: (k: string, en?: string) => string }) {
  const meta = STATUS_META[status] ?? { icon: '⚪', cls: 'bg-gray-100', label: status }
  const label = t ? t(`status_${status.toLowerCase()}`, meta.label) : meta.label
  return (
    <span className={`badge-status inline-flex items-center gap-1 ${meta.cls}`}>
      <span>{meta.icon}</span>
      {label}
    </span>
  )
}
