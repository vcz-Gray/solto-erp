'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Factory, ActiveStatus } from '@solto/shared';
import {
    searchFactories,
    createFactory,
    updateFactory,
    type FactoryFilters,
} from '@/actions/factories';

const FACTORY_TYPES = ['원단', '전사지', '가공'] as const;
const ACTIVE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;

// ---------------------------------------------------------------------------
// FactoryFormDialog
// ---------------------------------------------------------------------------

function FactoryFormDialog({
    open,
    factory,
    onClose,
    onSaved,
}: {
    open: boolean;
    factory: Factory | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSaving(true);
        setError('');

        const fd = new FormData(e.currentTarget);
        const payload: Record<string, unknown> = {
            name: fd.get('name') as string,
            location: (fd.get('location') as string) || null,
            country: (fd.get('country') as string) || null,
            factory_type: (fd.get('factory_type') as string) || null,
            capacity_monthly: fd.get('capacity_monthly')
                ? Number(fd.get('capacity_monthly'))
                : null,
        };

        if (factory) {
            payload.status = fd.get('status') as string;
        }

        const result = factory
            ? await updateFactory(factory.id, payload)
            : await createFactory(payload);

        setSaving(false);
        if (!result.success) {
            setError(result.message);
            return;
        }
        onSaved();
        onClose();
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-md rounded bg-white p-5 shadow-lg">
                <h3 className="mb-3 text-sm font-semibold text-gray-900">
                    {factory ? '공장 수정' : '공장 등록'}
                </h3>
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
                    <label className="col-span-2 flex flex-col gap-1">
                        <span className="text-gray-600">공장명 *</span>
                        <input
                            name="name"
                            defaultValue={factory?.name ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">위치</span>
                        <input
                            name="location"
                            defaultValue={factory?.location ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">국가</span>
                        <input
                            name="country"
                            defaultValue={factory?.country ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">공장 유형</span>
                        <select
                            name="factory_type"
                            defaultValue={factory?.factory_type ?? ''}
                            className="rounded border px-2 py-1"
                        >
                            <option value="">선택 안함</option>
                            {FACTORY_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">월 생산량</span>
                        <input
                            name="capacity_monthly"
                            type="number"
                            defaultValue={factory?.capacity_monthly ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    {factory && (
                        <label className="flex flex-col gap-1">
                            <span className="text-gray-600">상태</span>
                            <select
                                name="status"
                                defaultValue={factory.status}
                                className="rounded border px-2 py-1"
                            >
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="INACTIVE">INACTIVE</option>
                            </select>
                        </label>
                    )}
                    <div className="col-span-2 flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded border px-3 py-1 text-gray-600 hover:bg-gray-50"
                        >
                            취소
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {saving ? '저장 중...' : '저장'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

type SortField = 'name' | 'country' | 'factory_type' | 'status' | 'created_at';
type SortDir = 'asc' | 'desc';

export default function FactoriesPage() {
    const [factories, setFactories] = useState<Factory[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const pageSize = 50;

    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<ActiveStatus | ''>('');
    const [sortField, setSortField] = useState<SortField>('created_at');
    const [sortDir, setSortDir] = useState<SortDir>('desc');

    const [formOpen, setFormOpen] = useState(false);
    const [editFactory, setEditFactory] = useState<Factory | null>(null);

    const fetchFactories = useCallback(async () => {
        setLoading(true);
        const filters: FactoryFilters = {};
        if (query) filters.query = query;
        if (statusFilter) filters.status = statusFilter;

        const result = await searchFactories(filters, page, pageSize);
        if (result.success) {
            setFactories(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [query, statusFilter, page]);

    useEffect(() => {
        fetchFactories();
    }, [fetchFactories]);

    function handleSort(field: SortField) {
        if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        else {
            setSortField(field);
            setSortDir('asc');
        }
    }

    const sorted = [...factories].sort((a, b) => {
        const aVal = a[sortField] ?? '';
        const bVal = b[sortField] ?? '';
        const cmp = String(aVal).localeCompare(String(bVal));
        return sortDir === 'asc' ? cmp : -cmp;
    });

    const totalPages = Math.ceil(total / pageSize);

    const SortHeader = ({ field, label }: { field: SortField; label: string }) => (
        <th
            className="cursor-pointer select-none pb-2 text-left hover:text-blue-600"
            onClick={() => handleSort(field)}
        >
            {label}
            {sortField === field && <span className="ml-1">{sortDir === 'asc' ? '▲' : '▼'}</span>}
        </th>
    );

    return (
        <div className="p-4">
            <div className="mb-3 flex items-center justify-between">
                <h1 className="text-lg font-semibold text-gray-900">공장 관리</h1>
                <button
                    onClick={() => {
                        setEditFactory(null);
                        setFormOpen(true);
                    }}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                >
                    + 공장 등록
                </button>
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                    placeholder="검색 (공장명, 위치)"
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
                        setStatusFilter(e.target.value as ActiveStatus | '');
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 상태</option>
                    {ACTIVE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : factories.length === 0 ? (
                <p className="text-xs text-gray-500">공장이 없습니다.</p>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b text-gray-600">
                                    <SortHeader field="name" label="공장명" />
                                    <SortHeader field="country" label="국가" />
                                    <th className="pb-2 text-left">위치</th>
                                    <SortHeader field="factory_type" label="유형" />
                                    <th className="pb-2 text-left">월 생산량</th>
                                    <SortHeader field="status" label="상태" />
                                    <th className="pb-2 text-left">액션</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map((f) => (
                                    <tr key={f.id} className="border-b hover:bg-gray-50">
                                        <td className="py-1.5">{f.name}</td>
                                        <td className="py-1.5">{f.country ?? '-'}</td>
                                        <td className="py-1.5">{f.location ?? '-'}</td>
                                        <td className="py-1.5">{f.factory_type ?? '-'}</td>
                                        <td className="py-1.5">
                                            {f.capacity_monthly?.toLocaleString() ?? '-'}
                                        </td>
                                        <td className="py-1.5">
                                            <span
                                                className={`rounded px-1.5 py-0.5 ${f.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}
                                            >
                                                {f.status}
                                            </span>
                                        </td>
                                        <td className="py-1.5">
                                            <button
                                                onClick={() => {
                                                    setEditFactory(f);
                                                    setFormOpen(true);
                                                }}
                                                className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                            >
                                                수정
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {totalPages > 1 && (
                        <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                            <span>총 {total}건</span>
                            <div className="flex gap-1">
                                <button
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => p - 1)}
                                    className="rounded border px-2 py-1 disabled:opacity-40"
                                >
                                    이전
                                </button>
                                <span className="px-2 py-1">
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
                        </div>
                    )}
                </>
            )}
            <FactoryFormDialog
                open={formOpen}
                factory={editFactory}
                onClose={() => setFormOpen(false)}
                onSaved={fetchFactories}
            />
        </div>
    );
}
