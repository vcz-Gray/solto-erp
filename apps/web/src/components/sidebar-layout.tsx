'use client';

import { usePathname } from 'next/navigation';
import { SidebarProvider, SidebarInset, SidebarTrigger, Separator } from '@solto/ui';
import { BreadcrumbNav } from '@/components/breadcrumb-nav';
import { NotificationCenter } from '@/components/notification-center';

const AUTH_PATHS = ['/login', '/register', '/pending'];

export function SidebarLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));

    // 인증 페이지에서는 사이드바 없이 렌더링
    if (isAuthPage) {
        return <>{children}</>;
    }

    // children[0] = AppSidebar, children[1] = page content
    const childArray = Array.isArray(children) ? children : [children];
    const sidebar = childArray[0];
    const content = childArray.slice(1);

    return (
        <SidebarProvider className="h-screen overflow-hidden">
            {sidebar}
            <SidebarInset className="flex flex-col h-full min-h-0 overflow-hidden">
                <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
                    <SidebarTrigger className="-ml-1" />
                    <Separator orientation="vertical" className="mr-2 h-4" />
                    <BreadcrumbNav />
                    <div className="ml-auto">
                        <NotificationCenter />
                    </div>
                </header>
                <div className="flex-1 min-h-0 overflow-auto p-4">{content}</div>
            </SidebarInset>
        </SidebarProvider>
    );
}
