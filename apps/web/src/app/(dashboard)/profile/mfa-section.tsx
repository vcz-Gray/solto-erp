'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { Database } from '@solto/supabase/types'
import { LoaderCircle, ShieldCheck, ShieldOff, KeyRound, Mail, Lock } from 'lucide-react'
import { disableMfaMethod, regenerateBackupCodes } from '@/actions/mfa'
import type { MfaMethod } from '@/actions/mfa'

type Profile = Database['public']['Tables']['user_profiles']['Row']

interface MfaSectionProps {
  profile: Profile
  mfaEnforced: boolean
}

export function MfaSection({ profile, mfaEnforced }: MfaSectionProps) {
  const router = useRouter()
  const t = useTranslations('profile')

  const totpEnabled = profile.mfa_totp_enabled ?? false
  const emailEnabled = profile.mfa_email_enabled ?? false
  const anyEnabled = totpEnabled || emailEnabled

  const [disableTarget, setDisableTarget] = useState<MfaMethod | null>(null)
  const [showRegen, setShowRegen] = useState(false)
  const [password, setPassword] = useState('')
  const [totp, setTotp] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newCodes, setNewCodes] = useState<string[] | null>(null)

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disableTarget) return
    setError(null)
    setBusy(true)
    const result = await disableMfaMethod(disableTarget, password)
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    setDisableTarget(null)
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
          {anyEnabled ? (
            <ShieldCheck className="h-8 w-8 text-green-600 shrink-0" />
          ) : (
            <ShieldOff className="h-8 w-8 text-muted-foreground shrink-0" />
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium">{t('two_factor')}</p>
            <p className="text-xs text-muted-foreground">{t('two_factor_desc')}</p>
            {mfaEnforced && (
              <p className="text-xs text-yellow-600 font-medium">
                {t('two_factor_required_by_admin')}
              </p>
            )}
          </div>
        </div>
        {!anyEnabled && (
          <Link
            href="/mfa/setup"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {t('enable_2fa')}
          </Link>
        )}
      </div>

      {/* 방식별 카드 */}
      <div className="space-y-3">
        {/* Email — 디폴트, 비활성화 불가 */}
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-green-100 text-green-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {t('mfa_method_email')}
                <span className="ml-2 text-xs text-green-600">✓</span>
              </p>
              <p className="text-xs text-muted-foreground">{t('mfa_method_email_desc')}</p>
            </div>
          </div>
          <span className="text-xs text-muted-foreground italic px-2">{t('mfa_email_default_label')}</span>
        </div>

        {/* OTP — 옵션 */}
        <MethodRow
          icon={<KeyRound className="h-5 w-5" />}
          label={t('mfa_method_totp')}
          desc={t('mfa_method_totp_desc')}
          enabled={totpEnabled}
          enrollHref="/mfa/setup"
          onDisable={() => {
            setDisableTarget('TOTP')
            setError(null)
          }}
          disableLocked={false}
          enableLabel={t('enable_2fa')}
          disableLabel={t('disable_2fa')}
        />
      </div>

      {/* 백업 코드 (TOTP 등록자만) */}
      {totpEnabled && (
        <div className="border-t pt-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <Lock className="h-6 w-6 text-muted-foreground shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium">{t('backup_codes')}</p>
                <p className="text-xs text-muted-foreground">
                  {t('backup_codes_remaining', { n: (profile.mfa_backup_codes ?? []).length })}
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
              {t('regenerate')}
            </button>
          </div>
        </div>
      )}

      {/* 비활성화 모달 */}
      {disableTarget && (
        <form onSubmit={handleDisable} className="border-t pt-5 space-y-3">
          <p className="text-sm font-medium">
            {disableTarget === 'TOTP'
              ? t('confirm_disable_totp')
              : t('confirm_disable_email')}
          </p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('current_password_placeholder')}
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
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : t('disable_2fa')}
            </button>
            <button
              type="button"
              onClick={() => {
                setDisableTarget(null)
                setPassword('')
                setError(null)
              }}
              className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              {t('cancel')}
            </button>
          </div>
        </form>
      )}

      {showRegen && !newCodes && (
        <form onSubmit={handleRegen} className="border-t pt-5 space-y-3">
          <p className="text-sm font-medium">{t('regen_enter_totp')}</p>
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
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : t('regen_generate')}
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
              {t('cancel')}
            </button>
          </div>
        </form>
      )}

      {newCodes && (
        <div className="border-t pt-5 space-y-3">
          <p className="text-sm font-medium text-green-600">✓ {t('regen_success')}</p>
          <p className="text-xs text-yellow-600">{t('regen_warning')}</p>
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
            {t('done')}
          </button>
        </div>
      )}
    </div>
  )
}

function MethodRow({
  icon,
  label,
  desc,
  enabled,
  enrollHref,
  onDisable,
  disableLocked,
  enableLabel,
  disableLabel,
}: {
  icon: React.ReactNode
  label: string
  desc: string
  enabled: boolean
  enrollHref: string
  onDisable: () => void
  disableLocked: boolean
  enableLabel: string
  disableLabel: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3">
      <div className="flex items-center gap-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded ${enabled ? 'bg-green-100 text-green-600' : 'bg-muted text-muted-foreground'}`}>
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium">
            {label}
            {enabled && <span className="ml-2 text-xs text-green-600">✓</span>}
          </p>
          <p className="text-xs text-muted-foreground">{desc}</p>
        </div>
      </div>
      {enabled ? (
        <button
          type="button"
          onClick={onDisable}
          disabled={disableLocked}
          className="inline-flex h-8 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {disableLabel}
        </button>
      ) : (
        <Link
          href={enrollHref}
          className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
        >
          {enableLabel}
        </Link>
      )}
    </div>
  )
}
