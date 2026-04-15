'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import type { Factory, ActiveStatus } from '@solto/shared';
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
import { searchFactories, createFactory, updateFactory } from '@/actions/factories';

const FACTORY_TYPES = ['원단', '전사지', '가공'] as const;

const columns: ColumnDef<Factory, unknown>[] = [
    { accessorKey: 'name', header: '공장명' },
    { accessorKey: 'country', header: '국가', cell: ({ row }) => row.original.country ?? '-' },
    { accessorKey: 'location', header: '위치', cell: ({ row }) => row.original.location ?? '-' },
    {
        accessorKey: 'factory_type',
        header: '유형',
        cell: ({ row }) => row.original.factory_type ?? '-',
    },
    {
        accessorKey: 'capacity_monthly',
        header: '월 생산량',
        cell: ({ row }) => row.original.capacity_monthly?.toLocaleString() ?? '-',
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
    const [name, setName] = useState('');
    const [location, setLocation] = useState('');
    const [country, setCountry] = useState('');
    const [factoryType, setFactoryType] = useState('');
    const [capacityMonthly, setCapacityMonthly] = useState('');
    const [status, setStatus] = useState<ActiveStatus>('ACTIVE');

    useEffect(() => {
        if (open) {
            setName(factory?.name ?? '');
            setLocation(factory?.location ?? '');
            setCountry(factory?.country ?? '');
            setFactoryType(factory?.factory_type ?? '');
            setCapacityMonthly(factory?.capacity_monthly?.toString() ?? '');
            setStatus(factory?.status ?? 'ACTIVE');
            setError('');
        }
    }, [open, factory]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim()) {
            setError('공장명은 필수입니다');
            return;
        }
        setSaving(true);
        setError('');
        const payload: Record<string, unknown> = {
            name: name.trim(),
            location: location || null,
            country: country || null,
            factory_type: factoryType || null,
            capacity_monthly: capacityMonthly ? Number(capacityMonthly) : null,
        };
        if (factory) payload.status = status;
        const result = factory
            ? await updateFactory(factory.id, payload)
            : await createFactory(payload);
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
                    <DialogTitle>{factory ? '공장 수정' : '공장 등록'}</DialogTitle>
                </DialogHeader>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                        <Label>공장명 *</Label>
                        <Input value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                        <Label>위치</Label>
                        <Input value={location} onChange={(e) => setLocation(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>국가</Label>
                        <Input value={country} onChange={(e) => setCountry(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>공장 유형</Label>
                        <Select
                            value={factoryType || 'NONE'}
                            onValueChange={(v) => setFactoryType(v === 'NONE' ? '' : v)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NONE">선택 안함</SelectItem>
                                {FACTORY_TYPES.map((t) => (
                                    <SelectItem key={t} value={t}>
                                        {t}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>월 생산량</Label>
                        <Input
                            type="number"
                            value={capacityMonthly}
                            onChange={(e) => setCapacityMonthly(e.target.value)}
                        />
                    </div>
                    {factory && (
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

export default function FactoriesPage() {
    const [factories, setFactories] = useState<Factory[]>([]);
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editFactory, setEditFactory] = useState<Factory | null>(null);

    const fetchFactories = useCallback(async () => {
        setLoading(true);
        const result = await searchFactories({}, 1, 100);
        if (result.success) setFactories(result.data.data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchFactories();
    }, [fetchFactories]);

    const columnsWithActions: ColumnDef<Factory, unknown>[] = [
        ...columns,
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        setEditFactory(row.original);
                        setFormOpen(true);
                    }}
                >
                    수정
                </Button>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">공장 관리</h1>
                <Button
                    size="sm"
                    onClick={() => {
                        setEditFactory(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus className="mr-1 size-4" />
                    공장 등록
                </Button>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columnsWithActions}
                    data={factories}
                    loading={loading}
                    emptyMessage="공장이 없습니다"
                />
            </div>
            <FactoryFormDialog
                open={formOpen}
                factory={editFactory}
                onClose={() => setFormOpen(false)}
                onSaved={() => {
                    setFormOpen(false);
                    fetchFactories();
                    toast.success(editFactory ? '공장이 수정되었습니다' : '공장이 등록되었습니다');
                }}
            />
        </div>
    );
}
