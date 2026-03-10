'use client';

import { useState, useEffect, useCallback } from 'react';
import { getDevelopmentRecords, updateDevField } from '@/actions/development';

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
        setRecords((data as unknown as { records: FDSRecord[] }).records || []);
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

    return (
        <div className="p-6 space-y-4">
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
                <div className="overflow-x-auto border rounded">
                    <table className="w-full text-xs">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-2 py-2 text-left">아이템</th>
                                <th className="px-2 py-2 text-left">시즌</th>
                                {FDS_FIELDS.map((f) => (
                                    <th key={f} className="px-2 py-2 text-left whitespace-nowrap">
                                        {f}
                                    </th>
                                ))}
                                <th className="px-2 py-2">작업</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.map((r) => {
                                const fds = (r.fds_data || {}) as Record<string, string>;
                                const isEditing = editingId === r.id;
                                return (
                                    <tr key={r.id} className="border-t hover:bg-gray-50">
                                        <td className="px-2 py-1.5">
                                            {r.item_name || r.products?.canonical_name || '-'}
                                        </td>
                                        <td className="px-2 py-1.5">{r.seasons?.code || '-'}</td>
                                        {FDS_FIELDS.map((f) => (
                                            <td key={f} className="px-2 py-1.5">
                                                {isEditing ? (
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
                                                ) : (
                                                    fds[f] || '-'
                                                )}
                                            </td>
                                        ))}
                                        <td className="px-2 py-1.5 text-center">
                                            {isEditing ? (
                                                <div className="flex gap-1 justify-center">
                                                    <button
                                                        onClick={() => saveEdit(r.id)}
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
                                            ) : (
                                                <button
                                                    onClick={() => startEdit(r)}
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    편집
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                            {records.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={FDS_FIELDS.length + 3}
                                        className="px-4 py-8 text-center text-gray-400"
                                    >
                                        데이터 없음
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
