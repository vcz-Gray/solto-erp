'use client';

import { useState, useEffect, useCallback } from 'react';
import { getECVUploadHistory } from '@/actions/po';
import type { ECVUpload } from '@solto/shared';
import { Badge, Button, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

export default function ECVPage() {
    const [history, setHistory] = useState<ECVUpload[]>([]);
    const [loading, setLoading] = useState(true);

    const loadHistory = useCallback(async () => {
        setLoading(true);
        const result = await getECVUploadHistory();
        if (result.success && result.data) setHistory(result.data);
        setLoading(false);
    }, []);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const columns: ColumnDef<ECVUpload, unknown>[] = [
        { accessorKey: 'file_name', header: '파일명' },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => {
                const s = row.original.status;
                if (s === 'PARSED') return <Badge variant="default">완료</Badge>;
                if (s === 'FAILED') return <Badge variant="destructive">실패</Badge>;
                return <Badge variant="secondary">{s}</Badge>;
            },
        },
        {
            accessorKey: 'error_message',
            header: '오류',
            cell: ({ row }) => row.original.error_message || '-',
        },
        {
            accessorKey: 'created_at',
            header: '업로드일',
            cell: ({ row }) =>
                row.original.created_at
                    ? new Date(row.original.created_at).toLocaleDateString('ko-KR')
                    : '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">ECV 파일 관리</h1>
                <Button onClick={loadHistory} variant="outline" disabled={loading}>
                    새로고침
                </Button>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {history.length}건</span>
                <span className="text-red-600">
                    실패: {history.filter((h) => h.status === 'FAILED').length}건
                </span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={history}
                    loading={loading}
                    emptyMessage="ECV 업로드 이력이 없습니다"
                    getRowClassName={(row) => (row.status === 'FAILED' ? 'bg-red-50' : '')}
                />
            </div>
        </div>
    );
}
