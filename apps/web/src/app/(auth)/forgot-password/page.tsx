'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useT } from '@/i18n/use-t';
import { LoaderCircle, Mail, CheckCircle2 } from 'lucide-react'
import { requestPasswordReset } from '@/actions/auth'
import { LanguageSwitcher } from '@/components/language-switcher'

export default function ForgotPasswordPage() {
  const tAuth = useT('auth')
  const tCommon = useT('common')

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await requestPasswordReset(email)
    setSubmitted(true)
    setLoading(false)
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

        {submitted ? (
          <div className="text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-400" />
            <p className="text-sm text-white/80">{tAuth('reset_link_sent', 'If an account exists with this email, a reset link has been sent.')}</p>
            <Link
              href="/login"
              className="inline-block text-sm text-blue-400 hover:underline"
            >
              {tAuth('sign_in', 'Sign In')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle className="text-white/80 animate-spin" />
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <Mail className="size-4" />
                  <span>{tAuth('send_reset_link', 'Send reset link')}</span>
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
