'use client'

import { useState } from 'react'
import { useT } from '@/i18n/use-t';
import type { Database } from '@solto/supabase/types'
import { LoaderCircle, Check } from 'lucide-react'
import { updateProfile } from '@/actions/profile'

type Profile = Database['public']['Tables']['user_profiles']['Row']

const TIMEZONES = ['Asia/Seoul', 'Asia/Ho_Chi_Minh', 'Asia/Shanghai', 'UTC']

export function BasicInfoForm({ profile }: { profile: Profile }) {
  const t = useT('profile')
  const tCommon = useT('common')

  const [displayName, setDisplayName] = useState(profile.display_name ?? '')
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [jobTitle, setJobTitle] = useState(profile.job_title ?? '')
  const [timezone, setTimezone] = useState(profile.timezone ?? 'Asia/Seoul')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await updateProfile({
      displayName,
      phone: phone || null,
      jobTitle: jobTitle || null,
      timezone,
    })
    setBusy(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label={t('email', 'Email')} hint={t('email_immutable', 'Email cannot be changed')}>
          <input
            type="email"
            value={profile.email}
            disabled
            className="flex h-10 w-full rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          />
        </Field>

        <Field label={t('name', 'Name')}>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>

        <Field label={t('phone', 'Phone')}>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+82 10-..."
            className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>

        <Field label={t('job_title', 'Job Title')}>
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>

        <Field label={t('role', 'Role')}>
          <input
            type="text"
            value={profile.role ?? ''}
            disabled
            className="flex h-10 w-full rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          />
        </Field>

        <Field label={t('timezone', 'Timezone')}>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </Field>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="inline-flex items-center gap-1 text-sm text-green-600">
            <Check className="h-4 w-4" />
            {t('save_success', 'Profile updated')}
          </span>
        )}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : tCommon('save', 'Save')}
        </button>
      </div>
    </form>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
