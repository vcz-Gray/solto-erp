'use client'

/**
 * MFA 등록 페이지
 * 1) enrollMfa() → secret + QR + manual key
 * 2) 인증기 앱에 등록 후 6자리 코드 입력
 * 3) verifyMfaEnrollment(code) → 백업 코드 표시 → "/" 이동
 */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { LoaderCircle, ShieldCheck, Copy, Check } from 'lucide-react'
import { enrollMfa, verifyMfaEnrollment } from '@/actions/mfa'
import { LanguageSwitcher } from '@/components/language-switcher'

export default function MfaSetupPage() {
  const router = useRouter()
  const tAuth = useTranslations('auth')
  const tCommon = useTranslations('common')

  const [step, setStep] = useState<'loading' | 'verify' | 'backup'>('loading')
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [manualKey, setManualKey] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const result = await enrollMfa()
      if (cancelled) return
      if (!result.success) {
        setError(result.error.message)
        setStep('verify')
        return
      }
      setQrDataUrl(result.data.qrDataUrl)
      setManualKey(result.data.secret)
      setStep('verify')
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await verifyMfaEnrollment(code)
    setBusy(false)
    if (!result.success) {
      setError(tAuth('mfa_invalid_code'))
      return
    }
    setBackupCodes(result.data.backupCodes)
    setStep('backup')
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

        {step === 'loading' && (
          <div className="flex justify-center py-12">
            <LoaderCircle className="h-8 w-8 animate-spin text-white/60" />
          </div>
        )}

        {step === 'verify' && (
          <>
            <p className="text-sm text-white/80 text-center">{tAuth('mfa_setup_desc')}</p>

            {qrDataUrl && (
              <div className="bg-white p-4 rounded-lg mx-auto w-fit">
                <Image src={qrDataUrl} alt="MFA QR" width={200} height={200} unoptimized />
              </div>
            )}

            {manualKey && (
              <div className="space-y-1">
                <p className="text-xs text-white/60">{tAuth('mfa_manual_key')}</p>
                <code className="block text-xs font-mono bg-white/5 border border-white/10 rounded px-3 py-2 break-all">
                  {manualKey}
                </code>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="code" className="text-sm font-medium">
                  {tAuth('mfa_code')}
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={tAuth('mfa_code_placeholder')}
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              {error && <p className="text-sm text-red-400 text-center">{error}</p>}

              <button
                type="submit"
                disabled={busy || code.length !== 6}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? (
                  <LoaderCircle className="text-white/80 animate-spin" />
                ) : (
                  tAuth('mfa_verify')
                )}
              </button>
            </form>
          </>
        )}

        {step === 'backup' && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-green-400 text-center">
              ✓ {tAuth('mfa_enrolled')}
            </p>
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
                    <Check className="size-3" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3" /> Copy all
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
