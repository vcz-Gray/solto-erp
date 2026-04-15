'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { BRANDS } from '@solto/shared';
import type { Supplier, Brand, ActiveStatus } from '@solto/shared';
import {
    Badge,
    Button,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Input,
    Label,
    VirtualDataTable,
} from '@solto/ui';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
    searchSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    type SupplierFilters,
} from '@/actions/suppliers';
import { ConfirmDialog } from '@/components/confirm-dialog';

const PO_FORMATS = ['PDF', 'XLS', 'XLSX', 'EMAIL', 'IMG'] as const;

const columns: ColumnDef<Supplier, unknown>[] = [
    { accessorKey: 'name', header: '업체명' },
    { accessorKey: 'short_name', header: '약칭' },
    { accessorKey: 'country', header: '국가', cell: ({ row }) => row.original.country ?? '-' },
    {
        accessorKey: 'brand_domain',
        header: '브랜드',
        cell: ({ row }) => (
            <div className="flex gap-1">
                {(row.original.brand_domain ?? []).map((b: string) => (
                    <Badge key={b} variant="outline" className="text-xs">
                        {b}
                    </Badge>
                ))}
            </div>
        ),
    },
    {
        accessorKey: 'payment_terms',
        header: '결제조건',
        cell: ({ row }) => row.original.payment_terms ?? '-',
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => (
            <Badge variant={row.original.status === 'ACTIVE' ? 'default' : 'secondary'}>
                {row.original.status}
            </Badge>
        ),
    },
];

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
    const [name, setName] = useState('');
    const [shortName, setShortName] = useState('');
    const [country, setCountry] = useState('');
    const [region, setRegion] = useState('');
    const [brandDomain, setBrandDomain] = useState<Brand[]>([]);
    const [poFormat, setPoFormat] = useState('');
    const [paymentTerms, setPaymentTerms] = useState('');
    const [contactName, setContactName] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [sapVendorNo, setSapVendorNo] = useState('');
    const [status, setStatus] = useState<ActiveStatus>('ACTIVE');

    useEffect(() => {
        if (open) {
            setName(supplier?.name ?? '');
            setShortName(supplier?.short_name ?? '');
            setCountry(supplier?.country ?? '');
            setRegion(supplier?.region ?? '');
            setBrandDomain((supplier?.brand_domain ?? []) as Brand[]);
            setPoFormat(supplier?.po_format ?? '');
            setPaymentTerms(supplier?.payment_terms ?? '');
            setContactName(supplier?.contact_name ?? '');
            setContactEmail(supplier?.contact_email ?? '');
            setSapVendorNo(supplier?.sap_vendor_no ?? '');
            setStatus((supplier?.status ?? 'ACTIVE') as ActiveStatus);
            setError('');
        }
    }, [open, supplier]);

    function toggleBrand(b: Brand) {
        setBrandDomain((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim() || !shortName.trim()) {
            setError('업체명과 약칭은 필수입니다');
            return;
        }
        setSaving(true);
        setError('');
        const payload: Record<string, unknown> = {
            name: name.trim(),
            short_name: shortName.trim(),
            country: country || null,
            region: region || null,
            brand_domain: brandDomain,
            po_format: poFormat || null,
            payment_terms: paymentTerms || null,
            contact_name: contactName || null,
            contact_email: contactEmail || null,
            sap_vendor_no: sapVendorNo || null,
        };
        if (supplier) payload.status = status;
        const result = supplier
            ? await updateSupplier(supplier.id, payload)
            : await createSupplier(payload);
        setSaving(false);
        if (!result.success) {
            setError(result.message);
            return;
        }
        onSaved();
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) onClose();
            }}
        >
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{supplier ? '업체 수정' : '업체 등록'}</DialogTitle>
                </DialogHeader>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label>업체명 *</Label>
                        <Input value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                        <Label>약칭 *</Label>
                        <Input
                            value={shortName}
                            onChange={(e) => setShortName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>국가</Label>
                        <Input value={country} onChange={(e) => setCountry(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>지역</Label>
                        <Input value={region} onChange={(e) => setRegion(e.target.value)} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                        <Label>브랜드 도메인</Label>
                        <div className="flex gap-3">
                            {BRANDS.map((b) => (
                                <label key={b} className="flex items-center gap-1.5 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={brandDomain.includes(b)}
                                        onChange={() => toggleBrand(b)}
                                        className="rounded border"
                                    />
                                    {b}
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label>PO 형식</Label>
                        <Select
                            value={poFormat || 'NONE'}
                            onValueChange={(v) => setPoFormat(v === 'NONE' ? '' : v)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NONE">선택 안함</SelectItem>
                                {PO_FORMATS.map((f) => (
                                    <SelectItem key={f} value={f}>
                                        {f}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>결제 조건</Label>
                        <Input
                            value={paymentTerms}
                            onChange={(e) => setPaymentTerms(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>담당자명</Label>
                        <Input
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>이메일</Label>
                        <Input
                            type="email"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>SAP 벤더 번호</Label>
                        <Input
                            value={sapVendorNo}
                            onChange={(e) => setSapVendorNo(e.target.value)}
                        />
                    </div>
                    {supplier && (
                        <div className="space-y-1.5">
                            <Label>상태</Label>
                            <Select
                                value={status}
                                onValueChange={(v) => setStatus(v as ActiveStatus)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                                    <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    <DialogFooter className="col-span-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            취소
                        </Button>
                        <Button type="submit" disabled={saving}>
                            {saving ? '저장 중...' : '저장'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function SuppliersPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [brandFilter, setBrandFilter] = useState<Brand | 'ALL'>('ALL');
    const [statusFilter, setStatusFilter] = useState<ActiveStatus | 'ALL'>('ALL');
    const [formOpen, setFormOpen] = useState(false);
    const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

    const fetchSuppliers = useCallback(async () => {
        setLoading(true);
        const filters: SupplierFilters = {};
        if (brandFilter !== 'ALL') filters.brand_domain = brandFilter;
        if (statusFilter !== 'ALL') filters.status = statusFilter;
        const result = await searchSuppliers(filters, 1, 200);
        if (result.success) setSuppliers(result.data.data);
        setLoading(false);
    }, [brandFilter, statusFilter]);

    useEffect(() => {
        fetchSuppliers();
    }, [fetchSuppliers]);

    async function handleDelete() {
        if (!deleteTarget) return;
        const result = await deleteSupplier(deleteTarget.id);
        if (result.success) {
            toast.success('업체가 삭제되었습니다');
            fetchSuppliers();
        } else toast.error(result.message);
        setDeleteTarget(null);
    }

    const columnsWithActions: ColumnDef<Supplier, unknown>[] = [
        ...columns,
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => {
                const s = row.original;
                return (
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setEditSupplier(s);
                                setFormOpen(true);
                            }}
                        >
                            수정
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(s)}
                        >
                            삭제
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">업체 관리</h1>
                <Button
                    size="sm"
                    onClick={() => {
                        setEditSupplier(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus className="mr-1 size-4" />
                    업체 등록
                </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Select
                    value={brandFilter}
                    onValueChange={(v) => setBrandFilter(v as Brand | 'ALL')}
                >
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue />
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
                    value={statusFilter}
                    onValueChange={(v) => setStatusFilter(v as ActiveStatus | 'ALL')}
                >
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 상태</SelectItem>
                        <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                        <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columnsWithActions}
                    data={suppliers}
                    loading={loading}
                    emptyMessage="업체가 없습니다"
                />
            </div>
            <SupplierFormDialog
                open={formOpen}
                supplier={editSupplier}
                onClose={() => setFormOpen(false)}
                onSaved={() => {
                    setFormOpen(false);
                    fetchSuppliers();
                    toast.success(editSupplier ? '업체가 수정되었습니다' : '업체가 등록되었습니다');
                }}
            />
            <ConfirmDialog
                open={!!deleteTarget}
                onOpenChange={(v) => {
                    if (!v) setDeleteTarget(null);
                }}
                title="업체 삭제"
                description={`"${deleteTarget?.name}" 업체를 삭제하시겠습니까?`}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
