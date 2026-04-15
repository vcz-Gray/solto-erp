'use client';

import { useState, useEffect } from 'react';
import { getLabels } from '@/actions/labels';
import type { Label } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Input,
    VirtualDataTable,
} from '@solto/ui';

const columns: ColumnDef<Label>[] = [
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
        accessorKey: 'to_company',
        header: '수신처',
        cell: ({ row }) => <span className="text-xs">{row.original.to_company || '-'}</span>,
    },
    {
        accessorKey: 'po_number',
        header: 'PO번호',
        cell: ({ row }) => <span className="text-xs">{row.original.po_number || '-'}</span>,
    },
    {
        accessorKey: 'item_name',
        header: '아이템',
        cell: ({ row }) => <span className="text-xs">{row.original.item_name || '-'}</span>,
    },
    {
        accessorKey: 'color_name',
        header: '칼라',
        cell: ({ row }) => <span className="text-xs">{row.original.color_name || '-'}</span>,
    },
    {
        accessorKey: 'quantity',
        header: '수량',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.quantity || '-'}</span>
        ),
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => (
            <Badge
                variant="outline"
                className={`text-[10px] ${row.original.status === 'PRINTED' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}
            >
                {row.original.status === 'PRINTED' ? '인쇄' : '생성'}
            </Badge>
        ),
    },
];

export default function LabelHistoryPage() {
    const [labels, setLabels] = useState<Label[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [search, setSearch] = useState('');

    useEffect(() => {
        loadData();
    }, [statusFilter]);

    async function loadData() {
        setLoading(true);
        const data = await getLabels({ status: statusFilter !== 'ALL' ? statusFilter : undefined });
        setLabels(data);
        setLoading(false);
    }

    const filtered = search
        ? labels.filter((l) =>
              [l.to_company, l.po_number, l.item_name, l.color_name]
                  .filter(Boolean)
                  .some((v) => v!.toLowerCase().includes(search.toLowerCase())),
          )
        : labels;

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">라벨 이력</h1>
            <div className="flex gap-2">
                <Input
                    placeholder="수신처/PO/아이템 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-56"
                />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="GENERATED">생성</SelectItem>
                        <SelectItem value="PRINTED">인쇄</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={filtered}
                    loading={loading}
                    emptyMessage="라벨 이력이 없습니다"
                />
            </div>
        </div>
    );
}
