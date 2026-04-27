import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { getT } from '@/i18n/use-t';
import { I18nAdminClient } from './i18n-admin-client'

export default async function I18nAdminPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createServiceRoleClient()
  const { data: me } = await admin
    .from('user_profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .single()
  if (!me?.is_active || me.role !== 'admin') {
    return (
      <div className="p-6">
        <p className="text-red-600 font-medium">403 — admin only</p>
      </div>
    )
  }

  const [{ data: terms }, { data: nsRows }] = await Promise.all([
    admin.from('i18n_terms').select('*').order('term_key').limit(2000),
    admin.from('i18n_terms').select('namespace'),
  ])

  const namespaces = Array.from(new Set((nsRows ?? []).map((r) => r.namespace))).sort()

  const t = await getT('i18n_admin')

  return (
    <div className="p-6 space-y-6">
      <I18nAdminClient
        initialTerms={terms ?? []}
        namespaces={namespaces}
        labels={{
          title: t('title', 'Language Management'),
          searchPlaceholder: t('search_placeholder', 'Search by key or value'),
          allNamespaces: t('all_namespaces', 'All namespaces'),
          addKey: t('add_key', 'Add key'),
          resetCache: t('reset_cache', 'Reset cache'),
          saveChanges: t('save_changes', 'Save changes'),
          deleteKey: t('delete_key', 'Delete'),
          confirmDelete: t('confirm_delete', 'Delete this key?'),
          coverage: t('coverage', 'Coverage'),
          missing: t('missing', 'missing'),
          newKeyTitle: t('new_key_title', 'Add new translation key'),
          termKey: t('term_key', 'Key'),
          namespace: t('namespace', 'Namespace'),
          description: t('description', 'Description'),
        }}
      />
    </div>
  )
}
