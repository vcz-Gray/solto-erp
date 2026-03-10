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
} from '@solto/ui';
import { RefreshCw } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';

interface LabelRecord {
    id: string;
    product_name: string;
    color_name: string;
    quantity: number;
    template_type: string;
    created_at: string;
    created_by_name: string | null;
    version: number;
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
                        {new Date(row.original.created_at).toLocaleDateString('ko-KR')}
                    </span>
                ),
            },
            {
                accessorKey: 'product_name',
                header: '제품명',
                cell: ({ row }) => <span className="font-medium">{row.original.product_name}</span>,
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
                        {row.original.quantity?.toLocaleString()}
                    </span>
                ),
            },
            {
                accessorKey: 'template_type',
                header: '템플릿',
                cell: ({ row }) => (
                    <Badge variant="outline">{row.original.template_type || 'SAMPLE'}</Badge>
                ),
            },
            {
                accessorKey: 'version',
                header: '버전',
                cell: ({ row }) => <>v{row.original.version || 1}</>,
            },
            {
                accessorKey: 'created_by_name',
                header: '생성자',
                cell: ({ row }) => (
                    <span className="text-xs">{row.original.created_by_name || '-'}</span>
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
                'id, product_name, color_name, quantity, template_type, created_at, created_by_name, version',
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
                version: (showRegenerate.version || 1) + 1,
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
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">라벨 이력 관리</h1>

            <DataTable
                columns={columns}
                data={labels}
                loading={loading}
                searchKey="product_name"
                searchPlaceholder="검색..."
                emptyMessage="라벨 이력이 없습니다"
                pageSize={20}
            />

            <Dialog open={!!showRegenerate} onOpenChange={() => setShowRegenerate(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>라벨 재생성</DialogTitle>
                    </DialogHeader>
                    {showRegenerate && (
                        <div className="text-sm space-y-2">
                            <p>제품: {showRegenerate.product_name}</p>
                            <p>칼라: {showRegenerate.color_name}</p>
                            <p>현재 버전: v{showRegenerate.version || 1}</p>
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
