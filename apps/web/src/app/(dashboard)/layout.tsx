import { redirect } from 'next/navigation';
import { Sidebar } from '@/app/(dashboard)/sidebar';
import { Header } from '@/app/(dashboard)/header';
import { getUserContext } from '@/lib/rbac';

/**
 * Dashboard Layout
 *
 * 인증/프로필 조회는 getUserContext() (React.cache) 로 위임.
 * 같은 request 의 i18n/request.ts + Server Action 과 fetch 공유 → 1 round-trip.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    let ctx;
    try {
        ctx = await getUserContext();
    } catch (e) {
        const code = (e as { code?: string })?.code;
        if (code === 'UNAUTHENTICATED') redirect('/login');
        if (code === 'INACTIVE_USER') redirect('/pending');
        throw e;
    }

    const userRole = ctx.role;
    const userName = ctx.displayName ?? ctx.email ?? 'User';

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
