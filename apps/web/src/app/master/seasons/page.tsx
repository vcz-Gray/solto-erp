'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { BRANDS, SEASON_TYPES } from '@solto/shared';
import type { Season, Brand, SeasonType, SeasonStatus } from '@solto/shared';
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
    searchSeasons,
    createSeason,
    updateSeason,
    closeSeason,
    type SeasonFilters,
} from '@/actions/seasons';
import { ConfirmDialog } from '@/components/confirm-dialog';

const columns: ColumnDef<Season, unknown>[] = [
    {
        accessorKey: 'code',
        header: '시즌 코드',
        cell: ({ row }) => <span className="font-mono">{row.original.code}</span>,
    },
    {
        accessorKey: 'brand',
        header: '브랜드',
        cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
    },
    { accessorKey: 'year', header: '연도' },
    { accessorKey: 'season_type', header: '유형' },
    { accessorKey: 'fy_code', header: 'FY코드', cell: ({ row }) => row.original.fy_code ?? '-' },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => (
            <Badge variant={row.original.status === 'ACTIVE' ? 'default' : 'destructive'}>
                {row.original.status}
            </Badge>
        ),
    },
];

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
    const [code, setCode] = useState('');
    const [brand, setBrand] = useState<Brand>('MK');
    const [year, setYear] = useState(new Date().getFullYear().toString());
    const [seasonType, setSeasonType] = useState<SeasonType>('Spring');
    const [fyCode, setFyCode] = useState('');

    useEffect(() => {
        if (open) {
            setCode(season?.code ?? '');
            setBrand((season?.brand ?? 'MK') as Brand);
            setYear(season?.year?.toString() ?? new Date().getFullYear().toString());
            setSeasonType((season?.season_type ?? 'Spring') as SeasonType);
            setFyCode(season?.fy_code ?? '');
            setError('');
        }
    }, [open, season]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!code.trim()) {
            setError('시즌 코드는 필수입니다');
            return;
        }
        setSaving(true);
        setError('');
        const payload: Record<string, unknown> = {
            code: code.trim(),
            brand,
            year: Number(year),
            season_type: seasonType,
            fy_code: fyCode || null,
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
                    <DialogTitle>{season ? '시즌 수정' : '시즌 등록'}</DialogTitle>
                </DialogHeader>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label>시즌 코드 *</Label>
                        <Input
                            placeholder="SP27"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            required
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
                    <div className="space-y-1.5">
                        <Label>연도 *</Label>
                        <Input
                            type="number"
                            value={year}
                            onChange={(e) => setYear(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>시즌 유형 *</Label>
                        <Select
                            value={seasonType}
                            onValueChange={(v) => setSeasonType(v as SeasonType)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {SEASON_TYPES.map((t) => (
                                    <SelectItem key={t} value={t}>
                                        {t}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="col-span-2 space-y-1.5">
                        <Label>FY 코드</Label>
                        <Input
                            placeholder="FY26"
                            value={fyCode}
                            onChange={(e) => setFyCode(e.target.value)}
                        />
                    </div>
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

export default function SeasonsPage() {
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [loading, setLoading] = useState(true);
    const [brandFilter, setBrandFilter] = useState<Brand | 'ALL'>('ALL');
    const [statusFilter, setStatusFilter] = useState<SeasonStatus | 'ALL'>('ALL');
    const [formOpen, setFormOpen] = useState(false);
    const [editSeason, setEditSeason] = useState<Season | null>(null);
    const [closeTarget, setCloseTarget] = useState<Season | null>(null);

    const fetchSeasons = useCallback(async () => {
        setLoading(true);
        const filters: SeasonFilters = {};
        if (brandFilter !== 'ALL') filters.brand = brandFilter;
        if (statusFilter !== 'ALL') filters.status = statusFilter;
        const result = await searchSeasons(filters, 1, 200);
        if (result.success) setSeasons(result.data.data);
        setLoading(false);
    }, [brandFilter, statusFilter]);

    useEffect(() => {
        fetchSeasons();
    }, [fetchSeasons]);

    async function handleClose() {
        if (!closeTarget) return;
        const result = await closeSeason(closeTarget.id);
        if (result.success) {
            toast.success('시즌이 마감되었습니다');
            fetchSeasons();
        } else toast.error(result.message);
        setCloseTarget(null);
    }

    const columnsWithActions: ColumnDef<Season, unknown>[] = [
        ...columns,
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => {
                const s = row.original;
                if (s.status === 'CLOSED')
                    return <span className="text-muted-foreground text-xs">마감됨</span>;
                return (
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setEditSeason(s);
                                setFormOpen(true);
                            }}
                        >
                            수정
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setCloseTarget(s)}
                        >
                            마감
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">시즌 관리</h1>
                <Button
                    size="sm"
                    onClick={() => {
                        setEditSeason(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus className="mr-1 size-4" />
                    시즌 등록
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
                    onValueChange={(v) => setStatusFilter(v as SeasonStatus | 'ALL')}
                >
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 상태</SelectItem>
                        <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                        <SelectItem value="CLOSED">CLOSED</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columnsWithActions}
                    data={seasons}
                    loading={loading}
                    emptyMessage="시즌이 없습니다"
                />
            </div>
            <SeasonFormDialog
                open={formOpen}
                season={editSeason}
                onClose={() => setFormOpen(false)}
                onSaved={() => {
                    setFormOpen(false);
                    fetchSeasons();
                    toast.success(editSeason ? '시즌이 수정되었습니다' : '시즌이 등록되었습니다');
                }}
            />
            <ConfirmDialog
                open={!!closeTarget}
                onOpenChange={(v) => {
                    if (!v) setCloseTarget(null);
                }}
                title="시즌 마감"
                description={`"${closeTarget?.code}" 시즌을 마감하시겠습니까? 마감 후 관련 데이터가 읽기 전용이 됩니다.`}
                variant="destructive"
                confirmText="마감"
                onConfirm={handleClose}
            />
        </div>
    );
}
