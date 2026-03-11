'use client';

import { useState, useEffect, useCallback } from 'react';
import { getDevelopmentRecords, updateDevField } from '@/actions/development';
import { VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

interface FDSRecord {
    id: string;
    item_name: string;
    brand: string;
    fds_data: Record<string, unknown> | null;
    products?: { canonical_name: string } | null;
    colors?: { canonical_name: string } | null;
    seasons?: { code: string } | null;
}

export default function FDSPage() {
    const [records, setRecords] = useState<FDSRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [brand, setBrand] = useState<string>('MK');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editData, setEditData] = useState<Record<string, string>>({});

    const FDS_FIELDS = [
        'width',
        'weight',
        'thickness',
        'tensile_strength',
        'tear_strength',
        'abrasion',
        'flexing',
        'color_fastness',
        'flammability',
        'chemical_resistance',
        'notes',
    ];

    const load = useCallback(async () => {
        setLoading(true);
        const data = await getDevelopmentRecords({
            brand: brand as 'MK' | 'COACH',
            page: 1,
            pageSize: 100,
        });
        setRecords((data.data || []) as FDSRecord[]);
        setLoading(false);
    }, [brand]);

    useEffect(() => {
        load();
    }, [load]);

    function startEdit(record: FDSRecord) {
        setEditingId(record.id);
        const fds = (record.fds_data || {}) as Record<string, string>;
        const initial: Record<string, string> = {};
        FDS_FIELDS.forEach((f) => {
            initial[f] = fds[f] || '';
        });
        setEditData(initial);
    }

    async function saveEdit(id: string) {
        await updateDevField(id, 'fds_data', editData);
        setEditingId(null);
        load();
    }

    const fdsColumns: ColumnDef<FDSRecord>[] = [
        {
            accessorKey: 'item_name',
            header: '아이템',
            cell: ({ row }) =>
                row.original.item_name || row.original.products?.canonical_name || '-',
        },
        {
            id: 'season',
            header: '시즌',
            cell: ({ row }) => row.original.seasons?.code || '-',
        },
        ...FDS_FIELDS.map(
            (f): ColumnDef<FDSRecord> => ({
                id: f,
                header: f,
                cell: ({ row }) => {
                    const fds = (row.original.fds_data || {}) as Record<string, string>;
                    const isEditing = editingId === row.original.id;
                    if (isEditing) {
                        return (
                            <input
                                value={editData[f] || ''}
                                onChange={(e) =>
                                    setEditData((prev) => ({
                                        ...prev,
                                        [f]: e.target.value,
                                    }))
                                }
                                className="w-20 border rounded px-1 py-0.5 text-xs"
                            />
                        );
                    }
                    return fds[f] || '-';
                },
            }),
        ),
        {
            id: 'actions',
            header: '작업',
            cell: ({ row }) => {
                const isEditing = editingId === row.original.id;
                if (isEditing) {
                    return (
                        <div className="flex gap-1 justify-center">
                            <button
                                onClick={() => saveEdit(row.original.id)}
                                className="text-blue-600 hover:underline"
                            >
                                저장
                            </button>
                            <button
                                onClick={() => setEditingId(null)}
                                className="text-gray-500 hover:underline"
                            >
                                취소
                            </button>
                        </div>
                    );
                }
                return (
                    <button
                        onClick={() => startEdit(row.original)}
                        className="text-blue-600 hover:underline"
                    >
                        편집
                    </button>
                );
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-bold">FDS 관리 (Fact Data Sheet)</h1>
                <div className="flex gap-2">
                    {['MK', 'COACH'].map((b) => (
                        <button
                            key={b}
                            onClick={() => setBrand(b)}
                            className={`px-3 py-1 text-sm rounded ${brand === b ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                        >
                            {b}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <p className="text-sm text-gray-500">로딩 중...</p>
            ) : (
                <div className="flex-1 min-h-0">
                    <VirtualDataTable data={records} columns={fdsColumns} />
                </div>
            )}
        </div>
    );
}
