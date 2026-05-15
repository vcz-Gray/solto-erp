import type { Metadata } from 'next';
import '@solto/ui/globals.css';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/components/providers/query-provider';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata: Metadata = {
    title: 'Solto ERP',
    description: 'Solto Industries Integrated ERP System',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const locale = await getLocale();
    const messages = await getMessages();

    return (
        <html lang={locale} suppressHydrationWarning>
            <body className="min-h-screen bg-background font-sans antialiased">
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <NuqsAdapter>
                        <QueryProvider>{children}</QueryProvider>
                        <Analytics />
                        <SpeedInsights />
                    </NuqsAdapter>
                </NextIntlClientProvider>
                <Toaster position="top-right" richColors closeButton />
            </body>
        </html>
    );
}
