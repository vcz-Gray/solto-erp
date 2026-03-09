'use client';

import { useEffect, useState, useCallback } from 'react';
import { BRANDS, PRODUCT_TYPES, PRODUCT_STATUSES } from '@solto/shared';
import type { Product, Brand, ProductType, ProductStatus } from '@solto/shared';
import {
    searchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    type ProductFilters,
} from '@/actions/products';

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
// ProductFormDialog
// ---------------------------------------------------------------------------

function ProductFormDialog({
    open,
    product,
    onClose,
    onSaved,
}: {
    open: boolean;
    product: Product | null;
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
            brand: fd.get('brand') as string,
            product_type: fd.get('product_type') as string,
            thickness_mm: fd.get('thickness_mm') ? Number(fd.get('thickness_mm')) : null,
            width_cm: fd.get('width_cm') ? Number(fd.get('width_cm')) : null,
            backing_type: (fd.get('backing_type') as string) || null,
            is_double_sided: fd.get('is_double_sided') === 'on',
            coach_t_code: (fd.get('coach_t_code') as string) || null,
            moq: fd.get('moq') ? Number(fd.get('moq')) : null,
            unit: fd.get('unit') as string,
        };

        if (product) {
            payload.status = fd.get('status') as string;
        }

        const result = product
            ? await updateProduct(product.id, payload)
            : await createProduct(payload);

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
                    {product ? '제품 수정' : '제품 등록'}
                </h3>
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
                    <label className="col-span-2 flex flex-col gap-1">
                        <span className="text-gray-600">제품명 *</span>
                        <input
                            name="canonical_name"
                            defaultValue={product?.canonical_name ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">브랜드 *</span>
                        <select
                            name="brand"
                            defaultValue={product?.brand ?? 'MK'}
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
                        <span className="text-gray-600">제품 유형 *</span>
                        <select
                            name="product_type"
                            defaultValue={product?.product_type ?? 'SIGNATURE'}
                            className="rounded border px-2 py-1"
                        >
                            {PRODUCT_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">두께 (mm)</span>
                        <input
                            name="thickness_mm"
                            type="number"
                            step="0.01"
                            defaultValue={product?.thickness_mm ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">폭 (cm)</span>
                        <input
                            name="width_cm"
                            type="number"
                            step="0.1"
                            defaultValue={product?.width_cm ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">백킹 타입</span>
                        <input
                            name="backing_type"
                            defaultValue={product?.backing_type ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">Coach T코드</span>
                        <input
                            name="coach_t_code"
                            defaultValue={product?.coach_t_code ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">MOQ</span>
                        <input
                            name="moq"
                            type="number"
                            defaultValue={product?.moq ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">단위</span>
                        <select
                            name="unit"
                            defaultValue={product?.unit ?? 'M'}
                            className="rounded border px-2 py-1"
                        >
                            <option value="M">M</option>
                            <option value="YD">YD</option>
                            <option value="KG">KG</option>
                        </select>
                    </label>
                    <label className="flex items-center gap-2">
                        <input
                            name="is_double_sided"
                            type="checkbox"
                            defaultChecked={product?.is_double_sided ?? false}
                        />
                        <span className="text-gray-600">양면</span>
                    </label>
                    {product && (
                        <label className="flex flex-col gap-1">
                            <span className="text-gray-600">상태</span>
                            <select
                                name="status"
                                defaultValue={product.status}
                                className="rounded border px-2 py-1"
                            >
                                {PRODUCT_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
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

type SortField =
    | 'internal_code'
    | 'canonical_name'
    | 'brand'
    | 'product_type'
    | 'status'
    | 'created_at';
type SortDir = 'asc' | 'desc';

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const pageSize = 50;

    // Filters
    const [query, setQuery] = useState('');
    const [brandFilter, setBrandFilter] = useState<Brand | ''>('');
    const [typeFilter, setTypeFilter] = useState<ProductType | ''>('');
    const [statusFilter, setStatusFilter] = useState<ProductStatus | ''>('');

    // Sort
    const [sortField, setSortField] = useState<SortField>('created_at');
    const [sortDir, setSortDir] = useState<SortDir>('desc');

    // Dialogs
    const [formOpen, setFormOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<Product | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
    const [confirmAction, setConfirmAction] = useState<'delete' | 'deactivate'>('delete');

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        const filters: ProductFilters = {};
        if (query) filters.query = query;
        if (brandFilter) filters.brand = brandFilter;
        if (typeFilter) filters.product_type = typeFilter;
        if (statusFilter) filters.status = statusFilter;

        const result = await searchProducts(filters, page, pageSize);
        if (result.success) {
            setProducts(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [query, brandFilter, typeFilter, statusFilter, page]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    function handleSort(field: SortField) {
        if (sortField === field) {
            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir('asc');
        }
    }

    // Client-side sort (server already returns data, we sort locally for UX)
    const sorted = [...products].sort((a, b) => {
        const aVal = a[sortField] ?? '';
        const bVal = b[sortField] ?? '';
        const cmp = String(aVal).localeCompare(String(bVal));
        return sortDir === 'asc' ? cmp : -cmp;
    });

    function openCreate() {
        setEditProduct(null);
        setFormOpen(true);
    }

    function openEdit(p: Product) {
        setEditProduct(p);
        setFormOpen(true);
    }

    function requestDelete(p: Product) {
        setConfirmTarget(p);
        setConfirmAction('delete');
        setConfirmOpen(true);
    }

    function requestDeactivate(p: Product) {
        setConfirmTarget(p);
        setConfirmAction('deactivate');
        setConfirmOpen(true);
    }

    async function handleConfirm() {
        if (!confirmTarget) return;
        if (confirmAction === 'delete') {
            await deleteProduct(confirmTarget.id);
        } else {
            await updateProduct(confirmTarget.id, { status: 'INACTIVE' });
        }
        setConfirmOpen(false);
        setConfirmTarget(null);
        fetchProducts();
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
                <h1 className="text-lg font-semibold text-gray-900">제품 관리</h1>
                <button
                    onClick={openCreate}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                >
                    + 제품 등록
                </button>
            </div>

            {/* Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                    placeholder="검색 (코드, 제품명, T코드, 별칭)"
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
                    value={typeFilter}
                    onChange={(e) => {
                        setTypeFilter(e.target.value as ProductType | '');
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 유형</option>
                    {PRODUCT_TYPES.map((t) => (
                        <option key={t} value={t}>
                            {t}
                        </option>
                    ))}
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value as ProductStatus | '');
                        setPage(1);
                    }}
                    className="rounded border px-2 py-1"
                >
                    <option value="">전체 상태</option>
                    {PRODUCT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>

            {/* Table */}
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : products.length === 0 ? (
                <p className="text-xs text-gray-500">제품이 없습니다.</p>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b text-gray-600">
                                    <SortHeader field="internal_code" label="코드" />
                                    <SortHeader field="canonical_name" label="제품명" />
                                    <SortHeader field="brand" label="브랜드" />
                                    <SortHeader field="product_type" label="유형" />
                                    <th className="pb-2 text-left">두께</th>
                                    <th className="pb-2 text-left">폭</th>
                                    <th className="pb-2 text-left">T코드</th>
                                    <SortHeader field="status" label="상태" />
                                    <th className="pb-2 text-left">액션</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sorted.map((p) => (
                                    <tr key={p.id} className="border-b hover:bg-gray-50">
                                        <td className="py-1.5 font-mono">{p.internal_code}</td>
                                        <td className="py-1.5">{p.canonical_name}</td>
                                        <td className="py-1.5">{p.brand}</td>
                                        <td className="py-1.5">{p.product_type}</td>
                                        <td className="py-1.5">{p.thickness_mm ?? '-'}</td>
                                        <td className="py-1.5">{p.width_cm ?? '-'}</td>
                                        <td className="py-1.5">{p.coach_t_code ?? '-'}</td>
                                        <td className="py-1.5">
                                            <span
                                                className={`rounded px-1.5 py-0.5 ${
                                                    p.status === 'ACTIVE'
                                                        ? 'bg-green-100 text-green-700'
                                                        : p.status === 'DEVELOPING'
                                                          ? 'bg-yellow-100 text-yellow-700'
                                                          : 'bg-gray-100 text-gray-600'
                                                }`}
                                            >
                                                {p.status}
                                            </span>
                                        </td>
                                        <td className="space-x-1 py-1.5">
                                            <button
                                                onClick={() => openEdit(p)}
                                                className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                            >
                                                수정
                                            </button>
                                            {p.status === 'ACTIVE' && (
                                                <button
                                                    onClick={() => requestDeactivate(p)}
                                                    className="rounded border px-2 py-0.5 text-yellow-600 hover:bg-yellow-50"
                                                >
                                                    비활성화
                                                </button>
                                            )}
                                            <button
                                                onClick={() => requestDelete(p)}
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
            <ProductFormDialog
                open={formOpen}
                product={editProduct}
                onClose={() => setFormOpen(false)}
                onSaved={fetchProducts}
            />
            <ConfirmationDialog
                open={confirmOpen}
                title={confirmAction === 'delete' ? '제품 삭제' : '제품 비활성화'}
                message={
                    confirmAction === 'delete'
                        ? `"${confirmTarget?.canonical_name}" 제품을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`
                        : `"${confirmTarget?.canonical_name}" 제품을 비활성화하시겠습니까?`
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
