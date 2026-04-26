'use client'

/**
 * MFA 검증 페이지 (로그인 직후)
 * 이미 mfa_enabled=true 인 사용자가 6자리 코드(또는 백업 코드)를 입력해야 진입.
 */

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { LoaderCircle, ShieldCheck } from 'lucide-react'
import { verifyMfaCode } from '@/actions/mfa'
import { signOut } from '@/actions/auth'
import { LanguageSwitcher } from '@/components/language-switcher'

export default function MfaVerifyPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tAuth = useTranslations('auth')

  const [code, setCode] = useState('')
  const [useBackup, setUseBackup] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await verifyMfaCode(code)
    setBusy(false)
    if (!result.success) {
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="code" className="text-sm font-medium">
              {useBackup ? tAuth('use_backup_code') : tAuth('mfa_code')}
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
              placeholder={useBackup ? 'XXXX-XXXX' : tAuth('mfa_code_placeholder')}
              required
              autoFocus
              className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-center text-lg tracking-widest font-mono ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {error && <p className="text-sm text-red-400 text-center">{error}</p>}

          <button
            type="submit"
            disabled={busy || code.length < (useBackup ? 8 : 6)}
            className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? (
              <LoaderCircle className="text-white/80 animate-spin" />
            ) : (
              tAuth('mfa_verify')
            )}
          </button>

          <div className="flex justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setUseBackup(!useBackup)
                setCode('')
                setError(null)
              }}
              className="text-blue-400 hover:underline"
            >
              {useBackup ? tAuth('mfa_code') : tAuth('use_backup_code')}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="text-white/60 hover:text-white/90"
            >
              {tAuth('logout')}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
