import type { Metadata } from 'next'
import '@solto/ui/globals.css'

export const metadata: Metadata = {
  title: '솔토 ERP',
  description: '솔토 인더스트리스 통합 ERP 시스템',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
