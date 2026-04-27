'use client'

import { useState } from 'react'
import { useT } from '@/i18n/use-t';
import type { Database } from '@solto/supabase/types'
import { User, Bell, Lock, ShieldCheck } from 'lucide-react'
import { BasicInfoForm } from './basic-info-form'
import { NotificationsForm } from './notifications-form'
import { ChangePasswordForm } from './change-password-form'
import { MfaSection } from './mfa-section'

type Profile = Database['public']['Tables']['user_profiles']['Row']

interface ProfileTabsProps {
  profile: Profile
  mfaEnforced: boolean
}

type Tab = 'basic' | 'notifications' | 'password' | 'mfa'

export function ProfileTabs({ profile, mfaEnforced }: ProfileTabsProps) {
  const t = useT('profile')
  const [tab, setTab] = useState<Tab>('basic')

  const tabs: { key: Tab; label: string; icon: typeof User }[] = [
    { key: 'basic', label: t('basic_info', 'Basic Info'), icon: User },
    { key: 'notifications', label: t('notifications', 'Notifications'), icon: Bell },
    { key: 'password', label: t('change_password', 'Change Password'), icon: Lock },
    { key: 'mfa', label: t('two_factor', 'Two-Factor Authentication'), icon: ShieldCheck },
  ]

  return (
    <div className="space-y-6">
      <div className="flex gap-1 border-b">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = tab === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${
                active
                  ? 'border-primary text-foreground font-medium'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          )
        })}
      </div>

      <div className="bg-card border rounded-xl p-6">
        {tab === 'basic' && <BasicInfoForm profile={profile} />}
        {tab === 'notifications' && <NotificationsForm profile={profile} />}
        {tab === 'password' && <ChangePasswordForm />}
        {tab === 'mfa' && <MfaSection profile={profile} mfaEnforced={mfaEnforced} />}
      </div>
    </div>
  )
}
