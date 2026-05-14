import { redirect } from 'next/navigation';
import { Sidebar } from '@/app/(dashboard)/sidebar';
import { Header } from '@/app/(dashboard)/header';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Database } from '@solto/supabase';
import { getDevAuthRole, isDevAuthBypassEnabled } from '@/lib/dev-auth';

/**
 * Dashboard Layout
 * 사이드바 = 업무 프로세스 메뉴 (8단계 플로우)
 * 헤더 = 개인/유틸리티 메뉴
 *
 * i18n: root layout의 NextIntlClientProvider가 처리. locale은
 *       i18n/request.ts에서 user_profiles.locale 또는 쿠키 → default(en)으로 결정.
 *
 * 인증: 미들웨어가 1차 게이트, 여기서는 미들웨어 우회 시나리오 방어 + 프로필 조회.
 *       세션이 없거나 비활성 사용자는 즉시 redirect (mock fallback 금지).
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const supabase = await createServerSupabaseClient();
    const devAuthBypass = isDevAuthBypassEnabled();
    const devRole = getDevAuthRole();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect('/login');

    type ProfileRow = Pick<
        Database['public']['Tables']['user_profiles']['Row'],
        'role' | 'display_name' | 'is_active'
    >;
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('role, display_name, is_active')
        .eq('id', user.id)
        .single<ProfileRow>();

    if (!profile?.is_active && !devAuthBypass) redirect('/pending');

    const userRole = devRole ?? profile?.role ?? 'viewer';
    const userName = profile?.display_name ?? user.email ?? 'User';

    return (
        <div className="flex h-screen overflow-hidden">
            <Sidebar userRole={userRole} userName={userName} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header userName={userName} userRole={userRole} />
                <main className="flex-1 overflow-y-auto bg-background flex flex-col">
                    <div className="flex-1 min-h-0 flex flex-col">{children}</div>
                </main>
            </div>
        </div>
    );
}
