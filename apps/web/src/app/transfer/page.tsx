'use client';

import { useState, useEffect } from 'react';
import { getTransferPapers, getCorePapers } from '@/actions/transfer';
import type { TransferPaper, TransferFilters } from '@solto/shared';
import { Card, CardContent, Input, Badge } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';

const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isLow = (p: TransferPaper) =>
    p.fg_stock <= p.min_threshold_fg || p.film_stock <= p.min_threshold_film;

export default function TransferStockPage() {
    const [papers, setPapers] = useState<TransferPaper[]>([]);
    const [corePapers, setCorePapers] = useState<TransferPaper[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showLowOnly, setShowLowOnly] = useState(false);

    useEffect(() => {
        loadData();
    }, [search, showLowOnly]);

    async function loadData() {
        setLoading(true);
        const filters: TransferFilters = {};
        if (search) filters.search = search;
        if (showLowOnly) filters.low_stock = true;
        const [all, core] = await Promise.all([getTransferPapers(filters), getCorePapers()]);
        setPapers(all);
        setCorePapers(core);
        setLoading(false);
    }

    const lowCount = papers.filter(isLow).length;
    const totalFg = papers.reduce((s, p) => s + p.fg_stock, 0);
    const totalFilm = papers.reduce((s, p) => s + p.film_stock, 0);

    const columns: ColumnDef<TransferPaper, unknown>[] = [
        {
            accessorKey: 'roll_number',
            header: '롤번호',
            cell: ({ row }) => <span className="font-medium">{row.original.roll_number}</span>,
        },
        {
            id: 'product',
            header: '아이템',
            cell: ({ row }) => {
                const p = (row.original as unknown as Record<string, unknown>).products as Record<
                    string,
                    string
                > | null;
                return p?.canonical_name || '-';
            },
        },
        {
            id: 'color',
            header: '칼라',
            cell: ({ row }) => {
                const c = (row.original as unknown as Record<string, unknown>).colors as Record<
                    string,
                    string
                > | null;
                return c?.canonical_name || '-';
            },
        },
        { accessorKey: 'p_code', header: 'P코드', cell: ({ row }) => row.original.p_code || '-' },
        {
            accessorKey: 'plate_count',
            header: '도수',
            cell: ({ row }) => row.original.plate_count || '-',
        },
        {
            accessorKey: 'fg_stock',
            header: 'FG STOCK',
            cell: ({ row }) => (
                <span
                    className={`text-right block ${row.original.fg_stock <= row.original.min_threshold_fg ? 'font-medium text-red-600' : ''}`}
                >
                    {fmt(row.original.fg_stock)}
                </span>
            ),
        },
        {
            accessorKey: 'film_stock',
            header: 'FILM STOCK',
            cell: ({ row }) => (
                <span
                    className={`text-right block ${row.original.film_stock <= row.original.min_threshold_film ? 'font-medium text-red-600' : ''}`}
                >
                    {fmt(row.original.film_stock)}
                </span>
            ),
        },
        {
            accessorKey: 'is_core_color',
            header: '코어',
            cell: ({ row }) => (row.original.is_core_color ? '●' : ''),
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">전사지 재고 현황</h1>
            {corePapers.length > 0 && (
                <div>
                    <h2 className="mb-2 text-sm font-medium text-gray-600">코어 칼라</h2>
                    <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                        {corePapers.map((p) => {
                            const row = p as unknown as Record<string, unknown>;
                            const color = row.colors as Record<string, string> | null;
                            const low = isLow(p);
                            return (
                                <Card key={p.id} className={low ? 'border-red-400' : ''}>
                                    <CardContent className="p-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-medium">
                                                {color?.canonical_name || p.p_code || p.roll_number}
                                            </span>
                                            {low && (
                                                <Badge
                                                    variant="destructive"
                                                    className="text-[10px]"
                                                >
                                                    부족
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="mt-1 grid grid-cols-2 gap-1 text-xs text-gray-500">
                                            <div>
                                                FG:{' '}
                                                <span
                                                    className={`font-medium ${p.fg_stock <= p.min_threshold_fg ? 'text-red-600' : 'text-gray-900'}`}
                                                >
                                                    {fmt(p.fg_stock)}
                                                </span>
                                            </div>
                                            <div>
                                                FILM:{' '}
                                                <span
                                                    className={`font-medium ${p.film_stock <= p.min_threshold_film ? 'text-red-600' : 'text-gray-900'}`}
                                                >
                                                    {fmt(p.film_stock)}
                                                </span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </div>
            )}
            <div className="flex gap-2">
                <Input
                    placeholder="롤번호/P코드 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-48"
                />
                <button
                    onClick={() => setShowLowOnly(!showLowOnly)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${showLowOnly ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}
                >
                    재고 부족만 ({lowCount})
                </button>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {papers.length}롤</span>
                <span>FG 합계: {fmt(totalFg)}</span>
                <span>FILM 합계: {fmt(totalFilm)}</span>
                <span className="text-red-600">부족: {lowCount}건</span>
            </div>
            <DataTable columns={columns} data={papers} loading={loading} />
        </div>
    );
}
