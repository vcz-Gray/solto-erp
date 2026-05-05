'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useT } from '@/i18n/use-t';
import {
    PageHeader,
    KpiCard,
    ErpDataTable,
    type ErpColumnDef,
    Button,
    EmptyState,
    ErpTabs,
} from '@solto/ui';
import { Zap, Plus, AlertTriangle } from 'lucide-react';
import { formatDate, formatNumber } from '@solto/shared';
import { getShipments } from '@/actions/logistics';
import { VesselScheduleList } from '@/components/shipment/vessel-schedule-list';
import { AutoBookingModal } from '@/app/(dashboard)/shipment/auto-booking-modal';

type ShipmentRow = {
    shipment_id: string;
    shipment_type: string;
    sp_id: string;
    brand: string | null;
    etd: string | null;
    eta: string | null;
    actual_ship_date: string | null;
    ship_mode: string;
    bl_number: string | null;
    total_qty_m: number | null;
    total_rolls: number | null;
    status: string;
    sp: {
        bp_id: string;
        kr_display_name: string | null;
        legal_name: string | null;
        country: string | null;
    } | null;
    forwarder: { bp_id: string; kr_display_name: string | null; legal_name: string | null } | null;
    shipment_lines: { line_id: number; qty_m: number }[];
};

const STAGES = [
    'BOOKING_REQUESTED',
    'BOOKED',
    'PACKED',
    'SHIPPED',
    'IN_TRANSIT',
    'DELIVERED',
] as const;

const STATUS_COLORS: Record<string, string> = {
    BOOKING_REQUESTED: 'badge-gray',
    BOOKED: 'badge-blue',
    PACKED: 'badge-purple',
    SHIPPED: 'badge-yellow',
    IN_TRANSIT: 'badge-yellow',
    DELIVERED: 'badge-green',
    CANCELLED: 'badge-red',
};

const BRAND_COLORS: Record<string, string> = {
    MK: 'badge-blue',
    COACH: 'badge-purple',
    KS: 'badge-gray',
    DOMESTIC: 'badge-gray',
};

function dDay(iso: string | null): { text: string; tone: 'normal' | 'warn' | 'danger' } {
    if (!iso) return { text: '-', tone: 'normal' };
    const target = new Date(iso).getTime();
    const today = Date.now();
    const days = Math.ceil((target - today) / 86_400_000);
    if (days < 0) return { text: `D+${-days}`, tone: 'danger' };
    if (days === 0) return { text: 'D-DAY', tone: 'danger' };
    if (days <= 2) return { text: `D-${days}`, tone: 'warn' };
    return { text: `D-${days}`, tone: 'normal' };
}

