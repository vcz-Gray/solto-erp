import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { ApprovalsClient } from '@/app/(dashboard)/approvals/approvals-client'

export default async function ApprovalsPage() {
    const supabase = await createServerSupabaseClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    return <ApprovalsClient currentUserId={user.id} />
}
