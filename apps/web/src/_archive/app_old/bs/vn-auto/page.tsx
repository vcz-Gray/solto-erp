'use client';

import { useState, useCallback } from 'react';
import { generateVNBS, confirmVNBS } from '@/actions/bs';
import type { VNBSPreview, VNBSConfirmInput } from '@solto/shared';
import { Badge, Button, Input, VirtualDataTable } from '@solto/ui';
import { ConfirmDialog } from '@/components/confirm-dialog';
import type { ColumnDef } from '@tanstack/react-table';

type FlatLine = {
    supplier_name: string;
    shipment_line_id: string;
    product_name: string;
    color_name: string | null;
    quantity: number;
    buying_unit_price: number;
    selling_unit_price: number;
    buying_amount: number;
    selling_amount: number;
};

export default function VNBSAutoPage() {
    const [previews, setPreviews] = useState<VNBSPreview[]>([]);
    const [flatLines, setFlatLines] = useState<FlatLine[]>([]);
    const [loading, setLoading] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = {};
        if (dateFrom) filters.date_from = dateFrom;
        if (dateTo) filters.date_to = dateTo;
        const result = await generateVNBS(filters);
        if (result.success && result.data) {
            setPreviews(result.data);
            const lines: FlatLine[] = [];
            for (const p of result.data) {
                for (const l of p.lines) {
                    lines.push({ supplier_name: p.supplier_name, ...l });
                }
            }
            setFlatLines(lines);
        }
        setLoading(false);
    }, [dateFrom, dateTo]);

    const handleConfirm = async () => {
        setConfirming(true);
        const input: VNBSConfirmInput[] = previews.map((p) => ({
            supplier_name: p.supplier_name,
            lines: p.lines.map((l) => ({
                shipment_line_id: l.shipment_line_id,
                product_name: l.product_name,
                color_name: l.color_name,
                quantity: l.quantity,
                buying_unit_price: l.buying_unit_price,
                selling_unit_price: l.selling_unit_price,
            })),
        }));
        await confirmVNBS(input);
        setPreviews([]);
        setFlatLines([]);
        setConfirming(false);
        setConfirmOpen(false);
    };

    const columns: ColumnDef<FlatLine, unknown>[] = [
        { accessorKey: 'supplier_name', header: 'SP명' },
        { accessorKey: 'product_name', header: '아이템명' },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'quantity',
            header: '수량',
            cell: ({ row }) => row.original.quantity.toLocaleString(),
        },
        {
            accessorKey: 'buying_amount',
            header: '매입',
            cell: ({ row }) => `$${row.original.buying_amount.toFixed(2)}`,
        },
        {
            accessorKey: 'selling_amount',
            header: '매출',
            cell: ({ row }) => `$${row.original.selling_amount.toFixed(2)}`,
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">VN B&S 자동 생성</h1>
                <div className="flex gap-2">
                    <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="w-36"
                    />
                    <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="w-36"
                    />
                    <Button onClick={loadData} variant="outline" disabled={loading}>
                        조회
                    </Button>
                    <Button onClick={() => setConfirmOpen(true)} disabled={previews.length === 0}>
                        확정
                    </Button>
                </div>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>SP: {previews.length}곳</span>
                <span>매입: ${previews.reduce((s, p) => s + p.total_buying, 0).toFixed(2)}</span>
                <span>매출: ${previews.reduce((s, p) => s + p.total_selling, 0).toFixed(2)}</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={flatLines}
                    loading={loading}
                    emptyMessage="VN B&S 대상이 없습니다"
                />
            </div>
            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="VN B&S 확정"
                description={`${previews.length}개 SP의 B&S를 확정하시겠습니까?`}
                onConfirm={handleConfirm}
                loading={confirming}
            />
        </div>
    );
}
