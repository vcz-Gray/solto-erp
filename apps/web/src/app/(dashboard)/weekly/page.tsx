'use client';

/**
 * 통합 위클리 — D09 Screen 03
 * 38필드 + 18 기본 컬럼 + 인라인 편집 + Realtime + 우클릭 + 벌크 액션
 * 라이브 sales_orders 직접 연결.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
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
    Tooltip,
    TooltipContent,
    TooltipTrigger,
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
import { saveWeeklyViewState } from '@/actions/weekly-config';
import { lookupInvoiceIdByNumber } from '@/actions/invoices';
import { lookupPoFileIdByNumber } from '@/actions/po';
import { splitOrder } from '@/actions/orders';
import { Split, Loader2 } from 'lucide-react';
import { RowLabelButton, ROW_LABEL_CSS_BG, ROW_LABEL_CSS_BG_HOVER } from '@/components/weekly/row-label-popover';
import { PriceEditModal } from '@/components/weekly/price-edit-modal';
import type { LabelColor } from '@/actions/row-labels';

// 라벨은 common_status.* i18n 키에서 조회. 색상만 클라이언트 유지.
const STATUS_BG: Record<string, string> = {
    DRAFT: 'bg-slate-200 text-slate-700',
    CONFIRMED: 'bg-blue-100 text-blue-700',
    IN_PRODUCTION: 'bg-amber-100 text-amber-800',
    READY_TO_SHIP: 'bg-orange-100 text-orange-800',
    PARTIALLY_SHIPPED: 'bg-orange-100 text-orange-800',
    SHIPPED: 'bg-green-100 text-green-700',
    CLOSED: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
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
    const t = useT('weekly')
    const tCommonStatus = useT('common_status');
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
    const [labelFilter, setLabelFilter] = useQueryState('label', parseAsString.withDefault('all'));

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
    const [priceEditTarget, setPriceEditTarget] = useState<WeeklyOrderRow | null>(null);

    // 멀티 정렬 상태 (사용자 마지막 뷰/프리셋에서 복원)
    const [sorting, setSorting] = useState<Array<{ id: string; desc: boolean }>>([]);

    // ─── Sub-line 즉시 분할 ───
    // 규칙:
    //   - 부모 첫 분할 (자식 0개) → 자식 2개 생성 (반반 분할, 사용자가 인라인 편집으로 조정)
    //   - 부모 추가 분할 또는 자식에서 분할 → 자식 1개 (복제) 생성
    const [pendingSplits, setPendingSplits] = useState<Set<string>>(new Set());
    const splitMut = useMutation({
        mutationFn: async (row: WeeklyOrderRow) => {
            const isParent = !((row as unknown as { parent_order_id: string | null }).parent_order_id);
            const isSplitAlready = !!(row as unknown as { is_split?: boolean }).is_split;
            const srcQty = Number(row.order_qty_m ?? 0) || 1;

            // 부모 첫 분할: 반반 → 자식 2개
            if (isParent && !isSplitAlready) {
                const a = Math.max(1, Math.round(srcQty / 2));
                const b = Math.max(1, srcQty - a);
                const r1 = await splitOrder({
                    source_order_id: row.order_id,
                    split_reason: 'MANUAL',
                    order_qty_m: a,
                });
                if (!r1.success) throw new Error(r1.error.message);
                const r2 = await splitOrder({
                    source_order_id: row.order_id,
                    split_reason: 'MANUAL',
                    order_qty_m: b,
                });
                if (!r2.success) throw new Error(r2.error.message);
                // 데이터가 실제로 반영될 때까지 refetch 를 기다린 후 종료 (스피너 유지)
                await qc.refetchQueries({ queryKey: ['weekly'] });
                return { count: 2 };
            }
            // 그 외: 1개 복제
            const r = await splitOrder({
                source_order_id: row.order_id,
                split_reason: 'MANUAL',
                order_qty_m: srcQty,
            });
            if (!r.success) throw new Error(r.error.message);
            await qc.refetchQueries({ queryKey: ['weekly'] });
            return { count: 1 };
        },
        onSuccess: (res) => {
            toast.success(
                res.count === 2
                    ? t('split_done_two', 'Sub-line 2개 생성 (반반 분할) — 인라인 편집으로 조정하세요')
                    : t('split_done_one', 'Sub-line 1개 추가 — 인라인 편집으로 조정하세요'),
            );
        },
        onError: (e: Error) => toast.error(e.message),
    });
    const handleSplit = (row: WeeklyOrderRow) => {
        const isParent = !((row as unknown as { parent_order_id: string | null }).parent_order_id);
        const isSplitAlready = !!(row as unknown as { is_split?: boolean }).is_split;
        const itemLabel = row.item_name ?? row.order_id;
        const qty = String(row.order_qty_m ?? 0);
        const msg =
            isParent && !isSplitAlready
                ? t(
                      'confirm_split_two',
                      '{item} ({qty}m) 을(를) sub-line 2개로 분할합니다. 계속할까요?',
                      { item: itemLabel, qty },
                  )
                : t(
                      'confirm_split_one',
                      '{item} ({qty}m) 을(를) 복제하여 sub-line 추가합니다. 계속할까요?',
                      { item: itemLabel, qty },
                  );
        if (!window.confirm(msg)) return;
        setPendingSplits((s) => {
            const n = new Set(s);
            n.add(row.order_id);
            return n;
        });
        splitMut.mutate(row, {
            onSettled: () => {
                setPendingSplits((s) => {
                    const n = new Set(s);
                    n.delete(row.order_id);
                    return n;
                });
            },
        });
    };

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

    // ─── Sub-line 트리 변환 (부모 → 자식 배열) ───
    type WeeklyTreeRow = WeeklyOrderRow & { __children?: WeeklyOrderRow[]; __allocated_qty?: number };
    const orderTree = useMemo<WeeklyTreeRow[]>(() => {
        const byParent = new Map<string, WeeklyOrderRow[]>();
        const parents: WeeklyOrderRow[] = [];
        for (const o of orders) {
            const pid = (o as unknown as { parent_order_id: string | null }).parent_order_id;
            if (pid) {
                const list = byParent.get(pid) ?? [];
                list.push(o);
                byParent.set(pid, list);
            } else {
                parents.push(o);
            }
        }
        return parents.map((p) => {
            const children = (byParent.get(p.order_id) ?? []).sort(
                (a, b) =>
                    Number((a as unknown as { sub_line_no?: number }).sub_line_no ?? 0) -
                    Number((b as unknown as { sub_line_no?: number }).sub_line_no ?? 0),
            );
            const allocated = children.reduce((s, c) => s + Number(c.order_qty_m ?? 0), 0);
            return { ...p, __children: children, __allocated_qty: allocated } as WeeklyTreeRow;
        });
    }, [orders]);

    const getSubRows = (row: WeeklyTreeRow) => row.__children ?? undefined;

    // ─── 행 라벨 (Mac Finder 태그 UX) ───
    // 라벨은 getWeeklyOrders 가 동일 쿼리에서 user_row_label 로 임베드 — 별도 클라이언트 쿼리 제거.
    // 사용자가 인터랙티브하게 라벨을 바꾸면 그 변경분만 로컬 오버레이로 표시 (다음 invalidate 까지)
    const [labelOverlay, setLabelOverlay] = useState<Record<string, LabelColor | null>>({});
    const rowLabels = useMemo<Record<string, { color: LabelColor; note: string | null } | undefined>>(() => {
        const out: Record<string, { color: LabelColor; note: string | null } | undefined> = {};
        for (const o of orderTree) {
            const all = [o, ...(o.__children ?? [])];
            for (const r of all) {
                const lbl = (r as { user_row_label?: LabelColor | null }).user_row_label;
                if (lbl) out[r.order_id] = { color: lbl, note: null };
            }
        }
        // 인터랙션 오버레이로 덮어쓰기
        for (const [orderId, color] of Object.entries(labelOverlay)) {
            if (color === null) {
                delete out[orderId];
            } else {
                out[orderId] = { color, note: null };
            }
        }
        return out;
    }, [orderTree, labelOverlay]);

    // ─── 라벨 컬러 필터 — 선택한 색상만 표시 (자식 행이라도 부모/형제 누구든 라벨 일치하면 부모 행 노출) ───
    const filteredOrderTree = useMemo(() => {
        if (!labelFilter || labelFilter === 'all') return orderTree;
        if (labelFilter === 'none') {
            return orderTree.filter((p) => {
                const all = [p, ...(p.__children ?? [])];
                return all.every((r) => !rowLabels[r.order_id]);
            });
        }
        return orderTree.filter((p) => {
            const all = [p, ...(p.__children ?? [])];
            return all.some((r) => rowLabels[r.order_id]?.color === labelFilter);
        });
    }, [orderTree, rowLabels, labelFilter]);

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

    // ─── Realtime (500ms debounce — 동시 다발 INSERT/UPDATE 시 refetch storm 방지) ───
    useEffect(() => {
        const sb = createBrowserSupabaseClient();
        let timer: ReturnType<typeof setTimeout> | null = null;
        const ch = sb
            .channel('sales_orders-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'sales_orders' }, () => {
                if (timer) clearTimeout(timer);
                timer = setTimeout(() => {
                    qc.invalidateQueries({ queryKey: ['weekly'] });
                }, 500);
            })
            .subscribe();
        return () => {
            if (timer) clearTimeout(timer);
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
            // ─── 행 도구 (라벨 + 분할) — 펼침 버튼은 좌측 거터에서 처리 ───
            {
                id: '__row_tools',
                header: '',
                cell: ({ row }) => {
                    const isPending = pendingSplits.has(row.original.order_id);
                    return (
                        <div className="flex items-center justify-center gap-0.5">
                            <RowLabelButton
                                tableName="sales_orders"
                                recordId={row.original.order_id}
                                current={rowLabels[row.original.order_id]?.color ?? null}
                                tooltip={t('tooltip_label', 'Set row label color')}
                                onChanged={(color) =>
                                    setLabelOverlay((prev) => ({ ...prev, [row.original.order_id]: color }))
                                }
                            />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            handleSplit(row.original)
                                        }}
                                        disabled={isPending}
                                        className="h-5 w-5 rounded inline-flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-primary disabled:opacity-60 disabled:cursor-wait"
                                        aria-label={t('action_split', 'Split into sub-line')}
                                    >
                                        {isPending ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                            <Split className="h-3 w-3" />
                                        )}
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                    {isPending
                                        ? t('tooltip_splitting', 'Splitting…')
                                        : t('tooltip_split', 'Split into sub-line')}
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    )
                },
                enableSorting: false,
                enableColumnFilter: false,
                meta: { width: '56px', align: 'center', sticky: 'left' },
            },
            // ─── 고정 5컬럼 ───
            {
                id: 'status',
                accessorKey: 'status',
                header: t('col_status', 'Status'),
                cell: ({ row }) => {
                    const s = row.original.status as string | null;
                    if (!s) return <span className="text-xs text-muted-foreground">-</span>;
                    const cls = STATUS_BG[s] ?? 'bg-muted text-muted-foreground';
                    const label = tCommonStatus(s.toLowerCase(), s);
                    return (
                        <span
                            className={`badge-status text-[10px] font-medium px-1.5 py-0.5 rounded ${cls}`}
                            title={s}
                        >
                            {label}
                        </span>
                    );
                },
                meta: {
                    label: t('col_status', 'Status'),
                    width: '110px',
                    align: 'center',
                    formatFilterValue: (v: unknown) =>
                        v == null || v === '' ? '' : tCommonStatus(String(v).toLowerCase(), String(v)),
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
                meta: { label: t('col_sp', 'SP'), width: '240px' },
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
                meta: { label: t('col_item', 'Item'), width: '240px' },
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
                cell: ({ getValue }) => {
                    const poNo = String(getValue() ?? '')
                    if (!poNo) return <span className="text-xs text-muted-foreground">-</span>
                    return (
                        <button
                            type="button"
                            onClick={async (e) => {
                                e.stopPropagation()
                                const r = await lookupPoFileIdByNumber({ po_number: poNo })
                                if (!r.success) {
                                    toast.error(r.error.message)
                                    return
                                }
                                if (!r.data) {
                                    toast.error(t('po_not_found', 'PO {n} not found', { n: poNo }))
                                    return
                                }
                                router.push(`/po/parse/${r.data}`)
                            }}
                            className="text-xs font-mono text-primary hover:underline"
                            title={t('open_po_detail', 'Open PO detail')}
                        >
                            {poNo}
                        </button>
                    )
                },
                meta: { label: t('col_po', 'PO #'), width: '170px' },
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
                cell: ({ row, getValue }) => {
                    const parent = row.original as WeeklyOrderRow & {
                        __allocated_qty?: number
                        is_split?: boolean
                    }
                    const qty = Number(getValue() ?? 0)
                    const subNo = (row.original as { sub_line_no?: number }).sub_line_no
                    // 자식 행: 순번 + 수량
                    if ((row.original as { parent_order_id?: string | null }).parent_order_id) {
                        return (
                            <span className="cell-mono inline-flex items-center gap-1">
                                {subNo != null && (
                                    <span className="text-[9px] font-mono text-muted-foreground bg-muted px-1 rounded">
                                        #{subNo}
                                    </span>
                                )}
                                {qty.toLocaleString()}
                            </span>
                        )
                    }
                    // 부모 행: 자식이 있으면 할당 칩
                    const allocated = parent.__allocated_qty ?? 0
                    if (parent.is_split && allocated > 0) {
                        const remaining = qty - allocated
                        const status =
                            remaining === 0 ? 'COMPLETE' : remaining > 0 ? 'UNDER' : 'OVER'
                        const cls =
                            status === 'COMPLETE'
                                ? 'bg-green-100 text-success'
                                : status === 'UNDER'
                                  ? 'bg-yellow-100 text-warning'
                                  : 'bg-red-100 text-danger'
                        const icon = status === 'COMPLETE' ? '🟢' : status === 'UNDER' ? '🟡' : '🔴'
                        return (
                            <div className="flex flex-col items-end gap-0.5 leading-tight">
                                <span className="cell-mono font-semibold">{qty.toLocaleString()}</span>
                                <span
                                    className={`text-[10px] font-mono px-1 rounded ${cls}`}
                                    title={`할당 ${allocated} / 원본 ${qty} · ${status === 'OVER' ? '초과' : '잔여'} ${Math.abs(remaining)}m`}
                                >
                                    {icon} {allocated.toLocaleString()}/{qty.toLocaleString()}
                                </span>
                            </div>
                        )
                    }
                    return <span className="cell-mono">{qty.toLocaleString()}</span>
                },
                meta: {
                    label: t('col_qty_m', 'Qty (m)'),
                    align: 'right',
                    width: '110px',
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
                cell: ({ row }) => {
                    const piNo = row.original.pi_number
                    if (!row.original.pi_issued || !piNo) {
                        return <span className="text-xs text-muted-foreground">-</span>
                    }
                    return (
                        <button
                            type="button"
                            onClick={async (e) => {
                                e.stopPropagation()
                                const r = await lookupInvoiceIdByNumber({ pi_number: piNo })
                                if (!r.success) {
                                    toast.error(r.error.message)
                                    return
                                }
                                if (!r.data) {
                                    toast.error(t('pi_not_found', `PI ${piNo} 을(를) 찾을 수 없습니다`))
                                    return
                                }
                                router.push(`/pi/${r.data}`)
                            }}
                            className="text-xs font-mono text-primary hover:underline"
                            title={t('open_pi_detail', 'Open PI detail')}
                        >
                            {piNo}
                        </button>
                    )
                },
                meta: { label: t('col_pi', 'PI'), align: 'center', width: '140px' },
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
        [t, customColumns, rowLabels, pendingSplits],
    );

    // ─── 행 색상 자동 매핑 (D08e §3) ───
    const getRowClassName = useCallback((row: WeeklyOrderRow): string => {
        const override = row.row_color_override;
        if (override) return `row-${override.toLowerCase()}`;
        if (row.bulk_status === 'NO_BULK') return 'row-gray';
        if (row.add_coh_code) return 'row-gradient-green';
        if (row.sp_display_color) return `row-${row.sp_display_color.toLowerCase()}`;
        if (row.shipped_without_std) return 'row-red-soft';
        return '';
    }, []);

    const getRowClassNameCombined = useCallback((r: WeeklyOrderRow) => {
        const base = getRowClassName(r);
        const lbl = rowLabels[r.order_id]?.color;
        const labelCls = lbl ? ' row-label-bg' : '';
        const pendingCls = pendingSplits.has(r.order_id) ? ' opacity-60 animate-pulse' : '';
        return base + labelCls + pendingCls;
    }, [getRowClassName, rowLabels, pendingSplits]);

    const getRowStyle = useCallback((r: WeeklyOrderRow) => {
        const lbl = rowLabels[r.order_id]?.color as LabelColor | undefined;
        if (!lbl) return undefined;
        return {
            ['--row-bg' as never]: ROW_LABEL_CSS_BG[lbl],
            ['--row-bg-hover' as never]: ROW_LABEL_CSS_BG_HOVER[lbl],
        };
    }, [rowLabels]);

    const getStickyRowBg = useCallback((r: WeeklyOrderRow) => {
        const lbl = rowLabels[r.order_id]?.color as LabelColor | undefined;
        return lbl ? ROW_LABEL_CSS_BG[lbl] : undefined;
    }, [rowLabels]);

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
            label: t('edit_price', '단가 편집 (base + surcharge)'),
            icon: Edit,
            enabled: (rows) => rows.length === 1,
            onClick: (rows) => rows[0] && setPriceEditTarget(rows[0]),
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
            label: t('split_row', 'Sub-line으로 분할…'),
            icon: Split,
            enabled: (rows) => rows.length === 1,
            onClick: (rows) => rows[0] && handleSplit(rows[0]),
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
            // 시스템 컬럼(__로 시작)은 항상 표시
            if (id.startsWith('__')) return true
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
        // 시스템 컬럼(__row_tools 등)을 항상 맨 앞 + sticky 로 강제 배치
        const sysCols = ordered.filter((c) => {
            const id = c.id ?? (c as { accessorKey?: string }).accessorKey
            return typeof id === 'string' && id.startsWith('__')
        })
        const nonSysOrdered = ordered.filter((c) => !sysCols.includes(c))
        return [...sysCols, ...pinned, ...nonSysOrdered].map((c) => {
            const id = c.id ?? (c as { accessorKey?: string }).accessorKey
            if (!id) return c
            // 시스템 컬럼: 원본 meta(width/sticky) 보존
            if (typeof id === 'string' && id.startsWith('__')) {
                const meta = (c as { meta?: Record<string, unknown> }).meta ?? {}
                return { ...c, meta: { ...meta, sticky: 'left' } }
            }
            const isPinned = pinnedColumns.includes(id)
            const meta = (c as { meta?: Record<string, unknown> }).meta ?? {}
            const label = String((meta as { label?: string }).label ?? id)
            const headerWidth = visualPx(label) + HEADER_CHROME + PAD
            let contentWidth = 0
            const accKey = (c as { accessorKey?: string }).accessorKey
            // 두 줄 셀(이름 + 코드)인 경우 부수 키도 측정 + 표시 필드가 accessorKey 와 다른 경우 override
            const SECONDARY: Record<string, string[]> = {
                sp_name: ['sp_id'],
                item_name: ['item_id'],
                pi_issued: ['pi_number'], // 셀은 pi_number 텍스트 표시
            }
            const measureKeys: string[] = []
            if (accKey) measureKeys.push(accKey)
            if (id && SECONDARY[id]) measureKeys.push(...SECONDARY[id])
            if (measureKeys.length > 0) {
                for (const row of sample) {
                    for (const k of measureKeys) {
                        const v = (row as unknown as Record<string, unknown>)[k]
                        if (v == null) continue
                        const w = visualPx(String(v))
                        if (w > contentWidth) contentWidth = w
                    }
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
                data={filteredOrderTree}
                columns={visibleAndPinnedColumns as typeof columns}
                isLoading={isLoading}
                fitToViewport
                initialSorting={sorting}
                treeGutter={{
                    width: 28,
                    renderCell: (row) => {
                        const original = row.original as {
                            parent_order_id?: string | null;
                            sub_line_no?: number | null;
                            order_id: string;
                        };
                        const isChild = !!original.parent_order_id;
                        const canExpand = row.getCanExpand();
                        const isOpen = canExpand && row.getIsExpanded();
                        // 동일 부모 내 형제 행 수 / 이 행의 순번 — 연결선이 마지막 자식에서 끊기게
                        const parentRow = isChild
                            ? orderTree.find((p) => p.order_id === original.parent_order_id)
                            : null;
                        const siblings = parentRow?.__children ?? [];
                        const isLastChild =
                            isChild &&
                            siblings.length > 0 &&
                            siblings[siblings.length - 1]?.order_id === original.order_id;

                        // 부모(자식 있음, 펼침)는 버튼 아래로 수직선이 자식까지 연결
                        const parentExpandedConnector = canExpand && isOpen;

                        return (
                            <span aria-hidden={!canExpand} className="block w-full h-full relative">
                                {/* 수직선 — 부모(자식 있음 펼침): 중앙~하단 */}
                                {parentExpandedConnector && (
                                    <span
                                        className="absolute bg-slate-400"
                                        style={{ left: '50%', top: '50%', width: 1, bottom: 0 }}
                                    />
                                )}
                                {/* 수직선 — 자식: 상단~(중앙 또는 하단) */}
                                {isChild && (
                                    <span
                                        className="absolute bg-slate-400"
                                        style={{
                                            left: '50%',
                                            top: 0,
                                            width: 1,
                                            height: isLastChild ? '50%' : '100%',
                                        }}
                                    />
                                )}
                                {/* 수평선 — 자식: 중앙에서 셀 우측 끝까지 (다음 컬럼 경계까지 닿게) */}
                                {isChild && (
                                    <span
                                        className="absolute bg-slate-400"
                                        style={{ left: '50%', top: '50%', height: 1, right: 0 }}
                                    />
                                )}
                                {/* +/− 버튼 — 항상 렌더 (자식 없으면 비활성화로 시각 일관성 유지) */}
                                <button
                                    type="button"
                                    disabled={!canExpand}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (canExpand) row.toggleExpanded();
                                    }}
                                    className={`absolute h-[14px] w-[14px] inline-flex items-center justify-center rounded-[3px] border bg-white leading-none ${
                                        canExpand
                                            ? 'border-slate-400 text-slate-700 hover:bg-slate-50 cursor-pointer'
                                            : 'border-slate-200 text-slate-300 cursor-default'
                                    } ${isChild ? 'hidden' : ''}`}
                                    style={{
                                        fontSize: 11,
                                        lineHeight: 1,
                                        paddingBottom: 1,
                                        left: '50%',
                                        top: '50%',
                                        transform: 'translate(-50%, -50%)',
                                    }}
                                    aria-label={isOpen ? 'Collapse' : 'Expand'}
                                    title={canExpand ? (isOpen ? 'Collapse' : 'Expand') : undefined}
                                >
                                    {isOpen ? '−' : '+'}
                                </button>
                            </span>
                        );
                    },
                }}
                onSortingStateChange={(next) => {
                    setSorting(next);
                    // 헤더 팝오버 등으로 변경된 정렬도 사용자 마지막 뷰에 영속화 (debounce 600ms)
                    const w = window as unknown as { __solto_sort_t?: ReturnType<typeof setTimeout> };
                    if (w.__solto_sort_t) clearTimeout(w.__solto_sort_t);
                    w.__solto_sort_t = setTimeout(() => {
                        void saveWeeklyViewState({
                            filters: {},
                            columnOrder,
                            visibleColumns,
                            customColumns,
                            pinnedColumns,
                            columnAggregations,
                            sorting: next,
                        });
                    }, 600);
                }}
                aggregations={columnAggregations}
                onAggregationsChange={setColumnAggregations}
                getRowId={(o) => o.order_id}
                getSubRows={getSubRows}
                getRowClassName={getRowClassNameCombined}
                getRowStyle={getRowStyle}
                getStickyRowBg={getStickyRowBg}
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
                        <select
                            value={labelFilter ?? 'all'}
                            onChange={(e) => setLabelFilter(e.target.value)}
                            className="erp-select"
                            title={t('filter_label', 'Row label color')}
                        >
                            <option value="all">{t('filter_label', '라벨 색상')}</option>
                            <option value="none">{t('filter_label_none', '라벨 없음')}</option>
                            <option value="red">🔴 {t('label_red', '빨강')}</option>
                            <option value="orange">🟠 {t('label_orange', '주황')}</option>
                            <option value="yellow">🟡 {t('label_yellow', '노랑')}</option>
                            <option value="green">🟢 {t('label_green', '초록')}</option>
                            <option value="blue">🔵 {t('label_blue', '파랑')}</option>
                            <option value="purple">🟣 {t('label_purple', '보라')}</option>
                            <option value="gray">⚫ {t('label_gray', '회색')}</option>
                        </select>
                        {/* P2: 컬럼 가시성 + 순서 + 커스텀 + 프리셋 */}
                        <WeeklyColumnConfig
                            visibleColumns={visibleColumns}
                            columnOrder={columnOrder}
                            customColumns={customColumns}
                            pinnedColumns={pinnedColumns}
                            columnAggregations={columnAggregations}
                            currentSorting={sorting}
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
                                setSorting(snap.sorting ?? [])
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
                labels={{
                    columnFilter: {
                        sortAsc: t('filter_sort_asc', '↑ 오름차순'),
                        sortDesc: t('filter_sort_desc', '↓ 내림차순'),
                        clearSort: t('filter_sort_clear', '한 번 더 눌러 해제'),
                        activeSortHeading: t('filter_sort_active', '정렬 순서 (드래그로 변경)'),
                        searchPlaceholder: t('filter_search', '값 검색…'),
                        all: t('filter_all', '(전체)'),
                        empty: t('filter_empty', '값 없음'),
                        blank: t('filter_blank', '(빈 값)'),
                        only: t('filter_only', '단독'),
                        clear: t('filter_clear', '필터 해제'),
                        triggerAria: t('filter_trigger', '필터 / 정렬'),
                    },
                    aggregation: {
                        selectTitle: t('agg_select_title', '집계 방식 선택'),
                        computePlaceholder: t('agg_compute', '계산'),
                        groupCommon: t('agg_group_common', '공통'),
                        groupNumber: t('agg_group_number', '숫자'),
                        groupDate: t('agg_group_date', '날짜'),
                        groupBoolean: t('agg_group_boolean', '불리언'),
                        typeLabels: {
                            none: t('agg_none', '없음'),
                            count_all: t('agg_count_all', '전체 개수'),
                            count_values: t('agg_count_values', '값 있는 개수'),
                            count_unique: t('agg_count_unique', '중복 제외 개수'),
                            count_empty: t('agg_count_empty', '빈 셀 개수'),
                            count_not_empty: t('agg_count_not_empty', '채워진 셀 개수'),
                            percent_empty: t('agg_percent_empty', '빈 비율 %'),
                            percent_not_empty: t('agg_percent_not_empty', '채워진 비율 %'),
                            sum: t('agg_sum', '합계'),
                            average: t('agg_average', '평균'),
                            median: t('agg_median', '중앙값'),
                            min: t('agg_min', '최소'),
                            max: t('agg_max', '최대'),
                            range: t('agg_range', '범위(최대-최소)'),
                            earliest: t('agg_earliest', '최초 날짜'),
                            latest: t('agg_latest', '최근 날짜'),
                            date_range_days: t('agg_date_range_days', '날짜 범위(일)'),
                            checked_count: t('agg_checked_count', '체크 개수'),
                            unchecked_count: t('agg_unchecked_count', '미체크 개수'),
                            percent_checked: t('agg_percent_checked', '체크 비율 %'),
                        },
                    },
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

            <PriceEditModal
                target={priceEditTarget ? {
                    order_id: priceEditTarget.order_id,
                    po_number: priceEditTarget.po_number,
                    base_price: priceEditTarget.base_price,
                    surcharge: priceEditTarget.surcharge,
                    selling_price: priceEditTarget.selling_price,
                    selling_currency: priceEditTarget.selling_currency,
                    price_note: (priceEditTarget as { price_note?: string | null }).price_note ?? null,
                } : null}
                onClose={() => setPriceEditTarget(null)}
            />

        </div>
    );
}

