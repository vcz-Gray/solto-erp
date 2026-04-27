import Link from 'next/link'
import { getT } from '@/i18n/use-t';
import { Hourglass } from 'lucide-react'
import { LanguageSwitcher } from '@/components/language-switcher'

export default async function PendingPage() {
  const tAuth = await getT('auth')
  const tCommon = await getT('common')

  return (
    <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm space-y-6 p-6 flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-yellow-500/20">
          <Hourglass className="h-7 w-7 text-yellow-300" />
        </div>
        <h1 className="text-xl font-semibold">{tAuth('pending_title', 'Awaiting approval')}</h1>
        <p className="text-sm text-white/80 leading-relaxed">{tAuth('pending_desc', 'Your registration has been received. You will be able to sign in once an administrator approves your account.')}</p>
        <p className="text-xs text-white/60">{tAuth('pending_contact', 'Please contact your administrator if it takes too long.')}</p>
        <Link
          href="/login"
          className="inline-flex h-10 items-center justify-center rounded-md border border-white/20 bg-white/5 px-4 text-sm font-medium text-white hover:bg-white/10"
        >
          {tCommon('back', 'Back')}
        </Link>
      </div>
    </main>
  )
}
