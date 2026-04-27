'use client'

import { useState } from 'react'
import { useT } from '@/i18n/use-t';
import type { Database } from '@solto/supabase/types'
import { LoaderCircle, Check } from 'lucide-react'
import { updateNotificationSettings } from '@/actions/profile'

type Profile = Database['public']['Tables']['user_profiles']['Row']

interface NotificationSettings {
  email?: boolean
  app?: boolean
  kakao?: boolean
}

export function NotificationsForm({ profile }: { profile: Profile }) {
  const t = useT('profile')
  const tCommon = useT('common')

  const initial = (profile.notification_settings ?? {}) as NotificationSettings
  const [emailOn, setEmailOn] = useState(initial.email ?? true)
  const [appOn, setAppOn] = useState(initial.app ?? true)
  const [kakaoOn, setKakaoOn] = useState(initial.kakao ?? false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result = await updateNotificationSettings({
      email: emailOn,
      app: appOn,
      kakao: kakaoOn,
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
      <div className="space-y-3">
        <Toggle
          label={t('notification_email', 'Email')}
          checked={emailOn}
          onChange={setEmailOn}
        />
        <Toggle
          label={t('notification_app', 'In-app')}
          checked={appOn}
          onChange={setAppOn}
        />
        <Toggle
          label={t('notification_kakao', 'KakaoTalk')}
          checked={kakaoOn}
          onChange={setKakaoOn}
          hint={!profile.phone ? 'Phone number required for KakaoTalk' : undefined}
        />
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

function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  hint?: string
}) {
  return (
    <label className="flex items-start justify-between gap-4 p-3 rounded-lg border hover:bg-muted/40 cursor-pointer">
      <div className="flex-1">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-primary' : 'bg-muted-foreground/30'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  )
}
