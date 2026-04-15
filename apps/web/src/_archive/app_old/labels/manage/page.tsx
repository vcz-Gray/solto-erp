'use client';

import { useEffect, useState, useMemo } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Button,
    Badge,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    VirtualDataTable,
} from '@solto/ui';
import { RefreshCw } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface LabelRecord {
    id: string;
    item_name: string | null;
    color_name: string | null;
    quantity: number | null;
    label_template_id: string | null;
    created_at: string | null;
    created_by: string | null;
    status: string | null;
}

export default function LabelManagePage() {
    const [labels, setLabels] = useState<LabelRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [showRegenerate, setShowRegenerate] = useState<LabelRecord | null>(null);

    const columns: ColumnDef<LabelRecord>[] = useMemo(
        () => [
            {
                accessorKey: 'created_at',
                header: '생성일',
                cell: ({ row }) => (
                    <span className="text-xs">
                        {row.original.created_at
                            ? new Date(row.original.created_at).toLocaleDateString('ko-KR')
                            : '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'item_name',
                header: '제품명',
                cell: ({ row }) => (
                    <span className="font-medium">{row.original.item_name || '-'}</span>
                ),
            },
            {
                accessorKey: 'color_name',
                header: '칼라',
            },
            {
                accessorKey: 'quantity',
                header: '수량',
                cell: ({ row }) => (
                    <span className="text-right block">
                        {row.original.quantity?.toLocaleString() ?? '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'label_template_id',
                header: '템플릿',
                cell: ({ row }) => (
                    <Badge variant="outline">{row.original.label_template_id || '-'}</Badge>
                ),
            },
            {
                accessorKey: 'status',
                header: '상태',
                cell: ({ row }) => <>{row.original.status || '-'}</>,
            },
            {
                accessorKey: 'created_by',
                header: '생성자',
                cell: ({ row }) => (
                    <span className="text-xs">{row.original.created_by || '-'}</span>
                ),
            },
            {
                id: 'actions',
                header: '액션',
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowRegenerate(row.original)}
                    >
                        <RefreshCw className="size-3.5" />
                    </Button>
                ),
            },
        ],
        [],
    );

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('labels')
            .select(
                'id, item_name, color_name, quantity, label_template_id, created_at, created_by, status',
            )
            .order('created_at', { ascending: false })
            .limit(100)
            .then(({ data }) => {
                setLabels((data || []) as LabelRecord[]);
                setLoading(false);
            });
    }, []);

    const handleRegenerate = async () => {
        if (!showRegenerate) return;
        const supabase = createClient();
        const { error } = await supabase
            .from('labels')
            .update({
                status: 'REGENERATED',
            })
            .eq('id', showRegenerate.id);
        if (error) {
            toast.error('재생성 실패');
            return;
        }
        toast.success('라벨이 재생성되었습니다');
        setShowRegenerate(null);
    };

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-2xl font-semibold">라벨 이력 관리</h1>

            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={labels}
                    loading={loading}
                    emptyMessage="라벨 이력이 없습니다"
                />
            </div>

            <Dialog open={!!showRegenerate} onOpenChange={() => setShowRegenerate(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>라벨 재생성</DialogTitle>
                    </DialogHeader>
                    {showRegenerate && (
                        <div className="text-sm space-y-2">
                            <p>제품: {showRegenerate.item_name}</p>
                            <p>칼라: {showRegenerate.color_name}</p>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowRegenerate(null)}>
                            취소
                        </Button>
                        <Button onClick={handleRegenerate}>재생성</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
