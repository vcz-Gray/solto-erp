'use client'

/**
 * MFA 검증 페이지 — Email 디폴트 / OTP 옵션
 *
 * 탭 모델:
 *   - Email (디폴트 활성): 모든 사용자가 계정 이메일로 받음
 *   - OTP (옵션):
 *     - 등록된 사용자: 6자리 코드 입력
 *     - 미등록 사용자: QR + 안내 → 첫 코드 입력 시 등록 + 즉시 로그인
 */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { useT } from '@/i18n/use-t';
import { LoaderCircle, ShieldCheck, KeyRound, Mail, Copy, Check } from 'lucide-react'
import {
  verifyMfa,
  verifyTotpEnrollment,
  enrollTotp,
  requestEmailOtpForLogin,
  getMyMfaStatus,
  type MfaMethod,
} from '@/actions/mfa'
import { signOut } from '@/actions/auth'
import { LanguageSwitcher } from '@/components/language-switcher'

type Tab = 'EMAIL' | 'OTP'

const EMAIL_OTP_TTL_SEC = 600 // 10분 — Supabase 설정과 동기화

export default function MfaVerifyPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tAuth = useT('auth')
  const tCommon = useT('common')

  const [enrolled, setEnrolled] = useState<MfaMethod[]>([])
  const [allowed, setAllowed] = useState<MfaMethod[]>(['TOTP', 'EMAIL'])
  const [loadingStatus, setLoadingStatus] = useState(true)

  const [tab, setTab] = useState<Tab>('EMAIL')
  const [useBackup, setUseBackup] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Email 상태
  const [emailRequested, setEmailRequested] = useState(false)
  const [emailRequesting, setEmailRequesting] = useState(false)
  const [emailSentAt, setEmailSentAt] = useState<number | null>(null)
  const [now, setNow] = useState<number>(() => Date.now())

  // 매 초 시계 업데이트 — 카운트다운용 (active 시에만)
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

  // OTP 인라인 등록 상태
  const [enrollment, setEnrollment] = useState<{ qr: string; secret: string } | null>(null)
  const [enrolling, setEnrolling] = useState(false)

  // 인라인 등록 성공 후 백업 코드 표시
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null)
  const [copied, setCopied] = useState(false)

  // 초기 상태 로드
  useEffect(() => {
    void (async () => {
      const r = await getMyMfaStatus()
      if (r.success) {
        setEnrolled(r.data.enrolled)
        setAllowed(r.data.allowedMethods)
      }
      setLoadingStatus(false)
    })()
  }, [])

  const otpEnrolled = enrolled.includes('TOTP')

  // OTP 탭 전환 시 미등록자에게 자동으로 QR 발급
  useEffect(() => {
    if (tab !== 'OTP') return
    if (otpEnrolled) return
    if (enrollment) return
    if (!allowed.includes('TOTP')) return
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
  }, [tab, otpEnrolled, enrollment, allowed])

  const switchTab = (next: Tab) => {
    if (next === 'OTP' && !allowed.includes('TOTP')) return
    if (next === 'EMAIL' && !allowed.includes('EMAIL')) return
    setTab(next)
    setUseBackup(false)
    setCode('')
    setError(null)
  }

  const toggleBackupMode = () => {
    setUseBackup((v) => !v)
    setCode('')
    setError(null)
  }

  const handleRequestEmail = async () => {
    setError(null)
    setEmailRequesting(true)
    const r = await requestEmailOtpForLogin()
    setEmailRequesting(false)
    if (!r.success) {
      setError(r.error.message)
      return
    }
    setEmailRequested(true)
    setEmailSentAt(Date.now())
    setNow(Date.now())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)

    if (tab === 'EMAIL') {
      const r = await verifyMfa({ method: 'EMAIL', code })
      setBusy(false)
      if (!r.success) {
        setError(tAuth('mfa_invalid_code', 'Invalid code, please try again'))
        return
      }
      const redirect = searchParams.get('redirect') ?? '/'
      router.push(redirect)
      router.refresh()
      return
    }

    // OTP 탭
    if (otpEnrolled) {
      // 일반 검증
      const method = useBackup ? 'BACKUP' : 'TOTP'
      const r = await verifyMfa({ method, code })
      setBusy(false)
      if (!r.success) {
        setError(tAuth('mfa_invalid_code', 'Invalid code, please try again'))
        return
      }
      const redirect = searchParams.get('redirect') ?? '/'
      router.push(redirect)
      router.refresh()
      return
    }

    // 인라인 등록 + 즉시 로그인
    const r = await verifyTotpEnrollment(code)
    setBusy(false)
    if (!r.success) {
      setError(tAuth('mfa_invalid_code', 'Invalid code, please try again'))
      return
    }
    setBackupCodes(r.data.backupCodes)
  }

  const handleCancel = async () => {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  const handleFinishEnrollment = () => {
    const redirect = searchParams.get('redirect') ?? '/'
    router.push(redirect)
    router.refresh()
  }

  const handleCopyBackup = async () => {
    if (!backupCodes) return
    await navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // 백업 코드 표시 단계 (인라인 등록 완료)
  if (backupCodes) {
    return (
      <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
        <div className="absolute top-4 right-4">
          <LanguageSwitcher />
        </div>
        <div className="w-full max-w-md space-y-6 p-6 flex-1 flex flex-col justify-center">
          <div className="flex flex-col items-center justify-center space-y-4">
            <ShieldCheck className="h-10 w-10 text-green-400" />
            <h2 className="text-lg font-semibold">{tAuth('mfa_otp_enrolled', 'OTP enabled')}</h2>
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
            onClick={handleFinishEnrollment}
            className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {tCommon('confirm', 'Confirm')}
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm space-y-6 p-6 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center justify-center space-y-4">
          <ShieldCheck className="h-10 w-10 text-blue-400" />
          <h2 className="text-lg font-semibold">{tAuth('mfa_required', 'Two-factor authentication required')}</h2>
        </div>

        {loadingStatus ? (
          <div className="flex justify-center py-8">
            <LoaderCircle className="h-6 w-6 animate-spin text-white/60" />
          </div>
        ) : (
          <>
            {/* 탭 — 정책에 따라 표시 */}
            <div className="flex gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
              {allowed.includes('EMAIL') && (
                <TabBtn active={tab === 'EMAIL'} onClick={() => switchTab('EMAIL')}>
                  <Mail className="h-3.5 w-3.5" />
                  {tAuth('mfa_method_email_short', 'Email')}
                </TabBtn>
              )}
              {allowed.includes('TOTP') && (
                <TabBtn active={tab === 'OTP'} onClick={() => switchTab('OTP')}>
                  <KeyRound className="h-3.5 w-3.5" />
                  {tAuth('mfa_method_otp_short', 'OTP')}
                </TabBtn>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email 탭 */}
              {tab === 'EMAIL' && (
                <div className="space-y-2 text-center">
                  {!emailRequested ? (
                    <>
                      <p className="text-xs text-white/60">{tAuth('mfa_email_hint', 'We\'ll email a 6-digit code to your registered address.')}</p>
                      <button
                        type="button"
                        onClick={handleRequestEmail}
                        disabled={emailRequesting}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md border border-white/20 bg-white/5 text-xs hover:bg-white/10 disabled:opacity-50"
                      >
                        {emailRequesting ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Mail className="h-3.5 w-3.5" />
                        )}
                        {tAuth('mfa_send_email_code', 'Send code to email')}
                      </button>
                    </>
                  ) : (
                    <>
                      {isExpired ? (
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
                      <button
                        type="button"
                        onClick={handleRequestEmail}
                        disabled={emailRequesting}
                        className="text-xs text-blue-400 hover:underline"
                      >
                        {tAuth('mfa_resend_email', 'Resend code')}
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* OTP 탭 — 등록 여부에 따라 분기 */}
              {tab === 'OTP' && otpEnrolled && !useBackup && (
                <p className="text-xs text-white/60 text-center">{tAuth('mfa_totp_hint', 'Enter the 6-digit code from your authenticator app.')}</p>
              )}
              {tab === 'OTP' && otpEnrolled && useBackup && (
                <p className="text-xs text-yellow-300 text-center">{tAuth('mfa_backup_hint', 'Enter one of your saved backup codes (XXXX-XXXX).')}</p>
              )}
              {tab === 'OTP' && !otpEnrolled && (
                <div className="space-y-3">
                  <p className="text-xs text-white/60 text-center">{tAuth('mfa_otp_setup_intro', 'Set up an authenticator app to use OTP.')}</p>
                  {enrolling || !enrollment ? (
                    <div className="flex justify-center py-8">
                      <LoaderCircle className="h-8 w-8 animate-spin text-white/60" />
                    </div>
                  ) : (
                    <>
                      <ol className="text-xs text-white/70 list-decimal list-inside space-y-1 px-1">
                        <li>{tAuth('mfa_otp_step_1', 'Install Google Authenticator, Authy, or 1Password.')}</li>
                        <li>{tAuth('mfa_otp_step_2', 'Scan the QR code below with the app.')}</li>
                        <li>{tAuth('mfa_otp_step_3', 'Enter the 6-digit code shown in the app.')}</li>
                      </ol>
                      <div className="bg-white p-3 rounded-lg mx-auto w-fit">
                        <Image src={enrollment.qr} alt="OTP QR" width={180} height={180} unoptimized />
                      </div>
                      <details className="text-xs text-white/60">
                        <summary className="cursor-pointer hover:text-white/90">{tAuth('mfa_manual_key', 'Or enter this key manually')}</summary>
                        <code className="block mt-2 text-xs font-mono bg-white/5 border border-white/10 rounded px-2 py-1.5 break-all">
                          {enrollment.secret}
                        </code>
                      </details>
                    </>
                  )}
                </div>
              )}

              {/* 코드 입력 — 모든 시나리오에서 공통 */}
              {((tab === 'EMAIL' && emailRequested) ||
                (tab === 'OTP' && (otpEnrolled || enrollment))) && (
                <div className="space-y-2">
                  <label htmlFor="code" className="text-sm font-medium">
                    {useBackup ? tAuth('use_backup_code', 'Use backup code') : tAuth('mfa_code', 'Authentication code')}
                  </label>
                  <input
                    id="code"
                    type="text"
                    inputMode={useBackup ? 'text' : 'numeric'}
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => {
                      if (useBackup) {
                        setCode(e.target.value.toUpperCase().slice(0, 12))
                      } else {
                        setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                    }}
                    placeholder={useBackup ? 'XXXX-XXXX' : tAuth('mfa_code_placeholder', '6-digit code')}
                    required
                    autoFocus
                    className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
              )}

              {error && <p className="text-sm text-red-400 text-center">{error}</p>}

              {/* 제출 버튼 */}
              {((tab === 'EMAIL' && emailRequested) ||
                (tab === 'OTP' && (otpEnrolled || enrollment))) && (
                <button
                  type="submit"
                  disabled={busy || code.length < (useBackup ? 8 : 6) || code.length > (useBackup ? 12 : 6)}
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {busy ? (
                    <LoaderCircle className="text-white/80 animate-spin" />
                  ) : tab === 'OTP' && !otpEnrolled ? (
                    tAuth('mfa_otp_enroll_and_login', 'Enroll & sign in')
                  ) : (
                    tAuth('mfa_verify', 'Verify')
                  )}
                </button>
              )}

              {/* OTP 탭 + 등록자: 백업 코드 옵션 작은 링크 */}
              {tab === 'OTP' && otpEnrolled && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={toggleBackupMode}
                    className="text-xs text-white/60 hover:text-white/90 underline"
                  >
                    {useBackup ? tAuth('mfa_use_otp_instead', 'Back to OTP code') : tAuth('mfa_lost_device', 'Lost your device? Use a backup code')}
                  </button>
                </div>
              )}

              <div className="flex justify-center text-xs">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-white/60 hover:text-white/90"
                >
                  {tAuth('logout', 'Sign out')}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </main>
  )
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-2 rounded-md text-xs font-medium transition-colors ${
        active ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}
