'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    getConfirmationQueue,
    approveMatch,
    rejectMatch,
    batchApproveMatches,
    type ConfirmationQueueItem,
} from '@/actions/normalization';
import { Badge, Button, VirtualDataTable } from '@solto/ui';
import { CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';

function confidenceBadge(c: number) {
    if (c >= 0.85) return <Badge variant="default">{(c * 100).toFixed(0)}%</Badge>;
    if (c >= 0.7) return <Badge variant="secondary">{(c * 100).toFixed(0)}%</Badge>;
    return <Badge variant="destructive">{(c * 100).toFixed(0)}%</Badge>;
}

export default function QueuePage() {
    const [items, setItems] = useState<ConfirmationQueueItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [rejectTarget, setRejectTarget] = useState<ConfirmationQueueItem | null>(null);
    const [batchLoading, setBatchLoading] = useState(false);

    const fetchQueue = useCallback(async () => {
        setLoading(true);
        const result = await getConfirmationQueue(1, 500);
        if (result.success) {
            setItems(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchQueue();
    }, [fetchQueue]);

    async function handleApprove(aliasId: string) {
        const result = await approveMatch(aliasId);
        if (result.success) {
            toast.success('매칭이 승인되었습니다');
            fetchQueue();
        } else {
            toast.error(result.message);
        }
    }

    async function handleReject() {
        if (!rejectTarget) return;
        const result = await rejectMatch(rejectTarget.alias_id);
        if (result.success) {
            toast.success('매칭이 거부되었습니다');
            fetchQueue();
        } else {
            toast.error(result.message);
        }
        setRejectTarget(null);
    }

    async function handleBatchApprove() {
        if (selected.size === 0) return;
        setBatchLoading(true);
        const result = await batchApproveMatches(Array.from(selected));
        setBatchLoading(false);
        if (result.success) {
            toast.success(`${result.data.approved}건 일괄 승인 완료`);
            setSelected(new Set());
            fetchQueue();
        } else {
            toast.error(result.message);
        }
    }

    function toggleSelect(id: string) {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    const columns: ColumnDef<ConfirmationQueueItem, unknown>[] = [
        {
            id: 'select',
            header: () => (
                <input
                    type="checkbox"
                    checked={items.length > 0 && selected.size === items.length}
                    onChange={() => {
                        if (selected.size === items.length) setSelected(new Set());
                        else setSelected(new Set(items.map((i) => i.alias_id)));
                    }}
                />
            ),
            cell: ({ row }) => (
                <input
                    type="checkbox"
                    checked={selected.has(row.original.alias_id)}
                    onChange={() => toggleSelect(row.original.alias_id)}
                />
            ),
            enableSorting: false,
        },
        {
            accessorKey: 'alias_name',
            header: '원본 Description',
            cell: ({ row }) => (
                <span className="max-w-[200px] truncate block" title={row.original.alias_name}>
                    {row.original.alias_name}
                </span>
            ),
        },
        { accessorKey: 'product_name', header: '매칭 제품' },
        {
            accessorKey: 'internal_code',
            header: '내부코드',
            cell: ({ row }) => (
                <span className="font-mono text-xs">{row.original.internal_code}</span>
            ),
        },
        {
            accessorKey: 'confidence',
            header: 'Confidence',
            cell: ({ row }) => confidenceBadge(row.original.confidence),
        },
        {
            accessorKey: 'created_at',
            header: '등록일',
            cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString('ko-KR'),
        },
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleApprove(row.original.alias_id)}
                    >
                        <CheckCircle2 className="mr-1 size-3.5 text-green-600" />
                        승인
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setRejectTarget(row.original)}>
                        <XCircle className="mr-1 size-3.5 text-destructive" />
                        거부
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h1 className="text-lg font-semibold">매칭 확인 큐</h1>
                    <Badge variant="secondary">미확인 {total}건</Badge>
                </div>
                {selected.size > 0 && (
                    <Button size="sm" onClick={handleBatchApprove} disabled={batchLoading}>
                        <CheckCircle2 className="mr-1 size-4" />
                        선택 일괄 승인 ({selected.size})
                    </Button>
                )}
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={items}
                    loading={loading}
                    emptyMessage="확인 대기 중인 매칭이 없습니다"
                />
            </div>
            <ConfirmDialog
                open={!!rejectTarget}
                onOpenChange={(v) => {
                    if (!v) setRejectTarget(null);
                }}
                title="매칭 거부"
                description={`"${rejectTarget?.alias_name}" → "${rejectTarget?.product_name}" 매칭을 거부하시겠습니까?`}
                variant="destructive"
                confirmText="거부"
                onConfirm={handleReject}
            />
        </div>
    );
}
