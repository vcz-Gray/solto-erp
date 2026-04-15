'use client';

import { useEffect, useState, useCallback } from 'react';
import { VirtualDataTable } from '@solto/ui';
import { getOrderLines, type OrderLineRow, type OrderLineFilters } from '@/actions/order-lines';
import { searchSeasons } from '@/actions/seasons';
import { mkColumns, getRowColor } from '@/lib/weekly-columns';
import type { Season } from '@solto/shared';
import { ORDER_STATUSES } from '@solto/shared';

export default function WeeklyMKPage() {
    const [data, setData] = useState<OrderLineRow[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const pageSize = 200;

    // Seasons for tab navigation
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [selectedSeason, setSelectedSeason] = useState<string>('');

    // Filters
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    // Load seasons
    useEffect(() => {
        async function loadSeasons() {
            const result = await searchSeasons({ brand: 'MK', status: 'ACTIVE' }, 1, 20);
            if (result.success) {
                setSeasons(result.data.data);
                if (result.data.data.length > 0) {
                    setSelectedSeason(result.data.data[0]!.id);
                }
            }
        }
        loadSeasons();
    }, []);

    const fetchData = useCallback(async () => {
        if (!selectedSeason) return;
        setLoading(true);
        const filters: OrderLineFilters = {
            season_id: selectedSeason,
            brand: 'MK',
        };
        if (query) filters.query = query;
        if (statusFilter) filters.status = statusFilter;

        const result = await getOrderLines(filters, page, pageSize);
        if (result.success) {
            setData(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [selectedSeason, query, statusFilter, page]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const totalPages = Math.ceil(total / pageSize);

    return (
        <div className="flex h-full flex-col p-4">
            <div className="mb-3 flex items-center justify-between">
                <h1 className="text-lg font-semibold text-gray-900">위클리 마스터 — MK</h1>
                <span className="text-xs text-gray-500">총 {total.toLocaleString()}건</span>
            </div>

            {/* Season Tabs */}
            <div className="mb-3 flex gap-1 overflow-x-auto border-b">
                {seasons.map((s) => (
                    <button
                        key={s.id}
                        onClick={() => {
                            setSelectedSeason(s.id);
                            setPage(1);
                        }}
                        className={`whitespace-nowrap px-3 py-1.5 text-xs ${
                            selectedSeason === s.id
                                ? 'border-b-2 border-blue-600 font-semibold text-blue-600'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        {s.code}
                    </button>
                ))}
            </div>

            {/* Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                    placeholder="검색 (업체명, PO번호, 아이템코드)"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                    }}
                    className="w-64 rounded border px-2 py-1"
                />
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 상태</option>
                    {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>

            {/* Data Table */}
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : (
                <VirtualDataTable
                    data={data}
                    columns={mkColumns}
                    stickyColumns={4}
                    globalFilter={query}
                    getRowClassName={getRowColor}
                />
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="mt-2 flex items-center justify-end gap-1 text-xs text-gray-600">
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="rounded border px-2 py-1 disabled:opacity-40"
                    >
                        이전
                    </button>
                    <span className="px-2">
                        {page} / {totalPages}
                    </span>
                    <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="rounded border px-2 py-1 disabled:opacity-40"
                    >
                        다음
                    </button>
                </div>
            )}
        </div>
    );
}
