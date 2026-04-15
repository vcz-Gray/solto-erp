'use client';

import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { Button, Badge, VirtualDataTable } from '@solto/ui';
import { Printer, Download, FileText, Loader2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface LabelTarget {
    id: string;
    product_name: string;
    color_name: string;
    quantity: number;
    po_number: string | null;
    season_code: string | null;
    selected: boolean;
}

export default function LabelBatchPage() {
    const [targets, setTargets] = useState<LabelTarget[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('order_lines')
            .select(
                'id, po_number, quantity, product_id, color_id, season_id, products(canonical_name), colors(canonical_name), seasons(code)',
            )
            .is('deleted_at', null)
            .in('status', ['PENDING', 'PRODUCING'])
            .gt('open_quantity', 0)
            .order('created_at', { ascending: false })
            .limit(50)
            .then(({ data }) => {
                setTargets(
                    (data || []).map((r) => {
                        const row = r as Record<string, unknown>;
                        return {
                            id: row.id as string,
                            product_name:
                                (row.products as { canonical_name: string } | null)
                                    ?.canonical_name || '-',
                            color_name:
                                (row.colors as { canonical_name: string } | null)?.canonical_name ||
                                '-',
                            quantity: row.quantity as number,
                            po_number: row.po_number as string | null,
                            season_code: (row.seasons as { code: string } | null)?.code || null,
                            selected: false,
                        };
                    }),
                );
                setLoading(false);
            });
    }, []);

    const toggleAll = (checked: boolean) => {
        setTargets((prev) => prev.map((t) => ({ ...t, selected: checked })));
    };

    const toggleOne = (id: string) => {
        setTargets((prev) => prev.map((t) => (t.id === id ? { ...t, selected: !t.selected } : t)));
    };

    const selectedCount = targets.filter((t) => t.selected).length;

    const columns: ColumnDef<LabelTarget>[] = useMemo(
        () => [
            {
                id: 'select',
                header: () => (
                    <input
                        type="checkbox"
                        checked={selectedCount === targets.length && targets.length > 0}
                        onChange={(e) => toggleAll(e.target.checked)}
                    />
                ),
                enableSorting: false,
                cell: ({ row }) => (
                    <input
                        type="checkbox"
                        checked={row.original.selected}
                        onChange={() => toggleOne(row.original.id)}
                    />
                ),
            },
            {
                accessorKey: 'po_number',
                header: 'PO',
                cell: ({ row }) => <>{row.original.po_number || '-'}</>,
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
                        {row.original.quantity.toLocaleString()}
                    </span>
                ),
            },
            {
                accessorKey: 'season_code',
                header: '시즌',
                cell: ({ row }) => (
                    <Badge variant="outline">{row.original.season_code || '-'}</Badge>
                ),
            },
        ],
        [selectedCount, targets.length],
    );

    const handleGenerate = async () => {
        if (selectedCount === 0) {
            toast.error('라벨 생성 대상을 선택하세요');
            return;
        }
        setGenerating(true);
        try {
            await new Promise((r) => setTimeout(r, 1500));
            setGeneratedUrl('/api/labels/batch-pdf');
            toast.success(`${selectedCount}건의 라벨 PDF가 생성되었습니다`);
        } catch {
            toast.error('라벨 생성 실패');
        } finally {
            setGenerating(false);
        }
    };

    const handlePrint = () => {
        if (generatedUrl) window.print();
    };

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">라벨 일괄 생성</h1>
                <div className="flex gap-2">
                    <Button onClick={handleGenerate} disabled={generating || selectedCount === 0}>
                        {generating ? (
                            <>
                                <Loader2 className="size-4 mr-2 animate-spin" />
                                생성 중...
                            </>
                        ) : (
                            <>
                                <FileText className="size-4 mr-2" />
                                {selectedCount}건 라벨 생성
                            </>
                        )}
                    </Button>
                    {generatedUrl && (
                        <>
                            <Button variant="outline" onClick={handlePrint}>
                                <Printer className="size-4 mr-2" />
                                인쇄
                            </Button>
                            <Button variant="outline">
                                <Download className="size-4 mr-2" />
                                다운로드
                            </Button>
                        </>
                    )}
                </div>
            </div>

            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={targets}
                    loading={loading}
                    emptyMessage="라벨 생성 대상이 없습니다"
                />
            </div>
        </div>
    );
}
