'use client';

import { useEffect, useState, useCallback } from 'react';
import { BRANDS } from '@solto/shared';
import type { Color, Brand, ActiveStatus } from '@solto/shared';
import {
    searchColors,
    createColor,
    updateColor,
    deleteColor,
    type ColorFilters,
} from '@/actions/colors';

// ---------------------------------------------------------------------------
// ConfirmationDialog
// ---------------------------------------------------------------------------

function ConfirmationDialog({
    open,
    title,
    message,
    onConfirm,
    onCancel,
}: {
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-sm rounded bg-white p-5 shadow-lg">
                <h3 className="mb-2 text-sm font-semibold text-gray-900">{title}</h3>
                <p className="mb-4 text-xs text-gray-600">{message}</p>
                <div className="flex justify-end gap-2">
                    <button
                        onClick={onCancel}
                        className="rounded border px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
                    >
                        취소
                    </button>
                    <button
                        onClick={onConfirm}
                        className="rounded bg-red-600 px-3 py-1 text-xs text-white hover:bg-red-700"
                    >
                        확인
                    </button>
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// ColorFormDialog
// ---------------------------------------------------------------------------

function ColorFormDialog({
    open,
    color,
    onClose,
    onSaved,
}: {
    open: boolean;
    color: Color | null;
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
            canonical_name: fd.get('canonical_name') as string,
            p_code: (fd.get('p_code') as string) || null,
            hex_code: (fd.get('hex_code') as string) || null,
            brand: fd.get('brand') as string,
        };

        if (color) {
            payload.status = fd.get('status') as string;
        }

        const result = color ? await updateColor(color.id, payload) : await createColor(payload);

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
                    {color ? '칼라 수정' : '칼라 등록'}
                </h3>
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
                    <label className="col-span-2 flex flex-col gap-1">
                        <span className="text-gray-600">칼라명 *</span>
                        <input
                            name="canonical_name"
                            defaultValue={color?.canonical_name ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">P코드</span>
                        <input
                            name="p_code"
                            placeholder="PXXXXX"
                            defaultValue={color?.p_code ?? ''}
                            className="rounded border px-2 py-1"
                        />
                        <span className="text-[10px] text-gray-400">
                            P코드 입력 시 브랜드가 COACH로 자동 설정됩니다
                        </span>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">HEX 코드</span>
                        <input
                            name="hex_code"
                            placeholder="#000000"
                            defaultValue={color?.hex_code ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">브랜드 *</span>
                        <select
                            name="brand"
                            defaultValue={color?.brand ?? 'MK'}
                            className="rounded border px-2 py-1"
                        >
                            {BRANDS.map((b) => (
                                <option key={b} value={b}>
                                    {b}
                                </option>
                            ))}
                        </select>
                    </label>
                    {color && (
                        <label className="flex flex-col gap-1">
                            <span className="text-gray-600">상태</span>
                            <select
                                name="status"
                                defaultValue={color.status}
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

const ACTIVE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
type SortField = 'canonical_name' | 'p_code' | 'brand' | 'status' | 'created_at';
type SortDir = 'asc' | 'desc';

export default function ColorsPage() {
    const [colors, setColors] = useState<Color[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const pageSize = 50;

    // Filters
    const [query, setQuery] = useState('');
    const [brandFilter, setBrandFilter] = useState<Brand | ''>('');
    const [statusFilter, setStatusFilter] = useState<ActiveStatus | ''>('');

    // Sort
    const [sortField, setSortField] = useState<SortField>('created_at');
    const [sortDir, setSortDir] = useState<SortDir>('desc');

    // Dialogs
    const [formOpen, setFormOpen] = useState(false);
    const [editColor, setEditColor] = useState<Color | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirmTarget, setConfirmTarget] = useState<Color | null>(null);
    const [confirmAction, setConfirmAction] = useState<'delete' | 'deactivate'>('delete');

    const fetchColors = useCallback(async () => {
        setLoading(true);
        const filters: ColorFilters = {};
        if (query) filters.query = query;
        if (brandFilter) filters.brand = brandFilter;
        if (statusFilter) filters.status = statusFilter;

        const result = await searchColors(filters, page, pageSize);
        if (result.success) {
            setColors(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [query, brandFilter, statusFilter, page]);

    useEffect(() => {
        fetchColors();
    }, [fetchColors]);

    function handleSort(field: SortField) {
        if (sortField === field) {
            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir('asc');
        }
    }

    const sorted = [...colors].sort((a, b) => {
        const aVal = a[sortField] ?? '';
        const bVal = b[sortField] ?? '';
        const cmp = String(aVal).localeCompare(String(bVal));
        return sortDir === 'asc' ? cmp : -cmp;
    });

    function openCreate() {
        setEditColor(null);
        setFormOpen(true);
    }

    function openEdit(c: Color) {
        setEditColor(c);
        setFormOpen(true);
    }

    function requestDelete(c: Color) {
        setConfirmTarget(c);
        setConfirmAction('delete');
        setConfirmOpen(true);
    }

    function requestDeactivate(c: Color) {
        setConfirmTarget(c);
        setConfirmAction('deactivate');
        setConfirmOpen(true);
    }

    async function handleConfirm() {
        if (!confirmTarget) return;
        if (confirmAction === 'delete') {
            await deleteColor(confirmTarget.id);
        } else {
            await updateColor(confirmTarget.id, { status: 'INACTIVE' });
        }
        setConfirmOpen(false);
        setConfirmTarget(null);
        fetchColors();
    }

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
                <h1 className="text-lg font-semibold text-gray-900">칼라 관리</h1>
                <button
                    onClick={openCreate}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                >
                    + 칼라 등록
                </button>
            </div>

            {/* Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                    placeholder="검색 (칼라명, P코드)"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                    }}
                    className="w-64 rounded border px-2 py-1"
                />
                <select
                    value={brandFilter}
                    onChange={(e) => {
                        setBrandFilter(e.target.value as Brand | '');
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 브랜드</option>
                    {BRANDS.map((b) => (
                        <option key={b} value={b}>
                            {b}
                        </option>
                    ))}
                </select>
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

            {/* Table */}
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : colors.length === 0 ? (
                <p className="text-xs text-gray-500">칼라가 없습니다.</p>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b text-gray-600">
                                    <SortHeader field="canonical_name" label="칼라명" />
                                    <SortHeader field="p_code" label="P코드" />
                                    <th className="pb-2 text-left">HEX</th>
                                    <SortHeader field="brand" label="브랜드" />
                                    <SortHeader field="status" label="상태" />
                                    <th className="pb-2 text-left">액션</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map((c) => (
                                    <tr key={c.id} className="border-b hover:bg-gray-50">
                                        <td className="py-1.5">{c.canonical_name}</td>
                                        <td className="py-1.5 font-mono">{c.p_code ?? '-'}</td>
                                        <td className="py-1.5">
                                            {c.hex_code ? (
                                                <span className="inline-flex items-center gap-1">
                                                    <span
                                                        className="inline-block h-3 w-3 rounded border"
                                                        style={{ backgroundColor: c.hex_code }}
                                                    />
                                                    <span className="font-mono">{c.hex_code}</span>
                                                </span>
                                            ) : (
                                                '-'
                                            )}
                                        </td>
                                        <td className="py-1.5">{c.brand}</td>
                                        <td className="py-1.5">
                                            <span
                                                className={`rounded px-1.5 py-0.5 ${
                                                    c.status === 'ACTIVE'
                                                        ? 'bg-green-100 text-green-700'
                                                        : 'bg-gray-100 text-gray-600'
                                                }`}
                                            >
                                                {c.status}
                                            </span>
                                        </td>
                                        <td className="space-x-1 py-1.5">
                                            <button
                                                onClick={() => openEdit(c)}
                                                className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                            >
                                                수정
                                            </button>
                                            {c.status === 'ACTIVE' && (
                                                <button
                                                    onClick={() => requestDeactivate(c)}
                                                    className="rounded border px-2 py-0.5 text-yellow-600 hover:bg-yellow-50"
                                                >
                                                    비활성화
                                                </button>
                                            )}
                                            <button
                                                onClick={() => requestDelete(c)}
                                                className="rounded border px-2 py-0.5 text-red-600 hover:bg-red-50"
                                            >
                                                삭제
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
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

            {/* Dialogs */}
            <ColorFormDialog
                open={formOpen}
                color={editColor}
                onClose={() => setFormOpen(false)}
                onSaved={fetchColors}
            />
            <ConfirmationDialog
                open={confirmOpen}
                title={confirmAction === 'delete' ? '칼라 삭제' : '칼라 비활성화'}
                message={
                    confirmAction === 'delete'
                        ? `"${confirmTarget?.canonical_name}" 칼라를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`
                        : `"${confirmTarget?.canonical_name}" 칼라를 비활성화하시겠습니까?`
                }
                onConfirm={handleConfirm}
                onCancel={() => {
                    setConfirmOpen(false);
                    setConfirmTarget(null);
                }}
            />
        </div>
    );
}
