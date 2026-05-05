import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Database } from '@solto/supabase/types'
import { getT } from '@/i18n/use-t';
import { ProfileTabs } from '@/app/(dashboard)/profile/tabs'

type ProfileRow = Database['public']['Tables']['user_profiles']['Row']

export default async function ProfilePage() {
  const t = await getT('profile')
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single<ProfileRow>()

  if (!profile) redirect('/login')

  // 시스템 MFA 정책 조회 (필수 강제 여부 표시용)
  const { data: settings } = await supabase
    .from('system_settings')
    .select('key, value')
    .in('key', ['mfa.required_for_all', 'mfa.required_for_roles'])

  const requiredForAll = (settings?.find((s) => s.key === 'mfa.required_for_all')?.value as { enabled?: boolean })?.enabled ?? false
  const requiredRoles = (settings?.find((s) => s.key === 'mfa.required_for_roles')?.value as { roles?: string[] })?.roles ?? []
  const mfaEnforced =
    profile.mfa_required ||
    requiredForAll ||
    requiredRoles.includes(profile.role ?? '')

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">{t('title', 'My Profile')}</h1>
      <ProfileTabs profile={profile} mfaEnforced={mfaEnforced} />
    </div>
  )
}
