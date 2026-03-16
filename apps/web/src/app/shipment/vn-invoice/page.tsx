'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateVNInvoiceBySP } from '@/actions/shipment';
import type { VNInvoicePreview } from '@solto/shared';
import { Badge, Button, Input, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

type FlatLine = {
    supplier_name: string;
    invoice_number: string;
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    quantity: number;
    unit_price: number;
    amount: number;
};

export default function VNInvoicePage() {
    const [previews, setPreviews] = useState<VNInvoicePreview[]>([]);
    const [flatLines, setFlatLines] = useState<FlatLine[]>([]);
    const [loading, setLoading] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = {};
        if (dateFrom) filters.date_from = dateFrom;
        if (dateTo) filters.date_to = dateTo;
        const result = await generateVNInvoiceBySP(filters);
        if (result.success && result.data) {
            setPreviews(result.data);
            const lines: FlatLine[] = [];
            for (const p of result.data) {
                for (const l of p.lines) {
                    lines.push({
                        supplier_name: p.supplier_name,
                        invoice_number: p.invoice_number,
                        ...l,
                    });
                }
            }
            setFlatLines(lines);
        }
        setLoading(false);
    }, [dateFrom, dateTo]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const columns: ColumnDef<FlatLine, unknown>[] = [
        { accessorKey: 'supplier_name', header: 'SP명' },
        { accessorKey: 'invoice_number', header: '인보이스#' },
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
            accessorKey: 'unit_price',
            header: '단가',
            cell: ({ row }) => `$${row.original.unit_price.toFixed(2)}`,
        },
        {
            accessorKey: 'amount',
            header: '금액',
            cell: ({ row }) => `$${row.original.amount.toFixed(2)}`,
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">VN 인보이스 (SP별)</h1>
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
                </div>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>SP: {previews.length}곳</span>
                <span>총 금액: ${previews.reduce((s, p) => s + p.total_amount, 0).toFixed(2)}</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={flatLines}
                    loading={loading}
                    emptyMessage="VN 인보이스 대상이 없습니다"
                    getRowClassName={(row) =>
                        row.supplier_name === 'SP 미지정' ? 'bg-gray-50 text-gray-400' : ''
                    }
                />
            </div>
        </div>
    );
}
