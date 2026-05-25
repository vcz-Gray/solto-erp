'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ErpDataTable, type BulkAction, type ErpColumnDef, PageHeader, Button } from '@solto/ui';
import { MailPlus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useT } from '@/i18n/use-t';
import { formatDateTime } from '@solto/shared';
import { GmailSyncButton } from '@/components/po/gmail-sync-button';
import {
    bulkCreatePoDraftFromEmails,
    getInboxEmails,
    type InboxEmailRow,
} from '@/actions/email-inbox';

export default function PoInboxPage() {
    const t = useT('po');
    const router = useRouter();
    const qc = useQueryClient();

    const { data, isLoading, isFetching, refetch } = useQuery({
        queryKey: ['po-inbox'],
        queryFn: async () => {
            const result = await getInboxEmails({ page: 1, pageSize: 200, filter: 'all' });
            if (!result.success) throw new Error(result.error.message);
            return result.data;
        },
    });

    const bulkCreateMutation = useMutation({
        mutationFn: async (rows: InboxEmailRow[]) => {
            const result = await bulkCreatePoDraftFromEmails({ email_ids: rows.map((row) => row.email_id) });
            if (!result.success) throw new Error(result.error.message);
            return result.data;
        },
        onSuccess: (result) => {
            toast.success(
                `PO 초안 ${result.created_count}건 생성, 재사용 ${result.reused_count}건, 중복 경고 ${result.duplicate_warning_count}건, 실패 ${result.failed_count}건`,
            );
            qc.invalidateQueries({ queryKey: ['po-inbox'] });
            qc.invalidateQueries({ queryKey: ['po-files'] });
        },
        onError: (error: Error) => toast.error(error.message),
    });

    const columns: ErpColumnDef<InboxEmailRow>[] = useMemo(
        () => [
            {
                id: 'received_at',
                accessorKey: 'received_at',
                header: t('mail_received_at', 'Received'),
                cell: ({ row }) => (
                    <span className="cell-mono text-xs">
                        {row.original.received_at ? formatDateTime(row.original.received_at) : '-'}
                    </span>
                ),
                meta: { width: '140px', sticky: 'left' },
            },
            {
                id: 'from_address',
                accessorKey: 'from_address',
                header: t('mail_from', 'From'),
                cell: ({ row }) => (
                    <span className="text-xs" title={row.original.from_address ?? ''}>
                        {row.original.from_address ?? '-'}
                    </span>
                ),
                meta: { width: '220px', sticky: 'left' },
            },
            {
                id: 'subject',
                accessorKey: 'subject',
                header: t('mail_subject', 'Subject'),
                cell: ({ row }) => (
                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium" title={row.original.subject ?? ''}>
                            {row.original.subject ?? '(no subject)'}
                        </div>
                        <div className="truncate text-xs text-muted-foreground" title={row.original.body_preview ?? ''}>
                            {row.original.body_preview ?? ''}
                        </div>
                    </div>
                ),
                meta: { width: '360px' },
            },
            {
                id: 'attachment_count',
                accessorKey: 'attachment_count',
                header: t('mail_attachments', 'Attachments'),
                cell: ({ row }) => (
                    <span className="text-xs">{row.original.attachment_count}</span>
                ),
                meta: { width: '90px', align: 'center' },
            },
            {
                id: 'po_candidate',
                accessorKey: 'po_candidate',
                header: t('mail_po_candidate', 'PO candidate'),
                cell: ({ row }) => (
                    <span className={`badge-status text-xs ${row.original.po_candidate ? 'bg-info/15 text-info' : 'bg-muted text-muted-foreground'}`}>
                        {row.original.po_candidate ? 'Yes' : 'No'}
                    </span>
                ),
                meta: { width: '100px', align: 'center' },
            },
            {
                id: 'added_to_po',
                accessorKey: 'added_to_po',
                header: t('mail_added_to_po', 'PO reflected'),
                cell: ({ row }) => (
                    <span className={`badge-status text-xs ${row.original.added_to_po ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'}`}>
                        {row.original.added_to_po ? `Draft ${row.original.draft_count}` : 'Not yet'}
                    </span>
                ),
                meta: { width: '110px', align: 'center' },
            },
        ],
        [t],
    );

    const bulkActions: BulkAction<InboxEmailRow>[] = [
        {
            label: t('bulk_add_po', 'PO 추가하기'),
            icon: MailPlus,
            onClick: (rows) => bulkCreateMutation.mutate(rows),
        },
    ];

    return (
        <div className="p-6 space-y-6 flex flex-col flex-1 min-h-0">
            <PageHeader
                title={t('mailbox_title', 'PO Mailbox')}
                actions={
                    <>
                        <Button variant="secondary" asChild>
                            <Link href="/po">{t('back_to_po', 'PO 목록')}</Link>
                        </Button>
                        <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
                            <RefreshCw className={isFetching ? 'animate-spin' : ''} />
                            {t('refresh', '새로고침')}
                        </Button>
                        <GmailSyncButton />
                    </>
                }
            />

            <ErpDataTable
                isLoading={isLoading}
                fitToViewport
                data={data?.items ?? []}
                columns={columns}
                getRowId={(row) => row.email_id}
                pagination={{ pageSize: 50 }}
                enableRowSelection
                bulkActions={bulkActions}
                enableKeyboardNav
                enableCellCopy
                enableExcelExport
                excelFilename="po-inbox"
                urlSync
                onRowClick={(row) => router.push(`/po/inbox/${row.email_id}`)}
                onRowDoubleClick={(row) => router.push(`/po/inbox/${row.email_id}`)}
                searchPlaceholder={t('mail_search_placeholder', 'Search subject / sender / preview')}
                emptyState={{
                    title: t('mail_empty_title', 'No inbox emails'),
                    description: t('mail_empty_desc', 'Sync Gmail to populate the mailbox.'),
                }}
                footerExtra={
                    <p className="text-xs text-muted-foreground">
                        {t('mail_footer_note', 'Click a row to open email detail. Selected rows can be turned into PO drafts.')}
                    </p>
                }
            />
        </div>
    );
}
