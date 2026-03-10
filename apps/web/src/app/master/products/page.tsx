'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { BRANDS, PRODUCT_TYPES, PRODUCT_STATUSES } from '@solto/shared';
import type { Product, Brand, ProductType, ProductStatus } from '@solto/shared';
import {
    Badge,
    Button,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
    searchProducts,
    deleteProduct,
    updateProduct,
    type ProductFilters,
} from '@/actions/products';
import { DataTable } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ProductFormDialog } from './_components/product-form-dialog';
import { ProductAliasDialog } from './_components/product-alias-dialog';

// ─── Column definitions ──────────────────────────────────────────────────────

const columns: ColumnDef<Product, unknown>[] = [
    {
        accessorKey: 'internal_code',
        header: '코드',
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.internal_code}</span>,
    },
    { accessorKey: 'canonical_name', header: '제품명' },
    {
        accessorKey: 'brand',
        header: '브랜드',
        cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
    },
    { accessorKey: 'product_type', header: '유형' },
    {
        accessorKey: 'thickness_mm',
        header: '두께(mm)',
        cell: ({ row }) => row.original.thickness_mm ?? '-',
    },
    { accessorKey: 'width_cm', header: '폭(cm)', cell: ({ row }) => row.original.width_cm ?? '-' },
    {
        accessorKey: 'coach_t_code',
        header: 'T코드',
        cell: ({ row }) => row.original.coach_t_code ?? '-',
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => {
            const s = row.original.status;
            const variant =
                s === 'ACTIVE' ? 'default' : s === 'DEVELOPING' ? 'secondary' : 'outline';
            return <Badge variant={variant}>{s}</Badge>;
        },
    },
];

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [_total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const pageSize = 50;

    // Filters
    const [brandFilter, setBrandFilter] = useState<Brand | 'ALL'>('ALL');
    const [typeFilter, setTypeFilter] = useState<ProductType | 'ALL'>('ALL');
    const [statusFilter, setStatusFilter] = useState<ProductStatus | 'ALL'>('ALL');

    // Dialogs
    const [formOpen, setFormOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<Product | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
    const [aliasProduct, setAliasProduct] = useState<Product | null>(null);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        const filters: ProductFilters = {};
        if (brandFilter !== 'ALL') filters.brand = brandFilter;
        if (typeFilter !== 'ALL') filters.product_type = typeFilter;
        if (statusFilter !== 'ALL') filters.status = statusFilter;

        const result = await searchProducts(filters, page, pageSize);
        if (result.success) {
            setProducts(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [brandFilter, typeFilter, statusFilter, page]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    function openCreate() {
        setEditProduct(null);
        setFormOpen(true);
    }

    function openEdit(p: Product) {
        setEditProduct(p);
        setFormOpen(true);
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        const result = await deleteProduct(deleteTarget.id);
        if (result.success) {
            toast.success('제품이 삭제되었습니다');
            fetchProducts();
        } else {
            toast.error(result.message);
        }
        setDeleteTarget(null);
    }

    async function handleDeactivate(p: Product) {
        const result = await updateProduct(p.id, { status: 'INACTIVE' });
        if (result.success) {
            toast.success('제품이 비활성화되었습니다');
            fetchProducts();
        } else {
            toast.error(result.message);
        }
    }

    // 액션 컬럼 추가
    const columnsWithActions: ColumnDef<Product, unknown>[] = [
        ...columns,
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => {
                const p = row.original;
                return (
                    <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                            수정
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setAliasProduct(p)}>
                            별칭
                        </Button>
                        {p.status === 'ACTIVE' && (
                            <Button variant="ghost" size="sm" onClick={() => handleDeactivate(p)}>
                                비활성화
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(p)}
                        >
                            삭제
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">제품 관리</h1>
                <Button size="sm" onClick={openCreate}>
                    <Plus className="mr-1 size-4" />
                    제품 등록
                </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
                <Select
                    value={brandFilter}
                    onValueChange={(v) => {
                        setBrandFilter(v as Brand | 'ALL');
                        setPage(1);
                    }}
                >
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 브랜드</SelectItem>
                        {BRANDS.map((b) => (
                            <SelectItem key={b} value={b}>
                                {b}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={typeFilter}
                    onValueChange={(v) => {
                        setTypeFilter(v as ProductType | 'ALL');
                        setPage(1);
                    }}
                >
                    <SelectTrigger className="w-[140px] h-8">
                        <SelectValue placeholder="유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 유형</SelectItem>
                        {PRODUCT_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                                {t}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={statusFilter}
                    onValueChange={(v) => {
                        setStatusFilter(v as ProductStatus | 'ALL');
                        setPage(1);
                    }}
                >
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 상태</SelectItem>
                        {PRODUCT_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                                {s}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Table */}
            <DataTable
                columns={columnsWithActions}
                data={products}
                searchKey="canonical_name"
                searchPlaceholder="제품명, 코드, T코드 검색..."
                loading={loading}
                pageSize={pageSize}
                emptyMessage="제품이 없습니다"
                emptyDescription="새 제품을 등록해 주세요"
            />

            {/* Dialogs */}
            <ProductFormDialog
                open={formOpen}
                product={editProduct}
                onClose={() => setFormOpen(false)}
                onSaved={() => {
                    setFormOpen(false);
                    fetchProducts();
                    toast.success(editProduct ? '제품이 수정되었습니다' : '제품이 등록되었습니다');
                }}
            />
            <ConfirmDialog
                open={!!deleteTarget}
                onOpenChange={(v) => {
                    if (!v) setDeleteTarget(null);
                }}
                title="제품 삭제"
                description={`"${deleteTarget?.canonical_name}" 제품을 삭제하시겠습니까?`}
                variant="destructive"
                onConfirm={handleDelete}
            />
            <ProductAliasDialog
                open={!!aliasProduct}
                product={aliasProduct}
                onClose={() => setAliasProduct(null)}
            />
        </div>
    );
}
