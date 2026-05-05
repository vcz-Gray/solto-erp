import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { Database } from '@solto/supabase/types'
import { getT } from '@/i18n/use-t';
import { UsersAdminClient } from '@/app/(dashboard)/admin/users/users-admin-client'

type UserRow = Database['public']['Tables']['user_profiles']['Row']

export default async function AdminUsersPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 서비스 롤로 RLS 우회 (admin 가드는 actions에서 검증)
  const admin = createServiceRoleClient()
  const { data: me } = await admin
    .from('user_profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single()

  if (!me?.is_active || me.role !== 'admin') {
    return (
      <div className="p-6">
        <p className="text-danger font-medium">403 Forbidden — Admin role required.</p>
      </div>
    )
  }

  const [{ data: users }, { data: settings }, { data: deptList }] = await Promise.all([
    admin
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .returns<UserRow[]>(),
    admin
      .from('system_settings')
      .select('key, value')
      .in('key', ['mfa.required_for_all', 'mfa.required_for_roles']),
    admin
      .from('departments')
      .select('id, name, name_en, location')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ])

  const requiredForAll =
    (settings?.find((s) => s.key === 'mfa.required_for_all')?.value as { enabled?: boolean })
      ?.enabled ?? false
  const requiredRoles =
    (settings?.find((s) => s.key === 'mfa.required_for_roles')?.value as { roles?: string[] })
      ?.roles ?? []

  const t = await getT('user_mgmt')

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'User Management')}</h1>
      <UsersAdminClient
        users={users ?? []}
        departments={deptList ?? []}
        systemMfa={{ requiredForAll, requiredRoles }}
      />
    </div>
  )
}
