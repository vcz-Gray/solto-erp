'use client'

/**
 * Gmail 동기화 버튼 — 본인 받은편지함에서 PO 메일 가져오기
 * 미연동 시: 프로필 메뉴 안내 + [연동하기] 링크
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Link from 'next/link'
import { Mail, Loader2, Settings } from 'lucide-react'
import { Button } from '@solto/ui'
import { triggerGmailSync } from '@/actions/po'
import { getGmailConnectionStatus } from '@/actions/profile'
import { useT } from '@/i18n/use-t'

export function GmailSyncButton() {
  const t = useT('po')
  const qc = useQueryClient()

  const { data: status } = useQuery({
    queryKey: ['gmail-connection-status'],
    queryFn: async () => {
      const r = await getGmailConnectionStatus()
      if (!r.success) return { connected: false }
      return r.data
    },
    staleTime: 60_000,
  })

  const syncMutation = useMutation({
    mutationFn: async () => {
      const r = await triggerGmailSync({})
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: (data) => {
      const n = data?.synced_count ?? 0
      if (n === 0) toast.info(t('sync_none', 'No new PO emails.'))
      else toast.success(t('sync_done', `Imported ${n} PO email(s).`))
      qc.invalidateQueries({ queryKey: ['po-files'] })
      qc.invalidateQueries({ queryKey: ['po-counts'] })
      qc.invalidateQueries({ queryKey: ['po-inbox'] })
      qc.invalidateQueries({ queryKey: ['po-email-detail'] })
      qc.invalidateQueries({ queryKey: ['po-inbox-detail'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const isLoading = syncMutation.isPending

  if (!status?.connected) {
    return (
      <Button variant="secondary" asChild title={t('gmail_setup_hint', 'Connect Gmail in profile to sync POs')}>
        <Link href="/profile?tab=gmail">
          <Settings />
          {t('gmail_setup', 'Connect Gmail')}
        </Link>
      </Button>
    )
  }

  return (
    <Button
      variant="secondary"
      type="button"
      onClick={() => syncMutation.mutate()}
      disabled={isLoading}
      title={status.gmail_email}
    >
      {isLoading ? <Loader2 className="animate-spin" /> : <Mail />}
      {isLoading ? t('syncing', 'Syncing...') : t('sync_gmail', 'Sync Gmail')}
    </Button>
  )
}
