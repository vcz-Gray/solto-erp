'use client';

import { useEffect, useState, useCallback } from 'react';
import { BRANDS } from '@solto/shared';
import type { Supplier, Brand, ActiveStatus } from '@solto/shared';
import {
    searchSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    type SupplierFilters,
} from '@/actions/suppliers';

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
// SupplierFormDialog
// ---------------------------------------------------------------------------

const PO_FORMATS = ['PDF', 'XLS', 'XLSX', 'EMAIL', 'IMG'] as const;

function SupplierFormDialog({
    open,
    supplier,
    onClose,
    onSaved,
}: {
    open: boolean;
    supplier: Supplier | null;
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
        const brandDomain = BRANDS.filter((b) => fd.get(`brand_${b}`) === 'on');

        const payload: Record<string, unknown> = {
            name: fd.get('name') as string,
            short_name: fd.get('short_name') as string,
            country: (fd.get('country') as string) || null,
            region: (fd.get('region') as string) || null,
            brand_domain: brandDomain,
            po_format: (fd.get('po_format') as string) || null,
            payment_terms: (fd.get('payment_terms') as string) || null,
            contact_email: (fd.get('contact_email') as string) || null,
            contact_name: (fd.get('contact_name') as string) || null,
            sap_vendor_no: (fd.get('sap_vendor_no') as string) || null,
        };

        if (supplier) {
            payload.status = fd.get('status') as string;
        }

        const result = supplier
            ? await updateSupplier(supplier.id, payload)
            : await createSupplier(payload);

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
            <div className="w-full max-w-lg rounded bg-white p-5 shadow-lg">
                <h3 className="mb-3 text-sm font-semibold text-gray-900">
                    {supplier ? '업체 수정' : '업체 등록'}
                </h3>
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">업체명 *</span>
                        <input
                            name="name"
                            defaultValue={supplier?.name ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">약칭 *</span>
                        <input
                            name="short_name"
                            defaultValue={supplier?.short_name ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">국가</span>
                        <input
                            name="country"
                            defaultValue={supplier?.country ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">지역</span>
                        <input
                            name="region"
                            defaultValue={supplier?.region ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <div className="col-span-2 flex flex-col gap-1">
                        <span className="text-gray-600">브랜드 도메인</span>
                        <div className="flex gap-3">
                            {BRANDS.map((b) => (
                                <label key={b} className="flex items-center gap-1">
                                    <input
                                        name={`brand_${b}`}
                                        type="checkbox"
                                        defaultChecked={
                                            supplier?.brand_domain?.includes(b) ?? false
                                        }
                                    />
                                    <span>{b}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">PO 형식</span>
                        <select
                            name="po_format"
                            defaultValue={supplier?.po_format ?? ''}
                            className="rounded border px-2 py-1"
                        >
                            <option value="">선택 안함</option>
                            {PO_FORMATS.map((f) => (
                                <option key={f} value={f}>
                                    {f}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">결제 조건</span>
                        <input
                            name="payment_terms"
                            defaultValue={supplier?.payment_terms ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">담당자명</span>
                        <input
                            name="contact_name"
                            defaultValue={supplier?.contact_name ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">이메일</span>
                        <input
                            name="contact_email"
                            type="email"
                            defaultValue={supplier?.contact_email ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">SAP 벤더 번호</span>
                        <input
                            name="sap_vendor_no"
                            defaultValue={supplier?.sap_vendor_no ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    {supplier && (
                        <label className="flex flex-col gap-1">
                            <span className="text-gray-600">상태</span>
                            <select
                                name="status"
                                defaultValue={supplier.status}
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
type SortField = 'name' | 'short_name' | 'country' | 'status' | 'created_at';
type SortDir = 'asc' | 'desc';

export default function SuppliersPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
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
    const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirmTarget, setConfirmTarget] = useState<Supplier | null>(null);
    const [confirmAction, setConfirmAction] = useState<'delete' | 'deactivate'>('delete');

    const fetchSuppliers = useCallback(async () => {
        setLoading(true);
        const filters: SupplierFilters = {};
        if (query) filters.query = query;
        if (brandFilter) filters.brand_domain = brandFilter;
        if (statusFilter) filters.status = statusFilter;

        const result = await searchSuppliers(filters, page, pageSize);
        if (result.success) {
            setSuppliers(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [query, brandFilter, statusFilter, page]);

    useEffect(() => {
        fetchSuppliers();
    }, [fetchSuppliers]);

    function handleSort(field: SortField) {
        if (sortField === field) {
            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir('asc');
        }
    }

    const sorted = [...suppliers].sort((a, b) => {
        const aVal = a[sortField] ?? '';
        const bVal = b[sortField] ?? '';
        const cmp = String(aVal).localeCompare(String(bVal));
        return sortDir === 'asc' ? cmp : -cmp;
    });

    function openCreate() {
        setEditSupplier(null);
        setFormOpen(true);
    }

    function openEdit(s: Supplier) {
        setEditSupplier(s);
        setFormOpen(true);
    }

    function requestDelete(s: Supplier) {
        setConfirmTarget(s);
        setConfirmAction('delete');
        setConfirmOpen(true);
    }

    function requestDeactivate(s: Supplier) {
        setConfirmTarget(s);
        setConfirmAction('deactivate');
        setConfirmOpen(true);
    }

    async function handleConfirm() {
        if (!confirmTarget) return;
        if (confirmAction === 'delete') {
            await deleteSupplier(confirmTarget.id);
        } else {
            await updateSupplier(confirmTarget.id, { status: 'INACTIVE' });
        }
        setConfirmOpen(false);
        setConfirmTarget(null);
        fetchSuppliers();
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
                <h1 className="text-lg font-semibold text-gray-900">업체 관리</h1>
                <button
                    onClick={openCreate}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                >
                    + 업체 등록
                </button>
            </div>

            {/* Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                    placeholder="검색 (업체명, 약칭, SAP번호)"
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
            ) : suppliers.length === 0 ? (
                <p className="text-xs text-gray-500">업체가 없습니다.</p>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b text-gray-600">
                                    <SortHeader field="name" label="업체명" />
                                    <SortHeader field="short_name" label="약칭" />
                                    <SortHeader field="country" label="국가" />
                                    <th className="pb-2 text-left">브랜드</th>
                                    <th className="pb-2 text-left">PO형식</th>
                                    <th className="pb-2 text-left">담당자</th>
                                    <SortHeader field="status" label="상태" />
                                    <th className="pb-2 text-left">액션</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map((s) => (
                                    <tr key={s.id} className="border-b hover:bg-gray-50">
                                        <td className="py-1.5">{s.name}</td>
                                        <td className="py-1.5">{s.short_name}</td>
                                        <td className="py-1.5">{s.country ?? '-'}</td>
                                        <td className="py-1.5">
                                            {s.brand_domain?.length > 0
                                                ? s.brand_domain.join(', ')
                                                : '-'}
                                        </td>
                                        <td className="py-1.5">{s.po_format ?? '-'}</td>
                                        <td className="py-1.5">{s.contact_name ?? '-'}</td>
                                        <td className="py-1.5">
                                            <span
                                                className={`rounded px-1.5 py-0.5 ${
                                                    s.status === 'ACTIVE'
                                                        ? 'bg-green-100 text-green-700'
                                                        : 'bg-gray-100 text-gray-600'
                                                }`}
                                            >
                                                {s.status}
                                            </span>
                                        </td>
                                        <td className="space-x-1 py-1.5">
                                            <button
                                                onClick={() => openEdit(s)}
                                                className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                            >
                                                수정
                                            </button>
                                            {s.status === 'ACTIVE' && (
                                                <button
                                                    onClick={() => requestDeactivate(s)}
                                                    className="rounded border px-2 py-0.5 text-yellow-600 hover:bg-yellow-50"
                                                >
                                                    비활성화
                                                </button>
                                            )}
                                            <button
                                                onClick={() => requestDelete(s)}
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
            <SupplierFormDialog
                open={formOpen}
                supplier={editSupplier}
                onClose={() => setFormOpen(false)}
                onSaved={fetchSuppliers}
            />
            <ConfirmationDialog
                open={confirmOpen}
                title={confirmAction === 'delete' ? '업체 삭제' : '업체 비활성화'}
                message={
                    confirmAction === 'delete'
                        ? `"${confirmTarget?.name}" 업체를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`
                        : `"${confirmTarget?.name}" 업체를 비활성화하시겠습니까?`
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
