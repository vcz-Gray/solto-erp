'use client'

/**
 * MFA 등록 페이지 — TOTP / Email / 둘 다 선택 가능
 *
 * Step 1: 사용할 방식 선택 (체크박스로 둘 다 가능)
 * Step 2: TOTP 등록 (선택 시) — QR + 코드 검증
 * Step 3: Email 등록 (선택 시) — 코드 발송 + 검증
 * Step 4: 백업 코드 표시 + 완료
 */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { LoaderCircle, ShieldCheck, Copy, Check, KeyRound, Mail } from 'lucide-react'
import {
  enrollTotp,
  verifyTotpEnrollment,
  enrollEmail,
  verifyEmailEnrollment,
  getAllowedMfaMethods,
  type MfaMethod,
} from '@/actions/mfa'
import { LanguageSwitcher } from '@/components/language-switcher'

type Step = 'choose' | 'totp' | 'email' | 'backup'

export default function MfaSetupPage() {
  const router = useRouter()
  const tAuth = useTranslations('auth')
  const tCommon = useTranslations('common')

  const [allowed, setAllowed] = useState<MfaMethod[]>(['TOTP', 'EMAIL'])
  const [step, setStep] = useState<Step>('choose')
  const [chosen, setChosen] = useState<Set<MfaMethod>>(new Set(['TOTP']))
  const [completed, setCompleted] = useState<Set<MfaMethod>>(new Set())

  // TOTP enrollment state
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [manualKey, setManualKey] = useState<string | null>(null)
  const [totpCode, setTotpCode] = useState('')

  // Email enrollment state
  const [emailCode, setEmailCode] = useState('')
  const [emailSent, setEmailSent] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  // 허용된 방식 조회 — 정책에 따라 1개만 가능할 수도 있음
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const methods = await getAllowedMfaMethods()
      if (cancelled) return
      setAllowed(methods)
      // 자동 선택: 1개만 허용되면 자동 체크
      if (methods.length === 1) {
        setChosen(new Set(methods))
      } else {
        setChosen(new Set(methods.includes('TOTP') ? ['TOTP'] : [methods[0]!]))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const toggleChoice = (method: MfaMethod) => {
    setChosen((prev) => {
      const next = new Set(prev)
      if (next.has(method)) {
        if (next.size > 1) next.delete(method)
      } else {
        next.add(method)
      }
      return next
    })
  }

  // 다음 미완료 방식으로 이동, 모두 완료면 backup 단계
  const advance = (justCompleted: MfaMethod, codes: string[]) => {
    const newCompleted = new Set(completed)
    newCompleted.add(justCompleted)
    setCompleted(newCompleted)
    setError(null)
    setTotpCode('')
    setEmailCode('')
    setEmailSent(false)

    const remaining = Array.from(chosen).filter((m) => !newCompleted.has(m))
    if (remaining.length === 0) {
      setBackupCodes(codes)
      setStep('backup')
    } else {
      const next = remaining[0]!
      setStep(next === 'TOTP' ? 'totp' : 'email')
    }
  }

  const handleStartFlow = async () => {
    if (chosen.size === 0) return
    setError(null)
    const order: MfaMethod[] = []
    if (chosen.has('TOTP')) order.push('TOTP')
    if (chosen.has('EMAIL')) order.push('EMAIL')
    const first = order[0]!
    setStep(first === 'TOTP' ? 'totp' : 'email')
  }

  // TOTP step: enrollTotp 자동 호출
  useEffect(() => {
    if (step !== 'totp' || qrDataUrl) return
    let cancelled = false
    void (async () => {
      setBusy(true)
      const r = await enrollTotp()
      setBusy(false)
      if (cancelled) return
      if (!r.success) {
        setError(r.error.message)
        return
      }
      setQrDataUrl(r.data.qrDataUrl)
      setManualKey(r.data.secret)
    })()
    return () => {
      cancelled = true
    }
  }, [step, qrDataUrl])

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const r = await verifyTotpEnrollment(totpCode)
    setBusy(false)
    if (!r.success) {
      setError(tAuth('mfa_invalid_code'))
      return
    }
    advance('TOTP', r.data.backupCodes)
  }

  // Email step: 자동으로 코드 발송
  useEffect(() => {
    if (step !== 'email' || emailSent) return
    void (async () => {
      setBusy(true)
      const r = await enrollEmail()
      setBusy(false)
      if (!r.success) {
        setError(r.error.message)
        return
      }
      setEmailSent(true)
    })()
  }, [step, emailSent])

  const handleResendEmail = async () => {
    setError(null)
    setBusy(true)
    const r = await enrollEmail()
    setBusy(false)
    if (!r.success) setError(r.error.message)
  }

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const r = await verifyEmailEnrollment(emailCode)
    setBusy(false)
    if (!r.success) {
      setError(r.error.message)
      return
    }
    advance('EMAIL', r.data.backupCodes)
  }

  const handleCopyBackup = async () => {
    await navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md space-y-6 p-6 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center justify-center space-y-4">
          <ShieldCheck className="h-10 w-10 text-blue-400" />
          <h2 className="text-lg font-semibold">{tAuth('mfa_setup_title')}</h2>
        </div>

        {step === 'choose' && (
          <div className="space-y-4">
            <p className="text-sm text-white/80 text-center">{tAuth('mfa_choose_desc')}</p>

            {allowed.includes('TOTP') && (
              <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4 cursor-pointer hover:bg-white/10">
                <input
                  type="checkbox"
                  checked={chosen.has('TOTP')}
                  onChange={() => toggleChoice('TOTP')}
                  className="mt-1 h-4 w-4 accent-blue-400"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-medium">
                    <KeyRound className="h-4 w-4" /> {tAuth('mfa_method_totp')}
                  </div>
                  <p className="text-xs text-white/60 mt-1">{tAuth('mfa_method_totp_desc')}</p>
                </div>
              </label>
            )}

            {allowed.includes('EMAIL') && (
              <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4 cursor-pointer hover:bg-white/10">
                <input
                  type="checkbox"
                  checked={chosen.has('EMAIL')}
                  onChange={() => toggleChoice('EMAIL')}
                  className="mt-1 h-4 w-4 accent-blue-400"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-medium">
                    <Mail className="h-4 w-4" /> {tAuth('mfa_method_email')}
                  </div>
                  <p className="text-xs text-white/60 mt-1">{tAuth('mfa_method_email_desc')}</p>
                </div>
              </label>
            )}

            {error && <p className="text-sm text-red-400 text-center">{error}</p>}

            <button
              type="button"
              onClick={handleStartFlow}
              disabled={chosen.size === 0}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {tCommon('next')}
            </button>
          </div>
        )}

        {step === 'totp' && (
          <>
            <div className="flex items-center justify-center gap-2 text-xs text-white/60">
              <KeyRound className="h-3.5 w-3.5" />
              <span>{tAuth('mfa_method_totp')}</span>
              {chosen.size > 1 && (
                <span className="ml-2 px-2 py-0.5 rounded bg-white/10">
                  {tAuth('mfa_step_progress', {
                    n: completed.size + 1,
                    total: chosen.size,
                  })}
                </span>
              )}
            </div>
            <p className="text-sm text-white/80 text-center">{tAuth('mfa_setup_desc')}</p>

            {busy && !qrDataUrl ? (
              <div className="flex justify-center py-12">
                <LoaderCircle className="h-8 w-8 animate-spin text-white/60" />
              </div>
            ) : qrDataUrl ? (
              <>
                <div className="bg-white p-4 rounded-lg mx-auto w-fit">
                  <Image src={qrDataUrl} alt="MFA QR" width={200} height={200} unoptimized />
                </div>
                {manualKey && (
                  <div className="space-y-1">
                    <p className="text-xs text-white/60">{tAuth('mfa_manual_key')}</p>
                    <code className="block text-xs font-mono bg-white/5 border border-white/10 rounded px-3 py-2 break-all">
                      {manualKey}
                    </code>
                  </div>
                )}
                <form onSubmit={handleVerifyTotp} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="totp-code" className="text-sm font-medium">
                      {tAuth('mfa_code')}
                    </label>
                    <input
                      id="totp-code"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder={tAuth('mfa_code_placeholder')}
                      required
                      autoFocus
                      className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                  {error && <p className="text-sm text-red-400 text-center">{error}</p>}
                  <button
                    type="submit"
                    disabled={busy || totpCode.length !== 6}
                    className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  >
                    {busy ? <LoaderCircle className="text-white/80 animate-spin" /> : tAuth('mfa_verify')}
                  </button>
                </form>
              </>
            ) : (
              error && <p className="text-sm text-red-400 text-center">{error}</p>
            )}
          </>
        )}

        {step === 'email' && (
          <>
            <div className="flex items-center justify-center gap-2 text-xs text-white/60">
              <Mail className="h-3.5 w-3.5" />
              <span>{tAuth('mfa_method_email')}</span>
              {chosen.size > 1 && (
                <span className="ml-2 px-2 py-0.5 rounded bg-white/10">
                  {tAuth('mfa_step_progress', {
                    n: completed.size + 1,
                    total: chosen.size,
                  })}
                </span>
              )}
            </div>
            <p className="text-sm text-white/80 text-center">
              {emailSent ? tAuth('mfa_email_sent_10m') : tAuth('mfa_email_sending')}
            </p>

            <form onSubmit={handleVerifyEmail} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email-code" className="text-sm font-medium">
                  {tAuth('mfa_code')}
                </label>
                <input
                  id="email-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={tAuth('mfa_code_placeholder')}
                  required
                  autoFocus
                  className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              {error && <p className="text-sm text-red-400 text-center">{error}</p>}
              <button
                type="submit"
                disabled={busy || emailCode.length !== 6 || !emailSent}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? <LoaderCircle className="text-white/80 animate-spin" /> : tAuth('mfa_verify')}
              </button>
              <button
                type="button"
                onClick={handleResendEmail}
                disabled={busy}
                className="text-xs text-blue-400 hover:underline w-full text-center"
              >
                {tAuth('mfa_resend_email')}
              </button>
            </form>
          </>
        )}

        {step === 'backup' && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-green-400 text-center">✓ {tAuth('mfa_enrolled')}</p>
            <div className="space-y-2">
              <p className="text-sm font-medium">{tAuth('mfa_backup_codes')}</p>
              <p className="text-xs text-yellow-300">{tAuth('mfa_backup_codes_warning')}</p>
              <div className="grid grid-cols-2 gap-2 bg-white/5 border border-white/10 rounded-lg p-3 font-mono text-xs">
                {backupCodes.map((c) => (
                  <code key={c} className="text-white/90">{c}</code>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopyBackup}
                className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:underline"
              >
                {copied ? (
                  <>
                    <Check className="size-3" /> {tCommon('copied')}
                  </>
                ) : (
                  <>
                    <Copy className="size-3" /> {tCommon('copy_all')}
                  </>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {tCommon('confirm')}
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
