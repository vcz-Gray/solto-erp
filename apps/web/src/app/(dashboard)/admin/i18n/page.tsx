import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { getT } from '@/i18n/use-t';
import { I18nAdminClient } from '@/app/(dashboard)/admin/i18n/i18n-admin-client'
import type { Database } from '@solto/supabase/types'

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
        <p className="text-danger font-medium">403 — admin only</p>
      </div>
    )
  }

  // 전체 로드 — Supabase REST 1000건 한도 우회 위해 1000행씩 페이징
  const allTerms: Database['public']['Tables']['i18n_terms']['Row'][] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from('i18n_terms')
      .select('*')
      .order('term_key')
      .range(from, from + PAGE - 1)
    if (error) throw error
    if (!data || data.length === 0) break
    allTerms.push(...data)
    if (data.length < PAGE) break
  }
  const terms = allTerms
  const namespaces = Array.from(new Set(allTerms.map((r) => r.namespace))).sort()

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
