'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { VirtualDataTable, InlineEditCell } from '@solto/ui';
import {
    getOrderLines,
    updateOrderLineField,
    exportOrderLines,
    importOrderLines,
    type OrderLineRow,
    type OrderLineFilters,
} from '@/actions/order-lines';
import { searchSeasons } from '@/actions/seasons';
import { mkColumns, coachColumns, getRowColor } from '@/lib/weekly-columns';
import type { Season, Brand } from '@solto/shared';
import { ORDER_STATUSES } from '@solto/shared';
import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
    Button,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Badge,
    Skeleton,
} from '@solto/ui';
import { Search, Download, Upload, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';

// ─── Inline edit column wrapper ──────────────────────────────────────────────

function makeInlineColumns(
    baseCols: ColumnDef<OrderLineRow, unknown>[],
    onSave: (id: string, field: string, value: unknown, updatedAt: string) => Promise<boolean>,
): ColumnDef<OrderLineRow, unknown>[] {
    const editableFields = new Set([
        'quantity',
        'shipped_quantity',
        'selling_price',
        'buying_price',
        'base_price',
        'tooling_cost',
        'surcharge',
        'destination',
        'ship_method',
        'invoice_number',
        'comments',
        'dev_status',
        'physical_test',
        'plan_month',
        'plan_stage',
        'order_priority',
        'lead_time',
        'payment_terms',
        'division',
        'supplier_name',
        'po_number',
    ]);
    const numberFields = new Set([
        'quantity',
        'shipped_quantity',
        'selling_price',
        'buying_price',
        'base_price',
        'tooling_cost',
        'surcharge',
        'order_priority',
        'lead_time',
    ]);
    const checkboxFields = new Set(['pi_sent', 'bs_processed']);

    return baseCols.map((col) => {
        const key = (col as { accessorKey?: string }).accessorKey;
        if (!key) return col;

        if (checkboxFields.has(key)) {
            return {
                ...col,
                cell: ({ row }: { row: { original: OrderLineRow } }) => (
                    <InlineEditCell
                        value={row.original[key] as boolean}
                        field={key}
                        type="checkbox"
                        onSave={async (field, value) =>
                            onSave(row.original.id, field, value, row.original.updated_at as string)
                        }
                    />
                ),
            };
        }

        if (key === 'status') {
            return {
                ...col,
                cell: ({ row }: { row: { original: OrderLineRow } }) => (
                    <InlineEditCell
                        value={row.original[key] as string}
                        field={key}
                        type="select"
                        options={ORDER_STATUSES.map((s) => ({ label: s, value: s }))}
                        onSave={async (field, value) =>
                            onSave(row.original.id, field, value, row.original.updated_at as string)
                        }
                    />
                ),
            };
        }

        if (editableFields.has(key)) {
            return {
                ...col,
                cell: ({ row }: { row: { original: OrderLineRow } }) => (
                    <InlineEditCell
                        value={row.original[key] as string | number | null}
                        field={key}
                        type={numberFields.has(key) ? 'number' : 'text'}
                        onSave={async (field, value) =>
                            onSave(row.original.id, field, value, row.original.updated_at as string)
                        }
                    />
                ),
            };
        }

        return col;
    });
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function WeeklyPage() {
    const [brand, setBrand] = useState<'MK' | 'COACH'>('MK');
    const [data, setData] = useState<OrderLineRow[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    // Seasons
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [selectedSeason, setSelectedSeason] = useState<string>('');

    // Filters
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [supplierFilter, setSupplierFilter] = useState('');

    // Load seasons when brand changes
    useEffect(() => {
        async function loadSeasons() {
            const result = await searchSeasons({ brand, status: 'ACTIVE' }, 1, 50);
            if (result.success) {
                setSeasons(result.data.data);
                if (result.data.data.length > 0) {
                    setSelectedSeason(result.data.data[0]!.id);
                } else {
                    setSelectedSeason('');
                }
            }
        }
        loadSeasons();
    }, [brand]);

    const fetchData = useCallback(async () => {
        if (!selectedSeason) {
            setData([]);
            setTotal(0);
            setLoading(false);
            return;
        }
        setLoading(true);
        const filters: OrderLineFilters = {
            season_id: selectedSeason,
            brand,
        };
        if (query) filters.query = query;
        if (statusFilter !== 'ALL') filters.status = statusFilter;
        if (supplierFilter) filters.supplier_name = supplierFilter;

        const result = await getOrderLines(filters, 1, 10000);
        if (result.success) {
            setData(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [selectedSeason, brand, query, statusFilter, supplierFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Inline edit handler
    const handleSave = useCallback(
        async (id: string, field: string, value: unknown, updatedAt: string): Promise<boolean> => {
            const result = await updateOrderLineField(id, field, value, updatedAt);
            if (result.success) {
                setData((prev) =>
                    prev.map((row) => (row.id === id ? { ...row, ...result.data } : row)),
                );
                toast.success('저장되었습니다');
                return true;
            }
            toast.error(result.message);
            return false;
        },
        [],
    );

    // Columns with inline edit
    const inlineMkCols = useMemo(() => makeInlineColumns(mkColumns, handleSave), [handleSave]);
    const inlineCoachCols = useMemo(
        () => makeInlineColumns(coachColumns, handleSave),
        [handleSave],
    );
    const activeCols = brand === 'MK' ? inlineMkCols : inlineCoachCols;

    // Excel export
    async function handleExport() {
        const filters: OrderLineFilters = { season_id: selectedSeason, brand };
        const result = await exportOrderLines(filters);
        if (!result.success) {
            toast.error('내보내기 실패');
            return;
        }
        const rows = result.data;
        const headers = activeCols
            .map((c) => (c as { accessorKey?: string }).accessorKey)
            .filter(Boolean);
        const csv = [
            headers.join(','),
            ...rows.map((r) => headers.map((h) => JSON.stringify(r[h!] ?? '')).join(',')),
        ].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `weekly_${brand}_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('CSV 내보내기 완료');
    }

    // Excel import
    async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file || !selectedSeason) return;
        const text = await file.text();
        const lines = text.split('\n').filter(Boolean);
        if (lines.length < 2) {
            toast.error('데이터가 없습니다');
            return;
        }
        const headers = lines[0]!.split(',').map((h) => h.trim().replace(/"/g, ''));
        const rows = lines.slice(1).map((line) => {
            const vals = line.split(',').map((v) => v.trim().replace(/"/g, ''));
            const obj: Record<string, unknown> = {};
            headers.forEach((h, i) => {
                obj[h] = vals[i] ?? '';
            });
            return obj;
        });
        const result = await importOrderLines(selectedSeason, brand as Brand, rows);
        if (result.success) {
            toast.success(`${result.data.success}건 가져오기 완료 (실패: ${result.data.failed}건)`);
            fetchData();
        } else {
            toast.error('가져오기 실패');
        }
        e.target.value = '';
    }

    return (
        <div className="flex flex-col gap-3" style={{ height: 'calc(100vh - 80px)' }}>
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">위클리 마스터</h1>
                <div className="flex items-center gap-2">
                    <Badge variant="secondary">{total.toLocaleString()}건</Badge>
                    <Button variant="outline" size="sm" onClick={fetchData}>
                        <RefreshCw className="mr-1 size-3.5" />
                        새로고침
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExport}>
                        <Download className="mr-1 size-3.5" />
                        내보내기
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                        <label className="cursor-pointer">
                            <Upload className="mr-1 size-3.5" />
                            가져오기
                            <input
                                type="file"
                                accept=".csv"
                                className="hidden"
                                onChange={handleImport}
                            />
                        </label>
                    </Button>
                </div>
            </div>

            {/* Brand Tabs */}
            <Tabs value={brand} onValueChange={(v) => setBrand(v as 'MK' | 'COACH')}>
                <TabsList>
                    <TabsTrigger value="MK">MK</TabsTrigger>
                    <TabsTrigger value="COACH">Coach</TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Season Tabs */}
            {seasons.length > 0 && (
                <div className="flex gap-1 overflow-x-auto">
                    {seasons.map((s) => (
                        <Button
                            key={s.id}
                            variant={selectedSeason === s.id ? 'default' : 'outline'}
                            size="sm"
                            className="text-xs whitespace-nowrap"
                            onClick={() => setSelectedSeason(s.id)}
                        >
                            {s.code}
                        </Button>
                    ))}
                </div>
            )}

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative max-w-xs flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="업체명, PO번호, 아이템코드 검색..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="pl-9 h-8"
                    />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[130px] h-8">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 상태</SelectItem>
                        {ORDER_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                                {s}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Input
                    placeholder="업체명 필터"
                    value={supplierFilter}
                    onChange={(e) => setSupplierFilter(e.target.value)}
                    className="w-[160px] h-8"
                />
            </div>

            {/* Table */}
            {loading ? (
                <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                    {Array.from({ length: 10 }).map((_, i) => (
                        <Skeleton key={i} className="h-6 w-full" />
                    ))}
                </div>
            ) : (
                <div className="flex-1 min-h-0">
                    <VirtualDataTable
                        data={data}
                        columns={activeCols}
                        stickyColumns={4}
                        globalFilter={query}
                        getRowClassName={getRowColor}
                    />
                </div>
            )}
        </div>
    );
}
