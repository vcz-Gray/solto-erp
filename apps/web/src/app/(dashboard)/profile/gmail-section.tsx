'use client';

/**
 * Gmail 연동 섹션 — 사용자 받은편지함의 PO 메일 자동 수집
 *
 * 표시:
 *   미연동: [Gmail 연동하기] 버튼 → /api/gmail/oauth-start
 *   연동됨: 이메일 표시, 마지막 동기화 시각, [해제] 버튼
 *   에러: URL ?gmail_error=... 표시 (콜백에서 리다이렉트됨)
 */

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Mail, Unlink, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@solto/ui';
import { useT } from '@/i18n/use-t';
import { getGmailConnectionStatus, disconnectGmail } from '@/actions/profile';

export function GmailSection() {
    const t = useT('profile');
    const sp = useSearchParams();
    const router = useRouter();
    const qc = useQueryClient();

    // 콜백 결과 토스트
    useEffect(() => {
        const ok = sp.get('gmail');
        const err = sp.get('gmail_error');
        if (ok === 'connected') {
            toast.success(t('gmail_connected', 'Gmail connected.'));
            router.replace('/profile?tab=gmail');
        } else if (err) {
            toast.error(t('gmail_failed', 'Gmail connection failed: ') + err);
            router.replace('/profile?tab=gmail');
        }
    }, [sp]);

    const { data: status, isLoading } = useQuery({
        queryKey: ['gmail-connection-status'],
        queryFn: async () => {
            const r = await getGmailConnectionStatus();
            if (!r.success) return { connected: false };
            return r.data;
        },
    });

    const disconnectMutation = useMutation({
        mutationFn: async () => {
            const r = await disconnectGmail();
            if (!r.success) throw new Error(r.error.message);
        },
        onSuccess: () => {
            toast.success(t('gmail_disconnected', 'Gmail disconnected.'));
            qc.invalidateQueries({ queryKey: ['gmail-connection-status'] });
        },
        onError: (e: Error) => toast.error(e.message),
    });

    return (
        <div className="space-y-4">
            <div>
                <h3 className="text-lg font-semibold">{t('gmail_title', 'Gmail Integration')}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                    {t(
                        'gmail_intro',
                        'Connect your G Suite Gmail to automatically pull PO emails into the system. We only read emails matching PO keywords; we never send on your behalf.',
                    )}
                </p>
            </div>

            {isLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> {t('loading', 'Loading...')}
                </div>
            ) : status?.connected ? (
                <div className="rounded-lg border border border-success bg-success-soft p-4 space-y-3">
                    <div className="flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <p className="text-sm font-medium">
                                {t('gmail_status_connected', 'Connected')}
                            </p>
                            <p className="text-sm font-mono text-muted-foreground">
                                {status.gmail_email}
                            </p>
                            {status.last_synced_at && (
                                <p className="text-xs text-muted-foreground mt-1">
                                    {t('gmail_last_sync', 'Last sync')}:{' '}
                                    {new Date(status.last_synced_at).toLocaleString()}
                                </p>
                            )}
                            {status.failed_count != null && status.failed_count > 0 && (
                                <p className="text-xs text-danger mt-1 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    {t('gmail_recent_failures', 'Recent failures')}:{' '}
                                    {status.failed_count}
                                </p>
                            )}
                        </div>
                    </div>
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={() => {
                            if (
                                confirm(
                                    t('gmail_confirm_disconnect', 'Disconnect Gmail? PO sync will stop.'),
                                )
                            ) {
                                disconnectMutation.mutate();
                            }
                        }}
                        disabled={disconnectMutation.isPending}
                    >
                        <Unlink />
                        {t('gmail_disconnect', 'Disconnect')}
                    </Button>
                </div>
            ) : (
                <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
                    <p className="text-sm text-muted-foreground">
                        {t('gmail_not_connected', 'Not connected.')}
                    </p>
                    <Button asChild>
                        <a href="/api/gmail/oauth-start">
                            <Mail />
                            {t('gmail_connect_now', 'Connect Gmail')}
                        </a>
                    </Button>
                </div>
            )}

            <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
                <p>
                    <strong>{t('gmail_scopes_title', 'Permissions')}:</strong>{' '}
                    {t('gmail_scopes', 'gmail.readonly + gmail.modify (label processed messages).')}
                </p>
                <p>
                    {t(
                        'gmail_security',
                        'Tokens are encrypted at rest and only the owner + scheduled sync can use them.',
                    )}
                </p>
            </div>
        </div>
    );
}