export default function ShipmentPage() {
    const t = useT('shipment');
    const [view, setView] = useState<'kanban' | 'table'>('kanban');
    const [autoOpen, setAutoOpen] = useState(false);
    const [brandFilter, setBrandFilter] = useState('');
    const [modeFilter, setModeFilter] = useState('');

    const {
        data: rows = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ['shipments', brandFilter, modeFilter],
        queryFn: async () => {
            const r = await getShipments({
                brand: brandFilter || undefined,
                ship_mode: modeFilter || undefined,
            });
            if (!r.success) throw new Error(r.error.message);
            return r.data as unknown as ShipmentRow[];
        },
    });

    const counts = useMemo(() => {
        const c: Record<string, number> = {};
        for (const s of STAGES) c[s] = 0;
        for (const r of rows) {
            if (r.status in c) c[r.status] = (c[r.status] ?? 0) + 1;
        }
        return c;
    }, [rows]);

    const columns: ErpColumnDef<ShipmentRow>[] = [
        {
            id: 'shipment_id',
            accessorKey: 'shipment_id',
            header: 'Shipment',
            cell: ({ row }) => (
                <Link
                    href={`/shipment/${row.original.shipment_id}`}
                    className="font-mono text-xs text-info hover:underline"
                >
                    {row.original.shipment_id}
                </Link>
            ),
            meta: { label: 'Shipment' },
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: t('col_status', 'Status'),
            cell: ({ getValue }) => (
                <span
                    className={`badge-status ${STATUS_COLORS[String(getValue())] ?? 'badge-gray'}`}
                >
                    {String(getValue())}
                </span>
            ),
            meta: { label: 'Status', align: 'center' },
        },
        {
            id: 'brand',
            accessorKey: 'brand',
            header: t('col_brand', 'Brand'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null;
                return v ? (
                    <span className={`badge-status ${BRAND_COLORS[v] ?? 'badge-gray'}`}>{v}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                );
            },
            meta: { label: 'Brand', align: 'center' },
        },
        {
            id: 'sp',
            header: t('col_sp', 'SP'),
            cell: ({ row }) => (
                <span className="font-medium">
                    {row.original.sp?.kr_display_name ??
                        row.original.sp?.legal_name ??
                        row.original.sp_id}
                </span>
            ),
            meta: { label: 'SP' },
        },
        {
            id: 'ship_mode',
            accessorKey: 'ship_mode',
            header: t('col_mode', 'Mode'),
            cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>,
            meta: { label: 'Mode', align: 'center' },
        },
        {
            id: 'forwarder',
            header: t('col_forwarder', 'Forwarder'),
            cell: ({ row }) => (
                <span className="text-xs">
                    {row.original.forwarder?.kr_display_name ??
                        row.original.forwarder?.legal_name ??
                        '-'}
                </span>
            ),
            meta: { label: 'Forwarder' },
        },
        {
            id: 'qty',
            accessorKey: 'total_qty_m',
            header: t('col_qty', 'Qty (m)'),
            cell: ({ getValue }) => {
                const v = getValue() as number | null;
                return (
                    <span className="cell-mono">{v != null ? formatNumber(Number(v)) : '-'}</span>
                );
            },
            meta: { label: 'Qty', align: 'right' },
        },
        {
            id: 'etd',
            accessorKey: 'etd',
            header: 'ETD',
            cell: ({ getValue }) => {
                const v = getValue() as string | null;
                if (!v) return <span className="text-muted-foreground">-</span>;
                const d = dDay(v);
                return (
                    <span className="text-xs">
                        <span className="font-mono">{formatDate(v)}</span>{' '}
                        <span
                            className={
                                d.tone === 'danger'
                                    ? 'text-danger font-bold'
                                    : d.tone === 'warn'
                                      ? 'text-warning'
                                      : 'text-muted-foreground'
                            }
                        >
                            {d.text}
                        </span>
                    </span>
                );
            },
            meta: { label: 'ETD' },
        },
        {
            id: 'eta',
            accessorKey: 'eta',
            header: 'ETA',
            cell: ({ getValue }) => {
                const v = getValue() as string | null;
                return v ? (
                    <span className="text-xs font-mono">{formatDate(v)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                );
            },
            meta: { label: 'ETA' },
        },
        {
            id: 'bl_number',
            accessorKey: 'bl_number',
            header: 'B/L',
            cell: ({ getValue }) => {
                const v = getValue() as string | null;
                return v ? (
                    <span className="font-mono text-xs">{v}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                );
            },
            meta: { label: 'B/L' },
        },
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', 'Shipment Schedule')}
                subtitle={t(
                    'subtitle',
                    'Track every shipment from booking through delivery. Use auto-booking to draft requests from ready-to-ship orders.',
                )}
                actions={
                    <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => setAutoOpen(true)}>
                            <Zap /> {t('auto_booking', 'Auto-booking')}
                        </Button>
                        <Button>
                            <Plus /> {t('new_shipment', 'New shipment')}
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-6 gap-3">
                {STAGES.map((s) => (
                    <KpiCard
                        key={s}
                        label={s.replace('_', ' ')}
                        value={counts[s] ?? 0}
                        tone={
                            s === 'DELIVERED'
                                ? 'success'
                                : s === 'BOOKING_REQUESTED'
                                  ? 'warning'
                                  : 'default'
                        }
                    />
                ))}
            </div>

            <VesselScheduleList />

            <div className="flex items-center justify-between gap-3">
                <ErpTabs
                    value={view}
                    onChange={(v) => setView(v as 'kanban' | 'table')}
                    items={[
                        { key: 'kanban', label: t('view_kanban', 'Kanban') },
                        { key: 'table', label: t('view_table', 'Table') },
                    ]}
                />
                <div className="flex items-center gap-2 text-sm">
                    <select
                        value={brandFilter}
                        onChange={(e) => setBrandFilter(e.target.value)}
                        className="erp-select w-32"
                    >
                        <option value="">{t('all_brand', 'All brands')}</option>
                        <option value="MK">MK</option>
                        <option value="COACH">COACH</option>
                        <option value="KS">KS</option>
                        <option value="DOMESTIC">DOMESTIC</option>
                    </select>
                    <select
                        value={modeFilter}
                        onChange={(e) => setModeFilter(e.target.value)}
                        className="erp-select w-28"
                    >
                        <option value="">{t('all_mode', 'All modes')}</option>
                        <option value="SEA">SEA</option>
                        <option value="AIR">AIR</option>
                        <option value="COURIER">COURIER</option>
                    </select>
                </div>
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No shipments yet')}
                    description={t(
                        'empty_desc',
                        'Use auto-booking to draft requests from ready-to-ship orders, or register one manually.',
                    )}
                />
            ) : view === 'table' ? (
                <ErpDataTable data={rows} columns={columns} getRowId={(r) => r.shipment_id} />
            ) : (
                <KanbanBoard rows={rows} />
            )}

            <AutoBookingModal
                open={autoOpen}
                onClose={() => setAutoOpen(false)}
                onCreated={() => {
                    setAutoOpen(false);
                    refetch();
                }}
            />
        </div>
    );
}

