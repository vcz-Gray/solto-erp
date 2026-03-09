'use client';

import { useEffect, useState, useCallback } from 'react';
import { BRANDS, SEASON_TYPES } from '@solto/shared';
import type { Season, Brand, SeasonType, SeasonStatus } from '@solto/shared';
import {
    searchSeasons,
    createSeason,
    updateSeason,
    closeSeason,
    type SeasonFilters,
} from '@/actions/seasons';

// ---------------------------------------------------------------------------
// ConfirmationDialog
// ---------------------------------------------------------------------------

function ConfirmationDialog({
    open,
    title,
    message,
    confirmLabel,
    onConfirm,
    onCancel,
}: {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-sm rounded bg-white p-5 shadow-lg">
                <h3 className="mb-2 text-sm font-semibold text-gray-900">{title}</h3>
                <p className="mb-4 text-xs text-gray-600 whitespace-pre-line">{message}</p>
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
                        {confirmLabel ?? '확인'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// SeasonFormDialog
// ---------------------------------------------------------------------------

function SeasonFormDialog({
    open,
    season,
    onClose,
    onSaved,
}: {
    open: boolean;
    season: Season | null;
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
            code: fd.get('code') as string,
            brand: fd.get('brand') as string,
            year: Number(fd.get('year')),
            season_type: fd.get('season_type') as string,
            fy_code: (fd.get('fy_code') as string) || null,
        };

        const result = season
            ? await updateSeason(season.id, payload)
            : await createSeason(payload);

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
                    {season ? '시즌 수정' : '시즌 등록'}
                </h3>
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">시즌 코드 *</span>
                        <input
                            name="code"
                            defaultValue={season?.code ?? ''}
                            required
                            className="rounded border px-2 py-1"
                            placeholder="SP27"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">브랜드 *</span>
                        <select
                            name="brand"
                            defaultValue={season?.brand ?? 'MK'}
                            className="rounded border px-2 py-1"
                        >
                            {BRANDS.map((b) => (
                                <option key={b} value={b}>
                                    {b}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">연도 *</span>
                        <input
                            name="year"
                            type="number"
                            defaultValue={season?.year ?? new Date().getFullYear()}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">시즌 유형 *</span>
                        <select
                            name="season_type"
                            defaultValue={season?.season_type ?? 'Spring'}
                            className="rounded border px-2 py-1"
                        >
                            {SEASON_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="col-span-2 flex flex-col gap-1">
                        <span className="text-gray-600">FY 코드</span>
                        <input
                            name="fy_code"
                            defaultValue={season?.fy_code ?? ''}
                            className="rounded border px-2 py-1"
                            placeholder="FY26"
                        />
                    </label>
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

const SEASON_STATUSES = ['ACTIVE', 'CLOSED'] as const;
type SortField = 'code' | 'brand' | 'year' | 'season_type' | 'status';
type SortDir = 'asc' | 'desc';

export default function SeasonsPage() {
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const pageSize = 50;

    const [query, setQuery] = useState('');
    const [brandFilter, setBrandFilter] = useState<Brand | ''>('');
    const [typeFilter, setTypeFilter] = useState<SeasonType | ''>('');
    const [statusFilter, setStatusFilter] = useState<SeasonStatus | ''>('');

    const [sortField, setSortField] = useState<SortField>('year');
    const [sortDir, setSortDir] = useState<SortDir>('desc');

    const [formOpen, setFormOpen] = useState(false);
    const [editSeason, setEditSeason] = useState<Season | null>(null);
    const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
    const [closeTarget, setCloseTarget] = useState<Season | null>(null);

    const fetchSeasons = useCallback(async () => {
        setLoading(true);
        const filters: SeasonFilters = {};
        if (query) filters.query = query;
        if (brandFilter) filters.brand = brandFilter;
        if (typeFilter) filters.season_type = typeFilter;
        if (statusFilter) filters.status = statusFilter;

        const result = await searchSeasons(filters, page, pageSize);
        if (result.success) {
            setSeasons(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [query, brandFilter, typeFilter, statusFilter, page]);

    useEffect(() => {
        fetchSeasons();
    }, [fetchSeasons]);

    function handleSort(field: SortField) {
        if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        else {
            setSortField(field);
            setSortDir('asc');
        }
    }

    const sorted = [...seasons].sort((a, b) => {
        const aVal = a[sortField] ?? '';
        const bVal = b[sortField] ?? '';
        const cmp = String(aVal).localeCompare(String(bVal));
        return sortDir === 'asc' ? cmp : -cmp;
    });

    async function handleClose() {
        if (!closeTarget) return;
        await closeSeason(closeTarget.id);
        setCloseConfirmOpen(false);
        setCloseTarget(null);
        fetchSeasons();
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
                <h1 className="text-lg font-semibold text-gray-900">시즌 관리</h1>
                <button
                    onClick={() => {
                        setEditSeason(null);
                        setFormOpen(true);
                    }}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                >
                    + 시즌 등록
                </button>
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                    placeholder="검색 (시즌코드, FY코드)"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                    }}
                    className="w-48 rounded border px-2 py-1"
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
                    value={typeFilter}
                    onChange={(e) => {
                        setTypeFilter(e.target.value as SeasonType | '');
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 유형</option>
                    {SEASON_TYPES.map((t) => (
                        <option key={t} value={t}>
                            {t}
                        </option>
                    ))}
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value as SeasonStatus | '');
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 상태</option>
                    {SEASON_STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : seasons.length === 0 ? (
                <p className="text-xs text-gray-500">시즌이 없습니다.</p>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b text-gray-600">
                                    <SortHeader field="code" label="시즌 코드" />
                                    <SortHeader field="brand" label="브랜드" />
                                    <SortHeader field="year" label="연도" />
                                    <SortHeader field="season_type" label="유형" />
                                    <th className="pb-2 text-left">FY코드</th>
                                    <SortHeader field="status" label="상태" />
                                    <th className="pb-2 text-left">액션</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map((s) => (
                                    <tr key={s.id} className="border-b hover:bg-gray-50">
                                        <td className="py-1.5 font-mono">{s.code}</td>
                                        <td className="py-1.5">{s.brand}</td>
                                        <td className="py-1.5">{s.year}</td>
                                        <td className="py-1.5">{s.season_type}</td>
                                        <td className="py-1.5">{s.fy_code ?? '-'}</td>
                                        <td className="py-1.5">
                                            <span
                                                className={`rounded px-1.5 py-0.5 ${s.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                                            >
                                                {s.status}
                                            </span>
                                        </td>
                                        <td className="space-x-1 py-1.5">
                                            {s.status === 'ACTIVE' && (
                                                <>
                                                    <button
                                                        onClick={() => {
                                                            setEditSeason(s);
                                                            setFormOpen(true);
                                                        }}
                                                        className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                                    >
                                                        수정
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setCloseTarget(s);
                                                            setCloseConfirmOpen(true);
                                                        }}
                                                        className="rounded border px-2 py-0.5 text-red-600 hover:bg-red-50"
                                                    >
                                                        마감
                                                    </button>
                                                </>
                                            )}
                                            {s.status === 'CLOSED' && (
                                                <span className="text-gray-400">마감됨</span>
                                            )}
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
            <SeasonFormDialog
                open={formOpen}
                season={editSeason}
                onClose={() => setFormOpen(false)}
                onSaved={fetchSeasons}
            />
            <ConfirmationDialog
                open={closeConfirmOpen}
                title="시즌 마감"
                message={`"${closeTarget?.code}" 시즌을 마감하시겠습니까?\n\n⚠️ 마감 후 이 시즌의 모든 관련 데이터가 읽기 전용이 됩니다.\n이 작업은 되돌릴 수 없습니다.`}
                confirmLabel="마감"
                onConfirm={handleClose}
                onCancel={() => {
                    setCloseConfirmOpen(false);
                    setCloseTarget(null);
                }}
            />
        </div>
    );
}
