import { Sidebar } from './sidebar'
import { Header } from './header'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Database } from '@solto/supabase'

/**
 * Dashboard Layout
 * 사이드바 = 업무 프로세스 메뉴 (8단계 플로우)
 * 헤더 = 개인/유틸리티 메뉴 (알림, 조직도, 공지, 프로필)
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  let userRole = 'admin'
  let userName = 'Admin (목업)'

  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      type ProfileRow = Pick<
        Database['public']['Tables']['user_profiles']['Row'],
        'role' | 'display_name' | 'is_active'
      >
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('role, display_name, is_active')
        .eq('id', user.id)
        .single<ProfileRow>()

      if (profile?.is_active) {
        userRole = profile.role ?? 'viewer'
        userName = profile.display_name ?? user.email ?? 'User'
      }
    }
  } catch {
    // 인증 실패 시 mock fallback
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        userRole={userRole}
        userName={userName}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          userName={userName}
          userRole={userRole}
        />
        <main className="flex-1 overflow-y-auto bg-background">
          <div className="min-h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
