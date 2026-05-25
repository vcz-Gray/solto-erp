'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, PageHeader } from '@solto/ui';
import { formatDateTime } from '@solto/shared';
import { useT } from '@/i18n/use-t';
import { createPoDraftFromEmail, getInboxEmailDetail } from '@/actions/email-inbox';

export default function InboxEmailDetailPage() {
    const t = useT('po');
    const params = useParams<{ email_id: string }>();
    const router = useRouter();
    const qc = useQueryClient();
    const emailId = params.email_id;

    const { data, isLoading } = useQuery({
        queryKey: ['po-inbox-detail', emailId],
        queryFn: async () => {
            const result = await getInboxEmailDetail({ email_id: emailId });
            if (!result.success) throw new Error(result.error.message);
            return result.data;
        },
    });

    const reflectMutation = useMutation({
        mutationFn: async () => {
            const result = await createPoDraftFromEmail({ email_id: emailId });
            if (!result.success) throw new Error(result.error.message);
            return result.data;
        },
        onSuccess: (result) => {
            qc.invalidateQueries({ queryKey: ['po-inbox'] });
            qc.invalidateQueries({ queryKey: ['po-inbox-detail', emailId] });
            qc.invalidateQueries({ queryKey: ['po-files'] });

            if (result.duplicate_warnings.length > 0) {
                toast.warning(result.duplicate_warnings.join(' / '));
            }

            if (result.created_po_file_ids.length === 1 && result.reused_po_file_ids.length === 0) {
                router.push(`/po/parse/${result.created_po_file_ids[0]}`);
                return;
            }

            toast.success(
                `생성 ${result.created_po_file_ids.length}건, 재사용 ${result.reused_po_file_ids.length}건`,
            );
        },
        onError: (error: Error) => toast.error(error.message),
    });

    if (isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin" />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="p-6 text-center text-muted-foreground">
                {t('mail_not_found', 'Email not found.')}
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={data.subject ?? '(no subject)'}
                actions={
                    <>
                        <Button variant="secondary" asChild>
                            <Link href="/po/inbox">
                                <ArrowLeft /> {t('mailbox_back', '메일함으로')}
                            </Link>
                        </Button>
                        <Button onClick={() => reflectMutation.mutate()} disabled={reflectMutation.isPending}>
                            {reflectMutation.isPending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                            {t('mail_reflect_po', 'PO 반영')}
                        </Button>
                    </>
                }
            />

            <section className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
                <div className="space-y-4">
                    <div className="card-elevated p-4 space-y-3">
                        <div className="grid gap-3 md:grid-cols-2">
                            <div>
                                <p className="text-xs text-muted-foreground">From</p>
                                <p className="text-sm">{data.from_address ?? '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Received</p>
                                <p className="text-sm">
                                    {data.received_at ? formatDateTime(data.received_at) : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">To</p>
                                <p className="text-sm break-words">{data.to_addresses.join(', ') || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">CC</p>
                                <p className="text-sm break-words">{data.cc_addresses.join(', ') || '-'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="card-elevated p-4 space-y-3">
                        <div>
                            <p className="text-xs text-muted-foreground mb-2">Body preview</p>
                            <p className="text-sm whitespace-pre-wrap">{data.body_preview ?? '-'}</p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground mb-2">Full body</p>
                            <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-sm">
                                {data.body_text ?? data.body_preview ?? '(empty body)'}
                            </pre>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="card-elevated p-4 space-y-3">
                        <h2 className="text-sm font-semibold">Attachments</h2>
                        {data.attachments.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No attachments</p>
                        ) : (
                            <ul className="space-y-2">
                                {data.attachments.map((attachment) => (
                                    <li key={attachment.attachment_id} className="rounded-md border p-3 text-sm">
                                        <div className="font-medium">{attachment.filename ?? '(unnamed attachment)'}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {attachment.mime_type ?? 'unknown type'}
                                            {attachment.file_size ? ` · ${attachment.file_size.toLocaleString()} bytes` : ''}
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            {attachment.created_po_file_id
                                                ? `Linked draft: ${attachment.created_po_file_id}`
                                                : attachment.is_po_candidate
                                                  ? 'PO candidate attachment'
                                                  : 'Stored for reference'}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="card-elevated p-4 space-y-3">
                        <h2 className="text-sm font-semibold">Linked PO drafts</h2>
                        {data.linked_po_files.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No linked drafts yet</p>
                        ) : (
                            <ul className="space-y-2">
                                {data.linked_po_files.map((poFile) => (
                                    <li key={poFile.po_file_id} className="rounded-md border p-3 text-sm">
                                        <div className="flex items-center justify-between gap-3">
                                            <div>
                                                <div className="font-medium">{poFile.original_filename}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {poFile.status ?? 'PENDING'}
                                                    {poFile.created_at ? ` · ${formatDateTime(poFile.created_at)}` : ''}
                                                </div>
                                            </div>
                                            <Button variant="secondary" size="sm" asChild>
                                                <Link href={`/po/parse/${poFile.po_file_id}`}>열기</Link>
                                            </Button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}
