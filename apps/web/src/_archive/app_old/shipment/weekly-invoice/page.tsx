'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateWeeklyInvoices, confirmWeeklyInvoices } from '@/actions/shipment';
import type { InvoicePreview, InvoiceConfirmInput } from '@solto/shared';
import {
    Badge,
    Button,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Input,
    VirtualDataTable,
} from '@solto/ui';
import { ConfirmDialog } from '@/components/confirm-dialog';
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

export default function WeeklyInvoicePage() {
    const [previews, setPreviews] = useState<InvoicePreview[]>([]);
    const [flatLines, setFlatLines] = useState<FlatLine[]>([]);
    const [loading, setLoading] = useState(false);
    const [brand, setBrand] = useState('ALL');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = {};
        if (brand !== 'ALL') filters.brand = brand;
        const result = await generateWeeklyInvoices(filters);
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
    }, [brand]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleConfirm = async () => {
        setConfirming(true);
        const invoiceData: InvoiceConfirmInput[] = previews.map((p) => ({
            invoice_number: p.invoice_number,
            supplier_name: p.supplier_name,
            lines: p.lines.map((l) => ({
                order_line_id: l.order_line_id,
                quantity: l.quantity,
                unit_price: l.unit_price,
            })),
        }));
        const result = await confirmWeeklyInvoices(invoiceData);
        if (result.success) {
            setPreviews([]);
            setFlatLines([]);
        }
        setConfirming(false);
        setConfirmOpen(false);
    };

    const columns: ColumnDef<FlatLine, unknown>[] = [
        { accessorKey: 'supplier_name', header: '업체명' },
        { accessorKey: 'invoice_number', header: '인보이스#' },
        {
            accessorKey: 'po_number',
            header: 'PO#',
            cell: ({ row }) => row.original.po_number || '-',
        },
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
            cell: ({ row }) =>
                row.original.unit_price ? `$${row.original.unit_price.toFixed(2)}` : '-',
        },
        {
            accessorKey: 'amount',
            header: '금액',
            cell: ({ row }) => (row.original.amount ? `$${row.original.amount.toFixed(2)}` : '-'),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">위클리 인보이스 생성</h1>
                <div className="flex gap-2">
                    <Select value={brand} onValueChange={setBrand}>
                        <SelectTrigger className="w-32">
                            <SelectValue placeholder="브랜드" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">전체</SelectItem>
                            <SelectItem value="MK">MK</SelectItem>
                            <SelectItem value="COACH">Coach</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button onClick={loadData} variant="outline" disabled={loading}>
                        조회
                    </Button>
                    <Button onClick={() => setConfirmOpen(true)} disabled={previews.length === 0}>
                        확정 ({previews.length}건)
                    </Button>
                </div>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>업체: {previews.length}곳</span>
                <span>라인: {flatLines.length}건</span>
                <span>총 금액: ${flatLines.reduce((s, l) => s + l.amount, 0).toFixed(2)}</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={flatLines}
                    loading={loading}
                    emptyMessage="인보이스 대상 데이터가 없습니다"
                    getRowClassName={(row) => (!row.unit_price ? 'bg-yellow-50' : '')}
                />
            </div>
            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="인보이스 확정"
                description={`${previews.length}개 업체의 인보이스를 확정하시겠습니까?`}
                onConfirm={handleConfirm}
                loading={confirming}
            />
        </div>
    );
}
