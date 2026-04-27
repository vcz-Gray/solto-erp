'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useT } from '@/i18n/use-t';
import { LoaderCircle, KeyRound, CheckCircle2 } from 'lucide-react'
import { updatePassword } from '@/actions/auth'
import { LanguageSwitcher } from '@/components/language-switcher'

export default function ResetPasswordPage() {
  const router = useRouter()
  const tAuth = useT('auth')
  const tCommon = useT('common')

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError(tAuth('password_mismatch', 'Passwords do not match'))
      return
    }
    if (password.length < 8) {
      setError(tAuth('password_min_8', 'Password must be at least 8 characters'))
      return
    }

    setLoading(true)
    const result = await updatePassword(password)
    setLoading(false)

    if (!result.success) {
      setError(result.error.message)
      return
    }
    setDone(true)
    setTimeout(() => router.push('/login'), 2000)
  }

  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm space-y-6 p-6 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center justify-center space-y-6">
          <img src="/images/logo.png" alt="Solto ERP Logo" className="mx-auto h-24 w-auto" />
          <h2 className="text-lg font-semibold">{tAuth('reset_password', 'Reset Password')}</h2>
        </div>

        {done ? (
          <div className="text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-400" />
            <p className="text-sm text-white/80">{tCommon('save', 'Save')} ✓</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">{tAuth('new_password', 'New Password')}</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="confirm" className="text-sm font-medium">{tAuth('password_confirm', 'Confirm Password')}</label>
              <input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle className="text-white/80 animate-spin" />
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <KeyRound className="size-4" />
                  <span>{tAuth('reset_password', 'Reset Password')}</span>
                </div>
              )}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-white/80">
          <Link href="/login" className="text-blue-400 hover:underline">
            ← {tCommon('back', 'Back')}
          </Link>
        </p>
      </div>
    </main>
  )
}