function KanbanBoard({ rows }: { rows: ShipmentRow[] }) {
    const t = useT('shipment');
    return (
        <div className="grid grid-cols-6 gap-3">
            {STAGES.map((stage) => {
                const items = rows.filter((r) => r.status === stage);
                return (
                    <div key={stage} className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-semibold uppercase">
                                {stage.replace('_', ' ')}
                            </span>
                            <span className="text-xs bg-muted rounded px-1.5">{items.length}</span>
                        </div>
                        <div className="space-y-2 min-h-[120px]">
                            {items.map((r) => {
                                const d = dDay(r.etd);
                                return (
                                    <Link
                                        key={r.shipment_id}
                                        href={`/shipment/${r.shipment_id}`}
                                        className="block card-elevated p-3 hover:shadow-md transition-shadow"
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-medium truncate">
                                                {r.sp?.kr_display_name ??
                                                    r.sp?.legal_name ??
                                                    r.sp_id}
                                            </span>
                                            {r.brand && (
                                                <span
                                                    className={`text-[10px] px-1.5 py-0.5 rounded ${BRAND_COLORS[r.brand] ?? 'badge-gray'}`}
                                                >
                                                    {r.brand}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {r.total_qty_m
                                                ? `${formatNumber(Number(r.total_qty_m))}m`
                                                : '-'}{' '}
                                            · {r.ship_mode}
                                        </p>
                                        <p className="text-xs text-muted-foreground font-mono">
                                            {r.etd ? formatDate(r.etd) : '-'}
                                        </p>
                                        {d.tone !== 'normal' && r.etd && (
                                            <p
                                                className={`text-xs mt-1 inline-flex items-center gap-1 ${
                                                    d.tone === 'danger'
                                                        ? 'text-danger font-bold'
                                                        : 'text-warning'
                                                }`}
                                            >
                                                <AlertTriangle className="h-3 w-3" />
                                                {d.text}
                                            </p>
                                        )}
                                    </Link>
                                );
                            })}
                            {items.length === 0 && (
                                <div className="flex items-center justify-center h-20 text-xs text-muted-foreground border border-dashed rounded">
                                    {t('empty_stage', 'None')}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
