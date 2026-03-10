'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import { Badge } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';

interface SendLog {
    id: string;
    report_type: string;
    recipients: string[];
    sent_at: string;
    status: string;
    format: string;
    sent_by_name: string | null;
}

const columns: ColumnDef<SendLog>[] = [
    {
        accessorKey: 'sent_at',
        header: '발송일시',
        cell: ({ row }) => (
            <span className="text-xs">
                {new Date(row.original.sent_at).toLocaleString('ko-KR')}
            </span>
        ),
    },
    {
        accessorKey: 'report_type',
        header: '유형',
        cell: ({ row }) => <Badge variant="outline">{row.original.report_type}</Badge>,
    },
    {
        accessorKey: 'format',
        header: '형식',
        cell: ({ row }) => <Badge variant="secondary">{row.original.format}</Badge>,
    },
    {
        accessorKey: 'recipients',
        header: '수신자',
        cell: ({ row }) => (
            <span className="text-xs">{row.original.recipients.join(', ') || '-'}</span>
        ),
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => (
            <Badge variant={row.original.status === 'SENT' ? 'default' : 'destructive'}>
                {row.original.status}
            </Badge>
        ),
    },
];

export default function ReportHistoryPage() {
    const [logs, setLogs] = useState<SendLog[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('daily_reports')
            .select('id, report_type, recipients, sent_at, status, format, created_by')
            .not('sent_at', 'is', null)
            .order('sent_at', { ascending: false })
            .limit(50)
            .then(({ data }) => {
                setLogs(
                    (data || []).map((r) => ({
                        id: r.id,
                        report_type: r.report_type || 'DAILY',
                        recipients: (r.recipients || []) as string[],
                        sent_at: r.sent_at || '',
                        status: r.status || 'SENT',
                        format: r.format || 'PDF',
                        sent_by_name: null,
                    })),
                );
                setLoading(false);
            });
    }, []);

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">리포트 발송 이력</h1>
            <DataTable
                columns={columns}
                data={logs}
                loading={loading}
                emptyMessage="발송 이력이 없습니다"
                pageSize={50}
            />
        </div>
    );
}
