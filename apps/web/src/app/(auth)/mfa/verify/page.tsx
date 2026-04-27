'use client'

/**
 * MFA 검증 페이지 — 사용자가 등록된 방식 중 선택
 * - 둘 다 등록: 'OTP' / '이메일' 탭
 * - 하나만 등록: 해당 방식만 표시
 * - 백업 코드는 OTP 탭 하단의 작은 링크로만 노출 (인증기 분실 시 폴백)
 */

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { LoaderCircle, ShieldCheck, KeyRound, Mail } from 'lucide-react'
import {
  verifyMfa,
  requestEmailOtpForLogin,
  getMyMfaStatus,
  type MfaMethod,
} from '@/actions/mfa'
import { signOut } from '@/actions/auth'
import { LanguageSwitcher } from '@/components/language-switcher'

type Tab = 'TOTP' | 'EMAIL'

export default function MfaVerifyPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tAuth = useTranslations('auth')

  const [enrolled, setEnrolled] = useState<MfaMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('TOTP')
  const [useBackup, setUseBackup] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [emailRequested, setEmailRequested] = useState(false)
  const [emailRequesting, setEmailRequesting] = useState(false)

  useEffect(() => {
    void (async () => {
      const r = await getMyMfaStatus()
      if (r.success) {
        setEnrolled(r.data.enrolled)
        if (r.data.enrolled.includes('TOTP')) setTab('TOTP')
        else if (r.data.enrolled.includes('EMAIL')) setTab('EMAIL')
      }
      setLoading(false)
    })()
  }, [])

  const switchTab = (next: Tab) => {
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
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const method = useBackup ? 'BACKUP' : tab
    const r = await verifyMfa({ method, code })
    setBusy(false)
    if (!r.success) {
      setError(tAuth('mfa_invalid_code'))
      return
    }
    const redirect = searchParams.get('redirect') ?? '/'
    router.push(redirect)
    router.refresh()
  }

  const handleCancel = async () => {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  const showTotp = enrolled.includes('TOTP')
  const showEmail = enrolled.includes('EMAIL')
  const showTabs = showTotp && showEmail

  // 입력 길이 제약
  const codeMaxLen = useBackup ? 12 : 6
  const codeMinLen = useBackup ? 8 : 6
  const isNumeric = !useBackup

  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm space-y-6 p-6 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center justify-center space-y-4">
          <ShieldCheck className="h-10 w-10 text-blue-400" />
          <h2 className="text-lg font-semibold">{tAuth('mfa_required')}</h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <LoaderCircle className="h-6 w-6 animate-spin text-white/60" />
          </div>
        ) : enrolled.length === 0 ? (
          <p className="text-center text-sm text-white/80">{tAuth('mfa_no_methods')}</p>
        ) : (
          <>
            {showTabs && (
              <div className="flex gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
                <TabBtn active={tab === 'TOTP'} onClick={() => switchTab('TOTP')}>
                  <KeyRound className="h-3.5 w-3.5" />
                  {tAuth('mfa_method_otp_short')}
                </TabBtn>
                <TabBtn active={tab === 'EMAIL'} onClick={() => switchTab('EMAIL')}>
                  <Mail className="h-3.5 w-3.5" />
                  {tAuth('mfa_method_email_short')}
                </TabBtn>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === 'TOTP' && !useBackup && (
                <p className="text-xs text-white/60 text-center">{tAuth('mfa_totp_hint')}</p>
              )}
              {tab === 'TOTP' && useBackup && (
                <p className="text-xs text-yellow-300 text-center">{tAuth('mfa_backup_hint')}</p>
              )}
              {tab === 'EMAIL' && (
                <div className="space-y-2 text-center">
                  {!emailRequested ? (
                    <>
                      <p className="text-xs text-white/60">{tAuth('mfa_email_hint')}</p>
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
                        {tAuth('mfa_send_email_code')}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-green-400">✓ {tAuth('mfa_email_sent_10m')}</p>
                      <button
                        type="button"
                        onClick={handleRequestEmail}
                        disabled={emailRequesting}
                        className="text-xs text-blue-400 hover:underline"
                      >
                        {tAuth('mfa_resend_email')}
                      </button>
                    </>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="code" className="text-sm font-medium">
                  {useBackup ? tAuth('use_backup_code') : tAuth('mfa_code')}
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode={isNumeric ? 'numeric' : 'text'}
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => {
                    if (useBackup) {
                      setCode(e.target.value.toUpperCase().slice(0, 12))
                    } else {
                      setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                  }}
                  placeholder={useBackup ? 'XXXX-XXXX' : tAuth('mfa_code_placeholder')}
                  required
                  autoFocus
                  disabled={tab === 'EMAIL' && !emailRequested}
                  className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                />
              </div>

              {error && <p className="text-sm text-red-400 text-center">{error}</p>}

              <button
                type="submit"
                disabled={
                  busy ||
                  code.length < codeMinLen ||
                  code.length > codeMaxLen ||
                  (tab === 'EMAIL' && !emailRequested)
                }
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? <LoaderCircle className="text-white/80 animate-spin" /> : tAuth('mfa_verify')}
              </button>

              {/* 백업 코드 옵션은 OTP 탭일 때만, 작은 링크로 */}
              {tab === 'TOTP' && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={toggleBackupMode}
                    className="text-xs text-white/60 hover:text-white/90 underline"
                  >
                    {useBackup ? tAuth('mfa_use_otp_instead') : tAuth('mfa_lost_device')}
                  </button>
                </div>
              )}

              <div className="flex justify-center text-xs">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-white/60 hover:text-white/90"
                >
                  {tAuth('logout')}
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
