'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { Database } from '@solto/supabase/types'
import { LoaderCircle, ShieldCheck, ShieldOff, Lock } from 'lucide-react'
import { disableMfa, regenerateBackupCodes } from '@/actions/mfa'

type Profile = Database['public']['Tables']['user_profiles']['Row']

interface MfaSectionProps {
  profile: Profile
  mfaEnforced: boolean
}

export function MfaSection({ profile, mfaEnforced }: MfaSectionProps) {
  const router = useRouter()
  const t = useTranslations('profile')

  const enabled = profile.mfa_enabled ?? false

  const [showDisable, setShowDisable] = useState(false)
  const [showRegen, setShowRegen] = useState(false)
  const [password, setPassword] = useState('')
  const [totp, setTotp] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newCodes, setNewCodes] = useState<string[] | null>(null)

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await disableMfa(password)
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    setShowDisable(false)
    setPassword('')
    router.refresh()
  }

  const handleRegen = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await regenerateBackupCodes(totp)
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    setNewCodes(result.data.backupCodes)
    setTotp('')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          {enabled ? (
            <ShieldCheck className="h-8 w-8 text-green-600 shrink-0" />
          ) : (
            <ShieldOff className="h-8 w-8 text-muted-foreground shrink-0" />
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium">{t('two_factor')}</p>
            <p className="text-xs text-muted-foreground">{t('two_factor_desc')}</p>
            <p className={`text-xs font-medium ${enabled ? 'text-green-600' : 'text-muted-foreground'}`}>
              {enabled ? `✓ ${t('two_factor_enabled')}` : t('two_factor_disabled')}
            </p>
            {mfaEnforced && (
              <p className="text-xs text-yellow-600 font-medium">
                {t('two_factor_required_by_admin')}
              </p>
            )}
          </div>
        </div>
        <div>
          {!enabled ? (
            <Link
              href="/mfa/setup"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {t('enable_2fa')}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowDisable(true)
                setError(null)
              }}
              disabled={mfaEnforced}
              className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('disable_2fa')}
            </button>
          )}
        </div>
      </div>

      {enabled && (
        <div className="border-t pt-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <Lock className="h-6 w-6 text-muted-foreground shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium">Backup codes</p>
                <p className="text-xs text-muted-foreground">
                  {(profile.mfa_backup_codes ?? []).length} codes remaining
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowRegen(true)
                setNewCodes(null)
                setError(null)
              }}
              className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              Regenerate
            </button>
          </div>
        </div>
      )}

      {showDisable && (
        <form onSubmit={handleDisable} className="border-t pt-5 space-y-3">
          <p className="text-sm font-medium">Confirm with password to disable 2FA</p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Current password"
            autoFocus
            required
            className="flex h-10 w-full max-w-sm rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-9 items-center justify-center rounded-md bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : 'Disable 2FA'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDisable(false)
                setPassword('')
                setError(null)
              }}
              className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {showRegen && !newCodes && (
        <form onSubmit={handleRegen} className="border-t pt-5 space-y-3">
          <p className="text-sm font-medium">Enter current 6-digit code from your authenticator</p>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={totp}
            onChange={(e) => setTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            autoFocus
            required
            className="flex h-10 w-full max-w-sm rounded-md border bg-background px-3 py-2 text-center text-lg font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || totp.length !== 6}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : 'Generate new codes'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowRegen(false)
                setTotp('')
                setError(null)
              }}
              className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {newCodes && (
        <div className="border-t pt-5 space-y-3">
          <p className="text-sm font-medium text-green-600">✓ New backup codes generated</p>
          <p className="text-xs text-yellow-600">
            Save these — old codes are no longer valid.
          </p>
          <div className="grid grid-cols-2 gap-2 bg-muted/40 border rounded-lg p-3 font-mono text-xs">
            {newCodes.map((c) => (
              <code key={c}>{c}</code>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setShowRegen(false)
              setNewCodes(null)
              router.refresh()
            }}
            className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}
