const TRUE_VALUES = new Set(['1', 'true', 'yes', 'on'])

function isTrue(value: string | undefined): boolean {
  return TRUE_VALUES.has((value ?? '').toLowerCase())
}

export function isDevAuthBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    (isTrue(process.env.SOLTO_DEV_AUTH_BYPASS) ||
      isTrue(process.env.NEXT_PUBLIC_SOLTO_DEV_AUTH_BYPASS))
  )
}

export function getDevAuthRole(): string | null {
  if (!isDevAuthBypassEnabled()) return null
  return process.env.SOLTO_DEV_AUTH_ROLE || process.env.NEXT_PUBLIC_SOLTO_DEV_AUTH_ROLE || 'admin'
}
