import './globals.css';
import type { Metadata } from 'next';
import { Toaster } from '@solto/ui';
import { AppSidebar } from '@/components/app-sidebar';
import { AuthGuard } from '@/components/auth-guard';
import { SidebarLayout } from '@/components/sidebar-layout';
import { GlobalSearch } from '@/components/global-search';
import { NotificationCenter } from '@/components/notification-center';

export const metadata: Metadata = {
    title: '솔토 ERP',
    description: '솔토 산업 통합 ERP 시스템',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="ko">
            <body className="h-screen overflow-hidden bg-background text-foreground">
                <AuthGuard>
                    <SidebarLayout>
                        <AppSidebar />
                        {children}
                    </SidebarLayout>
                </AuthGuard>
                <GlobalSearch />
                <NotificationCenter />
                <Toaster position="top-right" richColors />
            </body>
        </html>
    );
}
