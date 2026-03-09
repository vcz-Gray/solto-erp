import './globals.css';
import type { Metadata } from 'next';
import { AppSidebar } from '@/components/app-sidebar';

export const metadata: Metadata = {
    title: '솔토 ERP',
    description: '솔토 산업 통합 ERP 시스템',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="ko">
            <body className="flex h-screen overflow-hidden bg-gray-50">
                <AppSidebar />
                <main className="flex-1 overflow-auto">{children}</main>
            </body>
        </html>
    );
}
