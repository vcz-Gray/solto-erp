'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useLocale } from 'next-intl';
import { useT } from '@/i18n/use-t';
import { registerUser } from '@/actions/auth'
import { LanguageSwitcher } from '@/components/language-switcher'

type SupportedLocale = 'en' | 'ko' | 'vi' | 'zh_cn'

export default function RegisterPage() {
  const router = useRouter()
  const tAuth = useT('auth')
  const tCommon = useT('common')
  const currentLocale = useLocale() as SupportedLocale

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError(tAuth('password_mismatch', 'Passwords do not match'))
      return
    }
    if (password.length < 8) {
      setError(tAuth('password_min_8', 'Password must be at least 8 characters'))
      return
    }

    setLoading(true)
    const result = await registerUser({
      email,
      password,
      displayName: displayName.trim() || email.split('@')[0]!,
      locale: currentLocale,
    })

    if (!result.success) {
      setError(result.error.message)
      setLoading(false)
      return
    }

    router.push('/pending')
  }

  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      {/* 우측 상단 언어 전환 */}
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm space-y-6 p-6 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center justify-center space-y-6">
          <img src="/images/logo.png" alt="Solto ERP Logo" className="mx-auto h-24 w-auto" />
          <p className="text-sm text-white/80">{tAuth('sign_up', 'Sign Up')}</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="displayName" className="text-sm font-medium">{tAuth('name', 'Name')}</label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={tAuth('name_placeholder', 'John Doe')}
              className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">{tAuth('email', 'Email')}</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tAuth('email_placeholder', 'name@solto.biz')}
              required
              className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">{tAuth('password', 'Password')}</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ characters"
              required
              minLength={8}
              className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="confirmPassword" className="text-sm font-medium">{tAuth('password_confirm', 'Confirm Password')}</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            {loading ? tCommon('loading', 'Loading...') : tAuth('sign_up', 'Sign Up')}
          </button>
        </form>

        <p className="text-center text-sm text-white/80">
          {tAuth('has_account', 'Already have an account?')}{' '}
          <Link href="/login" className="font-bold text-blue-500 hover:underline">
            {tAuth('sign_in', 'Sign In')}
          </Link>
        </p>
      </div>
    </main>
  )
}
