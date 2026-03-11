'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { BRANDS } from '@solto/shared';
import type { Color, Brand, ActiveStatus } from '@solto/shared';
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
    searchColors,
    createColor,
    updateColor,
    deleteColor,
    type ColorFilters,
} from '@/actions/colors';
import { ConfirmDialog } from '@/components/confirm-dialog';

// ─── Column definitions ──────────────────────────────────────────────────────

const columns: ColumnDef<Color, unknown>[] = [
    { accessorKey: 'canonical_name', header: '칼라명' },
    {
        accessorKey: 'p_code',
        header: 'P코드',
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.p_code ?? '-'}</span>,
    },
    {
        accessorKey: 'hex_code',
        header: 'HEX',
        cell: ({ row }) => {
            const hex = row.original.hex_code;
            if (!hex) return '-';
            return (
                <span className="inline-flex items-center gap-1.5">
                    <span
                        className="inline-block size-3 rounded border"
                        style={{ backgroundColor: hex }}
                    />
                    <span className="font-mono text-xs">{hex}</span>
                </span>
            );
        },
    },
    {
        accessorKey: 'brand',
        header: '브랜드',
        cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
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

// ─── Color Form Dialog ───────────────────────────────────────────────────────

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
    const [canonicalName, setCanonicalName] = useState('');
    const [pCode, setPCode] = useState('');
    const [hexCode, setHexCode] = useState('');
    const [brand, setBrand] = useState<Brand>('MK');
    const [status, setStatus] = useState<ActiveStatus>('ACTIVE');

    useEffect(() => {
        if (open) {
            setCanonicalName(color?.canonical_name ?? '');
            setPCode(color?.p_code ?? '');
            setHexCode(color?.hex_code ?? '');
            setBrand(color?.brand ?? 'MK');
            setStatus(color?.status ?? 'ACTIVE');
            setError('');
        }
    }, [open, color]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!canonicalName.trim()) {
            setError('칼라명은 필수입니다');
            return;
        }
        setSaving(true);
        setError('');

        const payload: Record<string, unknown> = {
            canonical_name: canonicalName.trim(),
            p_code: pCode || null,
            hex_code: hexCode || null,
            brand,
        };
        if (color) payload.status = status;

        const result = color ? await updateColor(color.id, payload) : await createColor(payload);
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
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{color ? '칼라 수정' : '칼라 등록'}</DialogTitle>
                </DialogHeader>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                        <Label>칼라명 *</Label>
                        <Input
                            value={canonicalName}
                            onChange={(e) => setCanonicalName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>P코드</Label>
                        <Input
                            placeholder="PXXXXX"
                            value={pCode}
                            onChange={(e) => setPCode(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>HEX 코드</Label>
                        <Input
                            placeholder="#000000"
                            value={hexCode}
                            onChange={(e) => setHexCode(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>브랜드 *</Label>
                        <Select value={brand} onValueChange={(v) => setBrand(v as Brand)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {BRANDS.map((b) => (
                                    <SelectItem key={b} value={b}>
                                        {b}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    {color && (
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

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ColorsPage() {
    const [colors, setColors] = useState<Color[]>([]);
    const [loading, setLoading] = useState(true);
    const [brandFilter, setBrandFilter] = useState<Brand | 'ALL'>('ALL');
    const [statusFilter, setStatusFilter] = useState<ActiveStatus | 'ALL'>('ALL');
    const [formOpen, setFormOpen] = useState(false);
    const [editColor, setEditColor] = useState<Color | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Color | null>(null);

    const fetchColors = useCallback(async () => {
        setLoading(true);
        const filters: ColorFilters = {};
        if (brandFilter !== 'ALL') filters.brand = brandFilter;
        if (statusFilter !== 'ALL') filters.status = statusFilter;
        const result = await searchColors(filters, 1, 200);
        if (result.success) setColors(result.data.data);
        setLoading(false);
    }, [brandFilter, statusFilter]);

    useEffect(() => {
        fetchColors();
    }, [fetchColors]);

    async function handleDelete() {
        if (!deleteTarget) return;
        const result = await deleteColor(deleteTarget.id);
        if (result.success) {
            toast.success('칼라가 삭제되었습니다');
            fetchColors();
        } else toast.error(result.message);
        setDeleteTarget(null);
    }

    const columnsWithActions: ColumnDef<Color, unknown>[] = [
        ...columns,
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => {
                const c = row.original;
                return (
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setEditColor(c);
                                setFormOpen(true);
                            }}
                        >
                            수정
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setDeleteTarget(c)}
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
                <h1 className="text-lg font-semibold">칼라 관리</h1>
                <Button
                    size="sm"
                    onClick={() => {
                        setEditColor(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus className="mr-1 size-4" />
                    칼라 등록
                </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Select
                    value={brandFilter}
                    onValueChange={(v) => setBrandFilter(v as Brand | 'ALL')}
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
                    value={statusFilter}
                    onValueChange={(v) => setStatusFilter(v as ActiveStatus | 'ALL')}
                >
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue placeholder="상태" />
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
                    data={colors}
                    loading={loading}
                    emptyMessage="칼라가 없습니다"
                />
            </div>
            <ColorFormDialog
                open={formOpen}
                color={editColor}
                onClose={() => setFormOpen(false)}
                onSaved={() => {
                    setFormOpen(false);
                    fetchColors();
                    toast.success(editColor ? '칼라가 수정되었습니다' : '칼라가 등록되었습니다');
                }}
            />
            <ConfirmDialog
                open={!!deleteTarget}
                onOpenChange={(v) => {
                    if (!v) setDeleteTarget(null);
                }}
                title="칼라 삭제"
                description={`"${deleteTarget?.canonical_name}" 칼라를 삭제하시겠습니까?`}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
