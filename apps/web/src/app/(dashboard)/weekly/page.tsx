'use client';

/**
 * 통합 위클리 — D09 Screen 03
 * 38필드 + 18 기본 컬럼 + 인라인 편집 + Realtime + 우클릭 + 벌크 액션
 * 라이브 sales_orders 직접 연결.
 */

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useQueryState, parseAsString } from 'nuqs';
import { toast } from 'sonner';
import {
    ErpDataTable,
    type ErpColumnDef,
    type ContextMenuEntry,
    type BulkAction,
    ChangeHistoryPanel,
    type HistoryEvent,
    PageHeader,
    ErpTabs,
    type AggregationType,
} from '@solto/ui';
import { useT } from '@/i18n/use-t';
import { formatCurrency, formatDateTime } from '@solto/shared';
import { FileText, Edit, Receipt, Factory, Ship, History, Copy, Download, Ban } from 'lucide-react';
import {
    getWeeklyOrders,
    updateOrder,
    bulkAction,
    getOrderHistory,
    cancelOrder,
    type WeeklyOrderRow,
} from '@/actions/orders';
import { createClient as createBrowserSupabaseClient } from '@solto/supabase/client';
import {
    WeeklyColumnConfig,
    type CustomColumn,
} from '@/components/weekly/weekly-column-config';

const STATUS_ICONS: Record<string, string> = {
    DRAFT: '⚪',
    CONFIRMED: '🔵',
    IN_PRODUCTION: '🟡',
    READY_TO_SHIP: '🟠',
    PARTIALLY_SHIPPED: '🟠',
    SHIPPED: '🟢',
    CLOSED: '🟢',
    CANCELLED: '🔴',
};
const BRAND_COLORS: Record<string, string> = {
    MK: 'badge-blue',
    COACH: 'badge-purple',
    KS: 'badge-pink',
    DOMESTIC: 'badge-gray',
};
const VIEW_TABS = [
    { key: 'all', labelKey: 'view_all', en: 'All' },
    { key: 'MK', labelKey: 'view_mk', en: 'MK' },
    { key: 'COACH', labelKey: 'view_coach', en: 'Coach' },
    { key: 'KS', labelKey: 'view_ks', en: 'KS' },
    { key: 'DOMESTIC', labelKey: 'view_domestic', en: 'Domestic' },
    { key: 'ml', labelKey: 'view_ml', en: 'ML' },
    { key: 'unassigned', labelKey: 'view_unassigned', en: 'Unassigned' },
] as const;

function fmtCur(value: number | null | undefined, currency: string | null | undefined): string {
    if (value == null) return '-';
    const cur = (currency ?? 'USD') as 'USD' | 'KRW';
    return formatCurrency(Number(value), cur);
}

