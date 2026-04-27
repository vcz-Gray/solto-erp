'use client'

import { useState } from 'react'
import { useT } from '@/i18n/use-t';
import { LoaderCircle, Check } from 'lucide-react'
import { changePassword } from '@/actions/profile'

export function ChangePasswordForm() {
  const tAuth = useT('auth')
  const tProfile = useT('profile')
  const tCommon = useT('common')

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (next !== confirm) {
      setError(tAuth('password_mismatch', 'Passwords do not match'))
      return
    }
    if (next.length < 8) {
      setError(tAuth('password_min_8', 'Password must be at least 8 characters'))
      return
    }
    setBusy(true)
    const result = await changePassword(current, next)
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    setSaved(true)
    setCurrent('')
    setNext('')
    setConfirm('')
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-md">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">{tAuth('current_password', 'Current Password')}</label>
        <input
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
          className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">{tAuth('new_password', 'New Password')}</label>
        <input
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          required
          minLength={8}
          className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">{tAuth('password_confirm', 'Confirm Password')}</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : tCommon('save', 'Save')}
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-sm text-green-600">
            <Check className="h-4 w-4" />
            {tProfile('save_success', 'Profile updated')}
          </span>
        )}
      </div>
    </form>
  )
}
