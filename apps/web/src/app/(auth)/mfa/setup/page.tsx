'use client'

/**
 * MFA 초기 설정 페이지 (첫 로그인)
 *
 * Step 1 — Choose:
 *   ✓ Email code  (default · always on, disabled checkbox)
 *   ☐ OTP (Authenticator app, optional)
 *
 * Step 2:
 *   - OTP 미선택 → Email 검증 (코드 발송 + 입력) → 완료 마킹 → 대시보드
 *   - OTP 선택 → QR + 코드 입력 → 백업 코드 → 완료 마킹 → 대시보드
 *
 * 두 경로 모두 mfa_setup_completed_at을 세팅하고 mfa_verified 쿠키 발급.
 */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { useT } from '@/i18n/use-t';
import { LoaderCircle, ShieldCheck, Copy, Check, KeyRound, Mail } from 'lucide-react'
import {
  enrollTotp,
  verifyTotpEnrollment,
  requestEmailOtpForLogin,
  verifyMfa,
  markMfaSetupCompleted,
} from '@/actions/mfa'
import { LanguageSwitcher } from '@/components/language-switcher'

type Step = 'choose' | 'email' | 'totp' | 'backup'
const EMAIL_OTP_TTL_SEC = 600

export default function MfaSetupPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tAuth = useT('auth')
  const tCommon = useT('common')

  const [step, setStep] = useState<Step>('choose')
  const [addOtp, setAddOtp] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')

  // Email 발송 상태
  const [emailSentAt, setEmailSentAt] = useState<number | null>(null)
  const [emailSending, setEmailSending] = useState(false)
  const [now, setNow] = useState<number>(() => Date.now())
  useEffect(() => {
    if (!emailSentAt) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [emailSentAt])
  const remainingSec = emailSentAt
    ? Math.max(0, EMAIL_OTP_TTL_SEC - Math.floor((now - emailSentAt) / 1000))
    : null
  const isExpired = remainingSec !== null && remainingSec === 0
  const formatRemaining = (sec: number) =>
    `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, '0')}`

  // TOTP enrollment 상태
  const [enrollment, setEnrollment] = useState<{ qr: string; secret: string } | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null)
  const [copied, setCopied] = useState(false)

  // ── Step 진입 시 자동 동작 ───────────────────────────────────
  // Email 단계 → 코드 자동 발송
  useEffect(() => {
    if (step !== 'email') return
    if (emailSentAt) return
    let cancelled = false
    void (async () => {
      setEmailSending(true)
      const r = await requestEmailOtpForLogin()
      if (cancelled) return
      setEmailSending(false)
      if (!r.success) {
        setError(r.error.message)
        return
      }
      setEmailSentAt(Date.now())
      setNow(Date.now())
    })()
    return () => {
      cancelled = true
    }
  }, [step, emailSentAt])

  // TOTP 단계 → QR 자동 발급
  useEffect(() => {
    if (step !== 'totp' || enrollment) return
    let cancelled = false
    setEnrolling(true)
    void (async () => {
      const r = await enrollTotp()
      if (cancelled) return
      setEnrolling(false)
      if (!r.success) {
        setError(r.error.message)
        return
      }
      setEnrollment({ qr: r.data.qrDataUrl, secret: r.data.secret })
    })()
    return () => {
      cancelled = true
    }
  }, [step, enrollment])

  // ── 핸들러 ───────────────────────────────────────────────────
  const handleContinue = () => {
    setError(null)
    setCode('')
    if (addOtp) {
      setStep('totp')
    } else {
      setStep('email')
    }
  }

  const handleSendEmail = async () => {
    setError(null)
    setEmailSending(true)
    const r = await requestEmailOtpForLogin()
    setEmailSending(false)
    if (!r.success) {
      setError(r.error.message)
      return
    }
    setEmailSentAt(Date.now())
    setNow(Date.now())
  }

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const r = await verifyMfa({ method: 'EMAIL', code })
    if (!r.success) {
      setBusy(false)
      setError(tAuth('mfa_invalid_code', 'Invalid code, please try again'))
      return
    }
    await markMfaSetupCompleted()
    setBusy(false)
    const redirect = searchParams.get('redirect') ?? '/'
    router.push(redirect)
    router.refresh()
  }

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const r = await verifyTotpEnrollment(code)
    setBusy(false)
    if (!r.success) {
      setError(tAuth('mfa_invalid_code', 'Invalid code, please try again'))
      return
    }
    setBackupCodes(r.data.backupCodes)
    setStep('backup')
  }

  const handleCopyBackup = async () => {
    if (!backupCodes) return
    await navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleFinish = async () => {
    await markMfaSetupCompleted()
    const redirect = searchParams.get('redirect') ?? '/'
    router.push(redirect)
    router.refresh()
  }

  // ── 렌더 ─────────────────────────────────────────────────────
  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md space-y-6 p-6 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center justify-center space-y-4">
          <ShieldCheck className="h-10 w-10 text-blue-400" />
          <h2 className="text-lg font-semibold">{tAuth('mfa_setup_title', 'Set up two-factor authentication')}</h2>
        </div>

        {step === 'choose' && (
          <div className="space-y-4">
            <p className="text-sm text-white/80 text-center">{tAuth('mfa_setup_choose_desc', 'Email verification is enabled by default. Would you like to also add an authenticator app for OTP?')}</p>

            {/* Email — 디폴트, 비활성 체크박스 */}
            <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4 opacity-90 cursor-not-allowed">
              <input
                type="checkbox"
                checked
                disabled
                className="mt-1 h-4 w-4 accent-blue-400"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 font-medium">
                  <Mail className="h-4 w-4" /> {tAuth('mfa_method_email', 'Email code')}
                </div>
                <p className="text-xs text-white/60 mt-1">{tAuth('mfa_method_email_desc', '6-digit code sent to your email each login')}</p>
                <p className="text-xs text-green-400 mt-1">{tAuth('mfa_email_default_label')}</p>
              </div>
            </label>

            {/* OTP — 옵션 */}
            <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4 cursor-pointer hover:bg-white/10">
              <input
                type="checkbox"
                checked={addOtp}
                onChange={(e) => setAddOtp(e.target.checked)}
                className="mt-1 h-4 w-4 accent-blue-400"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 font-medium">
                  <KeyRound className="h-4 w-4" /> {tAuth('mfa_method_totp', 'Authenticator app (TOTP)')}
                </div>
                <p className="text-xs text-white/60 mt-1">{tAuth('mfa_method_totp_desc', 'Google Authenticator, Authy, 1Password — works offline')}</p>
                <p className="text-xs text-white/50 mt-1 italic">{tAuth('mfa_totp_optional_hint', 'Optional — faster and more secure if you have an authenticator app.')}</p>
              </div>
            </label>

            <button
              type="button"
              onClick={handleContinue}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {tCommon('next', 'Next')}
            </button>
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs text-white/60">
              <Mail className="h-3.5 w-3.5" />
              <span>{tAuth('mfa_method_email', 'Email code')}</span>
            </div>

            <div className="space-y-2 text-center">
              {emailSending ? (
                <p className="text-xs text-white/60">{tAuth('mfa_email_sending', 'Sending verification code to your email...')}</p>
              ) : !emailSentAt ? (
                <button
                  type="button"
                  onClick={handleSendEmail}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md border border-white/20 bg-white/5 text-xs hover:bg-white/10"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {tAuth('mfa_send_email_code', 'Send code to email')}
                </button>
              ) : isExpired ? (
                <p className="text-xs text-red-400">⚠ {tAuth('mfa_email_expired', 'Code expired. Please resend.')}</p>
              ) : (
                <p className="text-xs text-green-400">
                  ✓ {tAuth('mfa_email_sent_short', 'Code sent')}
                  {remainingSec !== null && (
                    <span className="ml-1.5 font-mono text-white/70">
                      {tAuth('mfa_email_remaining', '· {time} left', { time: formatRemaining(remainingSec) })}
                    </span>
                  )}
                </p>
              )}
              {emailSentAt && (
                <button
                  type="button"
                  onClick={handleSendEmail}
                  disabled={emailSending}
                  className="text-xs text-blue-400 hover:underline"
                >
                  {tAuth('mfa_resend_email', 'Resend code')}
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="code" className="text-sm font-medium">
                {tAuth('mfa_code', 'Authentication code')}
              </label>
              <input
                id="code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={tAuth('mfa_code_placeholder', '6-digit code')}
                required
                autoFocus
                disabled={!emailSentAt}
                className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
            </div>

            {error && <p className="text-sm text-red-400 text-center">{error}</p>}

            <button
              type="submit"
              disabled={busy || code.length !== 6 || !emailSentAt}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? <LoaderCircle className="text-white/80 animate-spin" /> : tAuth('mfa_verify', 'Verify')}
            </button>

            <button
              type="button"
              onClick={() => setStep('choose')}
              className="text-xs text-white/60 hover:text-white/90 w-full text-center"
            >
              {tCommon('back', 'Back')}
            </button>
          </form>
        )}

        {step === 'totp' && (
          <form onSubmit={handleVerifyTotp} className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs text-white/60">
              <KeyRound className="h-3.5 w-3.5" />
              <span>{tAuth('mfa_method_totp', 'Authenticator app (TOTP)')}</span>
            </div>
            <ol className="text-xs text-white/70 list-decimal list-inside space-y-1 px-2">
              <li>{tAuth('mfa_otp_step_1', 'Install Google Authenticator, Authy, or 1Password.')}</li>
              <li>{tAuth('mfa_otp_step_2', 'Scan the QR code below with the app.')}</li>
              <li>{tAuth('mfa_otp_step_3', 'Enter the 6-digit code shown in the app.')}</li>
            </ol>

            {enrolling || !enrollment ? (
              <div className="flex justify-center py-8">
                <LoaderCircle className="h-8 w-8 animate-spin text-white/60" />
              </div>
            ) : (
              <>
                <div className="bg-white p-4 rounded-lg mx-auto w-fit">
                  <Image src={enrollment.qr} alt="OTP QR" width={200} height={200} unoptimized />
                </div>

                <details className="text-xs text-white/60">
                  <summary className="cursor-pointer hover:text-white/90">{tAuth('mfa_manual_key', 'Or enter this key manually')}</summary>
                  <code className="block mt-2 text-xs font-mono bg-white/5 border border-white/10 rounded px-3 py-2 break-all">
                    {enrollment.secret}
                  </code>
                </details>

                <div className="space-y-2">
                  <label htmlFor="totp-code" className="text-sm font-medium">
                    {tAuth('mfa_code', 'Authentication code')}
                  </label>
                  <input
                    id="totp-code"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder={tAuth('mfa_code_placeholder', '6-digit code')}
                    required
                    autoFocus
                    className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                {error && <p className="text-sm text-red-400 text-center">{error}</p>}

                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {busy ? <LoaderCircle className="text-white/80 animate-spin" /> : tAuth('mfa_verify', 'Verify')}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setStep('choose')}
              className="text-xs text-white/60 hover:text-white/90 w-full text-center"
            >
              {tCommon('back', 'Back')}
            </button>
          </form>
        )}

        {step === 'backup' && backupCodes && (
          <div className="space-y-4">
            <div className="flex flex-col items-center space-y-2">
              <ShieldCheck className="h-8 w-8 text-green-400" />
              <p className="text-sm font-medium text-green-400">{tAuth('mfa_otp_enrolled', 'OTP enabled')}</p>
            </div>
            <p className="text-sm text-white/80 text-center">{tAuth('mfa_backup_save_now', 'Save your backup codes — needed if you lose your device.')}</p>
            <div className="space-y-2">
              <p className="text-sm font-medium">{tAuth('mfa_backup_codes', 'Backup codes (save in a secure place)')}</p>
              <p className="text-xs text-yellow-300">{tAuth('mfa_backup_codes_warning', 'Each code can be used only once. Generate new codes if you lose them.')}</p>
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
                  <><Check className="size-3" /> {tCommon('copied')}</>
                ) : (
                  <><Copy className="size-3" /> {tCommon('copy_all')}</>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {tCommon('confirm', 'Confirm')}
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