export default function WeeklyPage() {
    const t = useT('weekly');
    const router = useRouter();
    const qc = useQueryClient();

    const [viewTab, setViewTab] = useQueryState('view', parseAsString.withDefault('all'));
    const [statusFilter, setStatusFilter] = useQueryState(
        'status',
        parseAsString.withDefault('all'),
    );
    const [seasonFilter, setSeasonFilter] = useQueryState(
        'season',
        parseAsString.withDefault('all'),
    );
    const [factoryFilter, setFactoryFilter] = useQueryState(
        'factory',
        parseAsString.withDefault('all'),
    );
    const [spFilter, setSpFilter] = useQueryState('sp', parseAsString.withDefault('all'));

    // P3: 사용자 컬럼 설정 (가시성 + 순서 + 핀 + 커스텀) — 프리셋/저장 상태 로드
    const DEFAULT_VISIBLE = ['status','brand','sp_name','item_name','color_name','po_number','division','order_qty_m','shipped_qty_m','open_qty_m','selling_price','buying_price','confirmed_xmill','sp_request_date','factory_name','ship_to_destination','ship_mode','pi_issued']
    const DEFAULT_PINNED = ['status','brand','sp_name','item_name','color_name']
    const DEFAULT_ORDER = DEFAULT_VISIBLE.filter((id) => !DEFAULT_PINNED.includes(id))
    const [visibleColumns, setVisibleColumns] = useState<string[]>(DEFAULT_VISIBLE);
    const [columnOrder, setColumnOrder] = useState<string[]>(DEFAULT_ORDER);
    const [customColumns, setCustomColumns] = useState<CustomColumn[]>([]);
    const [pinnedColumns, setPinnedColumns] = useState<string[]>(DEFAULT_PINNED);
    const DEFAULT_AGGS: Record<string, AggregationType> = {
        order_qty_m: 'sum',
        shipped_qty_m: 'sum',
        open_qty_m: 'sum',
        selling_price: 'average',
        buying_price: 'average',
        sp_name: 'count_unique',
        item_name: 'count_unique',
        color_name: 'count_unique',
        status: 'count_all',
    }
    const [columnAggregations, setColumnAggregations] = useState<Record<string, AggregationType>>(DEFAULT_AGGS);

    const [historyOrder, setHistoryOrder] = useState<WeeklyOrderRow | null>(null);
    const [historyEvents, setHistoryEvents] = useState<HistoryEvent[] | null>(null);

    // ─── 데이터 조회 ───
    const { data, isLoading, isFetching } = useQuery({
        queryKey: ['weekly', { viewTab, statusFilter, seasonFilter, factoryFilter, spFilter }],
        queryFn: async () => {
            const r = await getWeeklyOrders({
                brand: ['MK', 'COACH', 'KS', 'DOMESTIC'].includes(viewTab ?? 'all')
                    ? (viewTab as string)
                    : undefined,
                ml_only: viewTab === 'ml',
                unassigned_only: viewTab === 'unassigned',
                status: statusFilter === 'all' ? undefined : statusFilter,
                season: seasonFilter === 'all' ? undefined : seasonFilter,
                factory_id: factoryFilter === 'all' ? undefined : factoryFilter,
                sp_id: spFilter === 'all' ? undefined : spFilter,
                pageSize: 200,
            });
            if (!r.success) throw new Error(r.error.message);
            return r.data;
        },
    });

    const orders = data?.orders ?? [];

    // 드롭다운 옵션 (현재 데이터 기준)
    const seasons = useMemo(
        () => Array.from(new Set(orders.map((o) => o.season).filter(Boolean) as string[])),
        [orders],
    );
    const factories = useMemo(
        () => Array.from(new Set(orders.map((o) => o.factory_id).filter(Boolean) as string[])),
        [orders],
    );
    const sps = useMemo(() => {
        const map = new Map<string, string>();
        orders.forEach((o) => o.sp_id && map.set(o.sp_id, o.sp_name ?? o.sp_id));
        return Array.from(map.entries());
    }, [orders]);

    // ─── Realtime ───
    useEffect(() => {
        const sb = createBrowserSupabaseClient();
        const ch = sb
            .channel('sales_orders-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'sales_orders' }, () => {
                qc.invalidateQueries({ queryKey: ['weekly'] });
            })
            .subscribe();
        return () => {
            void sb.removeChannel(ch);
        };
    }, [qc]);

    // ─── 인라인 편집 ───
    const editMutation = useMutation({
        mutationFn: async (input: {
            row: WeeklyOrderRow;
            columnKey: string;
            newValue: unknown;
        }) => {
            const r = await updateOrder({
                order_id: input.row.order_id,
                field: input.columnKey,
                value: input.newValue,
                if_unmodified_since: input.row.updated_at ?? undefined,
            });
            if (!r.success) throw new Error(r.error.message);
            return r.data;
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['weekly'] });
        },
        onError: (e: Error) => toast.error(e.message),
    });

    // ─── 변경 이력 ───
    async function openHistory(row: WeeklyOrderRow) {
        setHistoryOrder(row);
        setHistoryEvents(null);
        const r = await getOrderHistory({ order_id: row.order_id, limit: 100 });
        if (!r.success) {
            toast.error(r.error.message);
            return;
        }
        type EventRow = (typeof r.data)[number];
        const events: HistoryEvent[] = r.data.map((ev: EventRow) => {
            const profile = ev.user_profiles as { display_name?: string; email?: string } | null;
            const fc = ev.field_changes as { field: string; from?: unknown; to?: unknown }[] | null;
            return {
                id: String(ev.event_id),
                timestamp: ev.created_at ?? new Date().toISOString(),
                actorName: profile?.display_name ?? profile?.email ?? 'System',
                eventType: ev.event_type,
                description:
                    ev.notes ??
                    (ev.from_status && ev.to_status
                        ? `${ev.from_status} → ${ev.to_status}`
                        : (ev.delta_detail ?? ev.event_type)),
                changes: fc ?? undefined,
            };
        });
        setHistoryEvents(events);
    }

    // ─── 컬럼 정의 (D08 38필드) ───
    const columns: ErpColumnDef<WeeklyOrderRow>[] = useMemo(
        () => [
            // ─── 고정 5컬럼 ───
            {
                id: 'status',
                accessorKey: 'status',
                header: t('col_status', 'Status'),
                cell: ({ row }) => (
                    <span title={row.original.status ?? ''}>
                        {STATUS_ICONS[row.original.status as string] ?? '⚪'}
                    </span>
                ),
                meta: {
                    label: t('col_status', 'Status'),
                    width: '60px',
                    align: 'center',
                },
            },
            {
                id: 'brand',
                accessorKey: 'brand',
                header: t('col_brand', 'Brand'),
                cell: ({ row }) => (
                    <span
                        className={`badge-status font-medium ${BRAND_COLORS[row.original.brand] ?? 'bg-gray-100'}`}
                    >
                        {row.original.brand}
                    </span>
                ),
                meta: { label: t('col_brand', 'Brand'), width: '90px' },
            },
            {
                id: 'sp_name',
                accessorKey: 'sp_name',
                header: t('col_sp', 'SP'),
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-sm truncate">
                            {row.original.sp_name ?? '-'}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground">
                            {row.original.sp_id}
                        </p>
                    </div>
                ),
                meta: { label: t('col_sp', 'SP'), width: '160px' },
            },
            {
                id: 'item_name',
                accessorKey: 'item_name',
                header: t('col_item', 'Item'),
                cell: ({ row }) => (
                    <div>
                        <p className="text-sm truncate">
                            {row.original.item_name ?? row.original.item_id}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground">
                            {row.original.item_id}
                        </p>
                    </div>
                ),
                meta: { label: t('col_item', 'Item'), width: '180px' },
            },
            {
                id: 'color_name',
                accessorKey: 'color_name',
                header: t('col_color', 'Color'),
                cell: ({ row }) => (
                    <span className="text-xs">
                        {row.original.color_name ?? row.original.color_id}
                    </span>
                ),
                meta: { label: t('col_color', 'Color'), width: '120px' },
            },

            // ─── 기본 표시 13컬럼 (3.6a) ───
            {
                id: 'po_number',
                accessorKey: 'po_number',
                header: t('col_po', 'PO #'),
                cell: ({ getValue }) => (
                    <span className="text-xs font-mono">{String(getValue() ?? '')}</span>
                ),
                meta: { label: t('col_po', 'PO #'), width: '140px' },
            },
            {
                id: 'division',
                accessorKey: 'division',
                header: t('col_division', 'Division'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: { label: t('col_division', 'Division'), width: '90px' },
            },
            {
                id: 'order_qty_m',
                accessorKey: 'order_qty_m',
                header: t('col_qty_m', 'Qty (m)'),
                cell: ({ getValue }) => (
                    <span className="cell-mono">{Number(getValue()).toLocaleString()}</span>
                ),
                meta: {
                    label: t('col_qty_m', 'Qty (m)'),
                    align: 'right',
                    width: '80px',
                    editable: true,
                    editType: 'number',
                },
            },
            {
                id: 'shipped_qty_m',
                accessorKey: 'shipped_qty_m',
                header: t('col_shipped', 'Shipped'),
                cell: ({ getValue }) => {
                    const v = getValue() as number | null;
                    return (
                        <span className="cell-mono">{v == null ? '-' : v.toLocaleString()}</span>
                    );
                },
                meta: {
                    label: t('col_shipped', 'Shipped'),
                    align: 'right',
                    width: '80px',
                    editable: true,
                    editType: 'number',
                },
            },
            {
                id: 'open_qty_m',
                accessorKey: 'open_qty_m',
                header: t('col_open', 'Open'),
                cell: ({ row }) => {
                    const v = row.original.open_qty_m;
                    if (v == null) return <span className="cell-mono">-</span>;
                    const cls = v > 0 ? 'text-warning font-semibold' : 'text-muted-foreground';
                    return <span className={`cell-mono ${cls}`}>{v.toLocaleString()}</span>;
                },
                meta: { label: t('col_open', 'Open'), align: 'right', width: '80px' },
            },
            {
                id: 'selling_price',
                accessorKey: 'selling_price',
                header: t('col_selling', 'Selling'),
                cell: ({ row }) => (
                    <span className="cell-mono">
                        {fmtCur(row.original.selling_price, row.original.selling_currency)}
                    </span>
                ),
                meta: {
                    label: t('col_selling', 'Selling'),
                    align: 'right',
                    width: '110px',
                    editable: true,
                    editType: 'number',
                },
            },
            {
                id: 'buying_price',
                accessorKey: 'buying_price',
                header: t('col_buying', 'Buying'),
                cell: ({ row }) => (
                    <span className="cell-mono">
                        {fmtCur(row.original.buying_price, row.original.buying_currency)}
                    </span>
                ),
                meta: {
                    label: t('col_buying', 'Buying'),
                    align: 'right',
                    width: '110px',
                    editable: true,
                    editType: 'number',
                },
            },
            {
                id: 'confirmed_xmill',
                accessorKey: 'confirmed_xmill',
                header: t('col_xmill', 'X-Mill'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    return <span className="cell-mono text-xs">{v ?? '-'}</span>;
                },
                meta: {
                    label: t('col_xmill', 'X-Mill'),
                    width: '110px',
                    editable: true,
                    editType: 'date',
                },
            },
            {
                id: 'sp_request_date',
                accessorKey: 'sp_request_date',
                header: t('col_sp_request', 'SP Request'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    return <span className="cell-mono text-xs">{v ?? '-'}</span>;
                },
                meta: {
                    label: t('col_sp_request', 'SP Request'),
                    width: '110px',
                    editable: true,
                    editType: 'date',
                },
            },
            {
                id: 'factory_name',
                accessorKey: 'factory_name',
                header: t('col_factory', 'Factory'),
                cell: ({ row }) => {
                    const v = row.original.factory_name;
                    if (!v)
                        return (
                            <span className="text-xs text-danger font-semibold">
                                {t('unassigned', 'Unassigned')}
                            </span>
                        );
                    return <span className="text-xs">{v}</span>;
                },
                meta: { label: t('col_factory', 'Factory'), width: '120px' },
            },
            {
                id: 'ship_to_destination',
                accessorKey: 'ship_to_destination',
                header: t('col_dest', 'Destination'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: {
                    label: t('col_dest', 'Destination'),
                    width: '120px',
                    editable: true,
                    editType: 'text',
                },
            },
            {
                id: 'ship_mode',
                accessorKey: 'ship_mode',
                header: t('col_ship_mode', 'Mode'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: {
                    label: t('col_ship_mode', 'Mode'),
                    align: 'center',
                    width: '70px',
                    editable: true,
                    editType: 'text',
                },
            },
            {
                id: 'pi_issued',
                accessorKey: 'pi_issued',
                header: t('col_pi', 'PI'),
                cell: ({ row }) => (
                    <span className="text-xs">
                        {row.original.pi_issued ? '✅' : '-'}
                        {row.original.pi_number && (
                            <span className="text-muted-foreground ml-1 font-mono">
                                {row.original.pi_number}
                            </span>
                        )}
                    </span>
                ),
                meta: { label: t('col_pi', 'PI'), align: 'center', width: '120px' },
            },

            // ─── 추가 컬럼 (기본 hidden, 컬럼 설정에서 토글) ───
            {
                id: 'season',
                accessorKey: 'season',
                header: t('col_season', 'Season'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: { label: t('col_season', 'Season'), align: 'center', width: '70px' },
            },
            {
                id: 'order_type',
                accessorKey: 'order_type',
                header: t('col_order_type', 'Type'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: { label: t('col_order_type', 'Type'), width: '90px' },
            },
            {
                id: 'physical_test',
                accessorKey: 'physical_test',
                header: t('col_physical', 'Phys.Test'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    if (!v) return <span className="text-muted-foreground">-</span>;
                    const cls =
                        v === 'PASS'
                            ? 'text-success'
                            : v === 'FAIL'
                              ? 'text-danger'
                              : 'text-warning';
                    return <span className={`text-xs font-medium ${cls}`}>{v}</span>;
                },
                meta: { label: t('col_physical', 'Phys.Test'), align: 'center', width: '90px' },
            },
            {
                id: 'chemical_test',
                accessorKey: 'chemical_test',
                header: t('col_chemical', 'Chem.Test'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    if (!v) return <span className="text-muted-foreground">-</span>;
                    const cls =
                        v === 'PASS'
                            ? 'text-success'
                            : v === 'FAIL'
                              ? 'text-danger'
                              : 'text-warning';
                    return <span className={`text-xs font-medium ${cls}`}>{v}</span>;
                },
                meta: { label: t('col_chemical', 'Chem.Test'), align: 'center', width: '90px' },
            },
            {
                id: 'ml_flag',
                accessorKey: 'ml_flag',
                header: t('col_ml', 'ML'),
                cell: ({ getValue }) =>
                    getValue() ? (
                        <span title="ML">🔵</span>
                    ) : (
                        <span className="text-muted-foreground">-</span>
                    ),
                meta: { label: t('col_ml', 'ML'), align: 'center', width: '50px' },
            },
            {
                id: 'invoice_number',
                accessorKey: 'invoice_number',
                header: t('col_inv', 'INV#'),
                cell: ({ getValue }) => (
                    <span className="text-xs font-mono">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: {
                    label: t('col_inv', 'INV#'),
                    width: '130px',
                    editable: true,
                    editType: 'text',
                },
            },
            {
                id: 'stpo_number',
                accessorKey: 'stpo_number',
                header: t('col_stpo', 'STPO#'),
                cell: ({ getValue }) => (
                    <span className="text-xs font-mono">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: { label: t('col_stpo', 'STPO#'), width: '130px' },
            },
            {
                id: 'tc_number',
                accessorKey: 'tc_number',
                header: t('col_tc', 'TC#'),
                cell: ({ getValue }) => (
                    <span className="text-xs font-mono">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: { label: t('col_tc', 'TC#'), width: '110px' },
            },
            {
                id: 'order_date',
                accessorKey: 'order_date',
                header: t('col_order_date', 'Order Date'),
                cell: ({ getValue }) => (
                    <span className="text-xs cell-mono">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: { label: t('col_order_date', 'Order Date'), width: '110px' },
            },
            {
                id: 'actual_ship_date',
                accessorKey: 'actual_ship_date',
                header: t('col_actual_ship', 'Actual Ship'),
                cell: ({ getValue }) => (
                    <span className="text-xs cell-mono">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: {
                    label: t('col_actual_ship', 'Actual Ship'),
                    width: '110px',
                    editable: true,
                    editType: 'date',
                },
            },
            {
                id: 'lead_time_weeks',
                accessorKey: 'lead_time_weeks',
                header: t('col_lt', 'L/T (weeks)'),
                cell: ({ getValue }) => (
                    <span className="cell-mono">{(getValue() as number | null) ?? '-'}</span>
                ),
                meta: { label: t('col_lt', 'L/T (weeks)'), align: 'right', width: '80px' },
            },
            {
                id: 'plan_month',
                accessorKey: 'plan_month',
                header: t('col_plan_month', 'Plan'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: { label: t('col_plan_month', 'Plan'), width: '80px' },
            },
            {
                id: 'order_priority',
                accessorKey: 'order_priority',
                header: t('col_priority', 'Priority'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: {
                    label: t('col_priority', 'Priority'),
                    align: 'center',
                    width: '80px',
                    editable: true,
                    editType: 'text',
                },
            },
            {
                id: 'intro_blanket',
                accessorKey: 'intro_blanket',
                header: t('col_intro', 'Intro'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: { label: t('col_intro', 'Intro'), align: 'center', width: '80px' },
            },
            {
                id: 'development_status',
                accessorKey: 'development_status',
                header: t('col_dev_status', 'Dev'),
                cell: ({ getValue }) => (
                    <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
                ),
                meta: { label: t('col_dev_status', 'Dev'), align: 'center', width: '90px' },
            },
            {
                id: 'updated_at',
                accessorKey: 'updated_at',
                header: t('col_updated', 'Updated'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    return (
                        <span className="text-xs cell-mono text-muted-foreground">
                            {v ? formatDateTime(v) : '-'}
                        </span>
                    );
                },
                meta: { label: t('col_updated', 'Updated'), width: '140px' },
            },

            // ─── D04e §2 신규 8필드 (PDF 풀스캔 결과) ───
            {
                id: 'of_mois',
                accessorKey: 'of_mois',
                header: t('col_of_mois', 'OF Mois'),
                cell: ({ getValue }) => (
                    <span className="text-xs cell-mono">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: {
                    label: t('col_of_mois', 'OF Mois'),
                    width: '80px',
                    align: 'center',
                    editable: true,
                    editType: 'text',
                },
            },
            {
                id: 'mk_registered_at',
                accessorKey: 'mk_registered_at',
                header: t('col_mk_registered', 'MK Reg.'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    return (
                        <span className="text-xs cell-mono text-muted-foreground">
                            {v ? formatDateTime(v).slice(0, 10) : '-'}
                        </span>
                    );
                },
                meta: {
                    label: t('col_mk_registered', 'MK Registered'),
                    width: '110px',
                    editable: true,
                    editType: 'date',
                },
            },
            {
                id: 'std_status',
                accessorKey: 'std_status',
                header: t('col_std', 'STD'),
                cell: ({ getValue }) => {
                    const v = (getValue() as string | null) ?? null;
                    if (!v) return <span className="text-xs text-muted-foreground">-</span>;
                    const cls =
                        v === 'APPROVED'
                            ? 'badge-status bg-green-100 text-green-700'
                            : v === 'PENDING'
                              ? 'badge-status bg-yellow-100 text-yellow-700'
                              : 'badge-status bg-red-100 text-red-700';
                    const label = v === 'APPROVED' ? '✓' : v === 'PENDING' ? '…' : '✗';
                    return <span className={cls} title={v}>{label}</span>;
                },
                meta: { label: t('col_std', 'STD'), width: '60px', align: 'center' },
            },
            {
                id: 'shipped_without_std',
                accessorKey: 'shipped_without_std',
                header: t('col_no_cert_ship', 'No-STD Ship'),
                cell: ({ getValue }) => {
                    const v = getValue() as boolean | null;
                    return v ? (
                        <span className="badge-status bg-red-100 text-red-700" title="미 인증 발송">
                            ⚠
                        </span>
                    ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                    );
                },
                meta: {
                    label: t('col_no_cert_ship', 'Shipped without STD'),
                    width: '90px',
                    align: 'center',
                },
            },
            {
                id: 'add_coh_code',
                accessorKey: 'add_coh_code',
                header: t('col_add_coh', 'AD-COH'),
                cell: ({ getValue }) => {
                    const v = getValue() as string | null;
                    return v ? (
                        <span className="text-xs font-mono text-red-600">{v}</span>
                    ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                    );
                },
                meta: {
                    label: t('col_add_coh', 'AD-COH (Coach)'),
                    width: '110px',
                    editable: true,
                    editType: 'text',
                },
            },
            {
                id: 'bulk_status',
                accessorKey: 'bulk_status',
                header: t('col_bulk_status', 'Bulk'),
                cell: ({ getValue }) => {
                    const v = (getValue() as string | null) ?? 'BULK';
                    const cls =
                        v === 'NO_BULK'
                            ? 'badge-status bg-gray-200 text-gray-700'
                            : v === 'SAMPLE_ONLY'
                              ? 'badge-status bg-blue-100 text-blue-700'
                              : 'text-xs text-muted-foreground';
                    return (
                        <span className={cls}>
                            {v === 'NO_BULK' ? 'NO BULK' : v === 'SAMPLE_ONLY' ? 'SAMPLE' : '-'}
                        </span>
                    );
                },
                meta: { label: t('col_bulk_status', 'Bulk Status'), width: '90px', align: 'center' },
            },
            {
                id: 'custom_note_1',
                accessorFn: (row) =>
                    (row.custom_notes as Record<string, unknown> | null)?.note_1 ?? null,
                header: t('col_custom_1', 'Note 1'),
                cell: ({ getValue }) => (
                    <span className="text-xs text-pink-600">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: { label: t('col_custom_1', 'User Note 1'), width: '120px' },
            },
            {
                id: 'custom_note_2',
                accessorFn: (row) =>
                    (row.custom_notes as Record<string, unknown> | null)?.note_2 ?? null,
                header: t('col_custom_2', 'Note 2'),
                cell: ({ getValue }) => (
                    <span className="text-xs text-pink-600">
                        {(getValue() as string | null) ?? '-'}
                    </span>
                ),
                meta: { label: t('col_custom_2', 'User Note 2'), width: '120px' },
            },
            // ─── 사용자 정의 커스텀 컬럼 (custom_fields JSONB) ───
            ...customColumns.map<ErpColumnDef<WeeklyOrderRow>>((cc) => ({
                id: cc.key,
                accessorFn: (row) => (row.custom_fields as Record<string, unknown> | null)?.[cc.key] ?? null,
                header: cc.label,
                cell: ({ getValue }) => {
                    const v = getValue() as unknown
                    return (
                        <span className="text-xs">
                            {v == null || v === '' ? '' : String(v)}
                        </span>
                    )
                },
                meta: {
                    label: cc.label,
                    editable: true,
                    editType: 'text',
                    editValueGetter: (row) => {
                        const v = ((row as WeeklyOrderRow).custom_fields as Record<string, unknown> | null)?.[cc.key]
                        if (v == null) return ''
                        if (typeof v === 'number') return v
                        return String(v)
                    },
                },
            })),
        ],
        [t, customColumns],
    );

    // ─── 행 색상 자동 매핑 (D08e §3) ───
    const getRowClassName = (row: WeeklyOrderRow): string => {
        // 1순위: 사용자 명시 색상
        const override = row.row_color_override;
        if (override) return `row-${override.toLowerCase()}`;
        // 2순위: bulk_status (NO_BULK)
        if (row.bulk_status === 'NO_BULK') return 'row-gray';
        // 3순위: AD-COH 그라디언트
        if (row.add_coh_code) return 'row-gradient-green';
        // 4순위: SP의 display_color (MK 그룹별 표시)
        if (row.sp_display_color) return `row-${row.sp_display_color.toLowerCase()}`;
        // 5순위: 미 인증 발송 빨강 배경
        if (row.shipped_without_std) return 'row-red-soft';
        // 기본: YELLOW (활성)
        return 'row-yellow';
    };

    // ─── 우클릭 메뉴 ───
    const contextMenu: ContextMenuEntry<WeeklyOrderRow>[] = [
        {
            label: t('view_detail', 'View detail'),
            icon: FileText,
            onClick: (rows) => rows[0] && router.push(`/weekly?order=${rows[0].order_id}`),
        },
        {
            label: t('edit_order', 'Edit order'),
            icon: Edit,
            onClick: (rows) => rows[0] && router.push(`/weekly?order=${rows[0].order_id}&edit=1`),
        },
        {
            label: t('create_pi', 'Create PI'),
            icon: Receipt,
            enabled: (rows) => rows.length > 0 && rows.every((r) => !r.pi_issued),
            onClick: (rows) => {
                const ids = rows.map((r) => r.order_id).join(',');
                router.push(`/pi/create?order_ids=${ids}`);
            },
        },
        {
            label: t('create_stpo', 'Create STPO'),
            icon: Factory,
            onClick: (rows) => {
                const ids = rows.map((r) => r.order_id).join(',');
                router.push(`/production/stpo/create?order_ids=${ids}`);
            },
        },
        {
            label: t('register_shipment', 'Register shipment'),
            icon: Ship,
            onClick: (rows) => {
                const ids = rows.map((r) => r.order_id).join(',');
                router.push(`/shipment/create?order_ids=${ids}`);
            },
        },
        { divider: true },
        {
            label: t('view_history', 'Change history'),
            icon: History,
            onClick: (rows) => rows[0] && void openHistory(rows[0]),
        },
        {
            label: t('view_same_sp', 'View same SP'),
            onClick: (rows) => rows[0]?.sp_id && setSpFilter(rows[0].sp_id),
        },
        { divider: true },
        {
            label: t('copy_clipboard', 'Copy to clipboard'),
            icon: Copy,
            onClick: (rows) => {
                const tsv = rows
                    .map((r) =>
                        [
                            r.brand,
                            r.sp_name,
                            r.item_name,
                            r.color_name,
                            r.order_qty_m,
                            r.po_number,
                        ].join('\t'),
                    )
                    .join('\n');
                navigator.clipboard.writeText(tsv).then(() => toast.success(t('copied', 'Copied')));
            },
        },
        { divider: true },
        {
            label: t('cancel_order', 'Cancel order'),
            icon: Ban,
            enabled: (rows) => rows.length === 1 && rows[0]?.status !== 'CANCELLED',
            onClick: async (rows) => {
                if (!rows[0]) return;
                if (!confirm(t('confirm_cancel', 'Cancel this order?'))) return;
                const r = await cancelOrder({ order_id: rows[0].order_id });
                if (!r.success) toast.error(r.error.message);
                else {
                    toast.success(t('cancelled', 'Cancelled'));
                    qc.invalidateQueries({ queryKey: ['weekly'] });
                }
            },
        },
    ];

    // ─── 벌크 액션 ───
    const bulkActions: BulkAction<WeeklyOrderRow>[] = [
        {
            label: t('bulk_pi', 'Create PI'),
            icon: Receipt,
            onClick: async (rows) => {
                const r = await bulkAction({
                    action: 'CREATE_PI',
                    order_ids: rows.map((x) => x.order_id),
                });
                if (!r.success) toast.error(r.error.message);
                else router.push(`/pi/create?order_ids=${rows.map((x) => x.order_id).join(',')}`);
            },
        },
        {
            label: t('bulk_stpo', 'Create STPO'),
            icon: Factory,
            onClick: async (rows) => {
                const r = await bulkAction({
                    action: 'CREATE_STPO',
                    order_ids: rows.map((x) => x.order_id),
                });
                if (!r.success) toast.error(r.error.message);
                else toast.success(t('stpo_deferred', 'STPO creation queued (Phase TBD).'));
            },
        },
        {
            label: t('bulk_excel', 'Excel export'),
            icon: Download,
            onClick: () => toast.info(t('use_export_button', 'Click [Excel] in toolbar.')),
        },
    ];

    // 가시성 + 핀 + 컬럼순서 + 자동너비 계산 — 컬럼 정의 안정화 (사용자 입력 시 정렬 리셋 방지)
    const visibleAndPinnedColumns = useMemo(() => {
        const filtered = columns.filter((c) => {
            const id = c.id ?? (c as { accessorKey?: string }).accessorKey
            if (!id) return true
            return visibleColumns.includes(id)
        })
        const byId = new Map(
            filtered.map((c) => [c.id ?? (c as { accessorKey?: string }).accessorKey, c] as [string, typeof c]),
        )
        const pinned = pinnedColumns.map((id) => byId.get(id)).filter(Boolean) as typeof filtered
        const ordered: typeof filtered = []
        for (const id of columnOrder) {
            const c = byId.get(id)
            if (c && !pinnedColumns.includes(id)) ordered.push(c)
        }
        for (const c of filtered) {
            const id = c.id ?? (c as { accessorKey?: string }).accessorKey
            if (!id || pinnedColumns.includes(id) || ordered.includes(c)) continue
            ordered.push(c)
        }
        const PAD = 16
        const HEADER_CHROME = 44
        const CELL_PAD = 24
        const MIN_HARD = 80
        const MAX = 320
        const visualPx = (s: string) => {
            let w = 0
            for (const ch of s) {
                const c = ch.charCodeAt(0)
                if ((c >= 0xac00 && c <= 0xd7af) || (c >= 0x3000 && c <= 0x9fff) || (c >= 0xff00 && c <= 0xffef)) w += 13
                else w += 7
            }
            return w
        }
        const sample = orders.slice(0, 200)
        return [...pinned, ...ordered].map((c) => {
            const id = c.id ?? (c as { accessorKey?: string }).accessorKey
            if (!id) return c
            const isPinned = pinnedColumns.includes(id)
            const meta = (c as { meta?: Record<string, unknown> }).meta ?? {}
            const label = String((meta as { label?: string }).label ?? id)
            const headerWidth = visualPx(label) + HEADER_CHROME + PAD
            let contentWidth = 0
            const accKey = (c as { accessorKey?: string }).accessorKey
            if (accKey) {
                for (const row of sample) {
                    const v = (row as unknown as Record<string, unknown>)[accKey]
                    if (v == null) continue
                    const w = visualPx(String(v))
                    if (w > contentWidth) contentWidth = w
                }
                contentWidth += CELL_PAD
            }
            const computed = Math.max(MIN_HARD, headerWidth, Math.min(MAX, contentWidth))
            const next = { ...c, size: (c as { size?: number }).size ?? computed }
            if (isPinned) return { ...next, meta: { ...meta, sticky: 'left' } }
            const { sticky: _drop, ...rest } = meta as { sticky?: string }
            return { ...next, meta: rest }
        })
    // 주의: orders 자체가 아니라 orders.length만 의존 → 데이터 갱신해도 컬럼 재마운트 X
    }, [columns, visibleColumns, pinnedColumns, columnOrder, orders.length])

    return (
        <div className="p-6 space-y-4 flex flex-col flex-1 min-h-0">
            <PageHeader title={t('title', 'Weekly Orders')} />

            <ErpTabs
                items={VIEW_TABS.map((tab) => ({ key: tab.key, label: t(tab.labelKey, tab.en) }))}
                value={viewTab ?? 'all'}
                onChange={(v) => setViewTab(v)}
            />

            <ErpDataTable
                data={orders}
                columns={visibleAndPinnedColumns as typeof columns}
                isLoading={isLoading}
                fitToViewport
                aggregations={columnAggregations}
                onAggregationsChange={setColumnAggregations}
                getRowId={(o) => o.order_id}
                getRowClassName={getRowClassName}
                pagination="virtual"
                rowHeight={36}
                enableRowSelection
                contextMenu={contextMenu}
                bulkActions={bulkActions}
                enableKeyboardNav
                urlSync
                enableColumnResize
                enableColumnReorder
                enableCellCopy
                enableExcelExport
                excelFilename="weekly"
                onCellEdit={async (row, columnKey, newValue) => {
                    // 커스텀 컬럼이면 서버 측에 'custom__<key>' 로 라우팅
                    const isCustom = customColumns.some((cc) => cc.key === columnKey)
                    const field = isCustom ? `custom__${columnKey}` : columnKey
                    await editMutation.mutateAsync({ row, columnKey: field, newValue });
                }}
                headerActions={
                    <>
                        <select
                            value={statusFilter ?? 'all'}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="erp-select"
                        >
                            <option value="all">{t('filter_status', 'Status')}</option>
                            <option value="DRAFT">DRAFT</option>
                            <option value="CONFIRMED">CONFIRMED</option>
                            <option value="IN_PRODUCTION">IN_PRODUCTION</option>
                            <option value="READY_TO_SHIP">READY_TO_SHIP</option>
                            <option value="SHIPPED">SHIPPED</option>
                            <option value="CLOSED">CLOSED</option>
                            <option value="CANCELLED">CANCELLED</option>
                        </select>
                        <select
                            value={seasonFilter ?? 'all'}
                            onChange={(e) => setSeasonFilter(e.target.value)}
                            className="erp-select"
                        >
                            <option value="all">{t('filter_season', 'Season')}</option>
                            {seasons.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                        <select
                            value={factoryFilter ?? 'all'}
                            onChange={(e) => setFactoryFilter(e.target.value)}
                            className="erp-select"
                        >
                            <option value="all">{t('filter_factory', 'Factory')}</option>
                            {factories.map((f) => (
                                <option key={f} value={f}>
                                    {f}
                                </option>
                            ))}
                        </select>
                        <select
                            value={spFilter ?? 'all'}
                            onChange={(e) => setSpFilter(e.target.value)}
                            className="erp-select"
                        >
                            <option value="all">{t('filter_sp', 'SP')}</option>
                            {sps.map(([id, name]) => (
                                <option key={id} value={id}>
                                    {name}
                                </option>
                            ))}
                        </select>
                        {/* P2: 컬럼 가시성 + 순서 + 커스텀 + 프리셋 */}
                        <WeeklyColumnConfig
                            visibleColumns={visibleColumns}
                            columnOrder={columnOrder}
                            customColumns={customColumns}
                            pinnedColumns={pinnedColumns}
                            columnAggregations={columnAggregations}
                            currentFilters={{
                                brand: viewTab !== 'all' ? viewTab : '',
                                status: statusFilter ?? '',
                                season: seasonFilter ?? '',
                                factory_id: factoryFilter ?? '',
                                sp_id: spFilter ?? '',
                            }}
                            onChange={(snap) => {
                                setVisibleColumns(snap.visibleColumns)
                                setColumnOrder(snap.columnOrder)
                                setCustomColumns(snap.customColumns)
                                setPinnedColumns(snap.pinnedColumns)
                                setColumnAggregations(snap.columnAggregations as Record<string, AggregationType>)
                                const f = snap.filters ?? {}
                                if (f.brand === 'MK' || f.brand === 'COACH' || f.brand === 'KS' || f.brand === 'DOMESTIC') {
                                    setViewTab(f.brand as typeof viewTab)
                                }
                                if (f.status) setStatusFilter(f.status === 'all' ? null : f.status)
                                if (f.season) setSeasonFilter(f.season === 'all' ? null : f.season)
                                if (f.factory_id) setFactoryFilter(f.factory_id === 'all' ? null : f.factory_id)
                                if (f.sp_id) setSpFilter(f.sp_id === 'all' ? null : f.sp_id)
                            }}
                        />
                    </>
                }
                searchPlaceholder={t('search_placeholder', 'Search PO# / item / SP...')}
                footerExtra={
                    <p className="text-xs text-muted-foreground">
                        {isLoading || isFetching ? t('loading', 'Loading...') : null}
                    </p>
                }
                emptyState={{
                    title: t('empty_title', 'No orders'),
                    description: t('empty_desc', 'Adjust filters or create from PO/manual.'),
                }}
            />

            <ChangeHistoryPanel
                open={!!historyOrder}
                onClose={() => {
                    setHistoryOrder(null);
                    setHistoryEvents(null);
                }}
                title={historyOrder?.item_name ?? historyOrder?.order_id ?? ''}
                subtitle={`${historyOrder?.brand ?? ''} · ${historyOrder?.sp_name ?? ''} · ${historyOrder?.po_number ?? ''}`}
                events={historyEvents}
                emptyMessage={t('history_empty', 'No history.')}
            />
        </div>
    );
}

