'use client';

import { useState } from 'react';
import { generatePackingAndContract } from '@/actions/shipment';
import type { PackingContractPreview } from '@solto/shared';
import { Badge, Button, Input, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

type PackingLine = PackingContractPreview['packing_lines'][number];
type ContractItem = PackingContractPreview['contract']['items'][number];

export default function PackingContractPage() {
    const [preview, setPreview] = useState<PackingContractPreview | null>(null);
    const [loading, setLoading] = useState(false);
    const [shipmentId, setShipmentId] = useState('');

    const loadData = async () => {
        if (!shipmentId.trim()) return;
        setLoading(true);
        const result = await generatePackingAndContract(shipmentId);
        if (result.success && result.data) setPreview(result.data);
        else setPreview(null);
        setLoading(false);
    };

    const packingColumns: ColumnDef<PackingLine, unknown>[] = [
        {
            accessorKey: 'roll_number',
            header: '롤번호',
            cell: ({ row }) => row.original.roll_number || <Badge variant="outline">미입력</Badge>,
        },
        { accessorKey: 'item_name', header: '아이템명' },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'meters',
            header: '미터수',
            cell: ({ row }) => row.original.meters.toLocaleString(),
        },
        {
            accessorKey: 'weight_kg',
            header: '무게(kg)',
            cell: ({ row }) => row.original.weight_kg?.toFixed(1) || '-',
        },
    ];

    const contractColumns: ColumnDef<ContractItem, unknown>[] = [
        { accessorKey: 'item_name', header: '아이템명' },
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
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">패킹리스트 / Contract</h1>
                <div className="flex gap-2">
                    <Input
                        placeholder="출고 ID 입력"
                        value={shipmentId}
                        onChange={(e) => setShipmentId(e.target.value)}
                        className="w-64"
                    />
                    <Button
                        onClick={loadData}
                        variant="outline"
                        disabled={loading || !shipmentId.trim()}
                    >
                        조회
                    </Button>
                </div>
            </div>
            {preview && (
                <>
                    <div className="flex gap-4 text-xs text-gray-500">
                        <span>인보이스#: {preview.invoice_number}</span>
                        <span>총 롤수: {preview.total_rolls}</span>
                        <span>총 수량: {preview.total_quantity.toLocaleString()}</span>
                        <span>총 무게: {preview.total_weight.toFixed(1)}kg</span>
                    </div>
                    <div>
                        <h2 className="text-sm font-medium mb-2">패킹리스트</h2>
                        <VirtualDataTable
                            columns={packingColumns}
                            data={preview.packing_lines}
                            emptyMessage="패킹 데이터 없음"
                        />
                    </div>
                    <div>
                        <h2 className="text-sm font-medium mb-2">
                            Contract ({preview.contract.payment_terms || '결제조건 미입력'})
                        </h2>
                        <VirtualDataTable
                            columns={contractColumns}
                            data={preview.contract.items}
                            emptyMessage="계약 데이터 없음"
                        />
                        <div className="text-right text-sm font-medium mt-2">
                            합계: ${preview.contract.total_amount.toFixed(2)}
                        </div>
                    </div>
                </>
            )}
            {!preview && !loading && <p className="text-gray-400 text-sm">출고 건을 선택하세요</p>}
        </div>
    );
}
