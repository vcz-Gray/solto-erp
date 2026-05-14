'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import {
    PageHeader,
    KpiCard,
    ErpDataTable,
    type ErpColumnDef,
    Button,
    EmptyState,
} from '@solto/ui'
import { Plus, AlertTriangle } from 'lucide-react'
import { formatDate, formatNumber } from '@solto/shared'
import { getProductionOrders } from '@/actions/production'
import { ML_NEGOTIABLE_THRESHOLD_M } from '@/lib/production-constants'
import { CreateStpoModal } from '@/app/(dashboard)/production/stpo/create-stpo-modal'

type StpoRow = {
    po_id: string
    order_id: string | null
    factory_id: string
    item_id: string
    color_id: string
    total_qty_m: number
    stock_qty_m: number | null
    remarks: string | null
    approval_chain: string | null
    status: string
    issued_date: string | null
    created_at: string | null
    items: {
        item_id: string
        common_name: string | null
        thickness_mm: number | null
    } | null
    color_variants: {
        color_id: string
        color_name_en: string | null
    } | null
    business_partners: {
        bp_id: string
        kr_display_name: string | null
        legal_name: string | null
        country: string | null
    } | null
}

const STATUS_COLORS: Record<string, string> = {
    DRAFT: 'badge-gray',
    ISSUED: 'badge-blue',
    IN_PRODUCTION: 'badge-yellow',
    COMPLETED: 'badge-green',
    CANCELLED: 'badge-red',
}

export default function StpoPage() {
    const t = useT('stpo')
    const [statusFilter, setStatusFilter] = useState<string>('')
    const [createOpen, setCreateOpen] = useState(false)

    const { data: rows = [], isLoading, refetch } = useQuery({
        queryKey: ['stpo-list', statusFilter],
        queryFn: async () => {
            const r = await getProductionOrders({ status: statusFilter || undefined })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as StpoRow[]
        },
    })

    const counts = useMemo(() => {
        const c = { DRAFT: 0, ISSUED: 0, IN_PRODUCTION: 0, COMPLETED: 0, CANCELLED: 0 }
        for (const r of rows) {
            if (r.status in c) c[r.status as keyof typeof c]++
        }
        return c
    }, [rows])

    const shortageAlerts = useMemo(() => {
        const negotiable: StpoRow[] = []
        const needsProduction: StpoRow[] = []
        for (const r of rows) {
            if (r.status !== 'DRAFT') continue
            const stock = Number(r.stock_qty_m ?? 0)
            const total = Number(r.total_qty_m)
            const newProd = total - stock
            if (newProd <= 0) continue
            if (newProd <= ML_NEGOTIABLE_THRESHOLD_M) negotiable.push(r)
            else needsProduction.push(r)
        }
        return { negotiable, needsProduction }
    }, [rows])

    const columns: ErpColumnDef<StpoRow>[] = [
        {
            id: 'po_id',
            accessorKey: 'po_id',
            header: t('col_po_no', 'PO #'),
            cell: ({ row }) => (
                <Link
                    href={`/production/stpo/${row.original.po_id}`}
                    className="font-mono text-xs font-medium text-info hover:underline"
                >
                    {row.original.po_id}
                </Link>
            ),
            meta: { label: 'STPO' },
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: t('col_status', 'Status'),
            cell: ({ getValue }) => (
                <span className={`badge-status ${STATUS_COLORS[String(getValue())] ?? 'badge-gray'}`}>
                    {String(getValue())}
                </span>
            ),
            meta: { label: 'Status', align: 'center' },
        },
        {
            id: 'factory',
            header: t('col_factory', 'Factory'),
            cell: ({ row }) => (
                <span>
                    {row.original.business_partners?.kr_display_name ??
                        row.original.business_partners?.legal_name ??
                        row.original.factory_id}
                </span>
            ),
            meta: { label: 'Factory' },
        },
        {
            id: 'item',
            header: t('col_item', 'Item'),
            cell: ({ row }) => (
                <span className="font-medium">
                    {row.original.items?.common_name ?? row.original.item_id}
                </span>
            ),
            meta: { label: 'Item' },
        },
        {
            id: 'color',
            header: t('col_color', 'Color'),
            cell: ({ row }) => (
                <span>
                    {row.original.color_variants?.color_name_en ?? row.original.color_id}
                </span>
            ),
            meta: { label: 'Color' },
        },
        {
            id: 'total_qty',
            accessorKey: 'total_qty_m',
            header: t('col_total', 'Total (m)'),
            cell: ({ getValue }) => (
                <span className="cell-mono">{formatNumber(Number(getValue()))}</span>
            ),
            meta: { label: 'Total', align: 'right' },
        },
        {
            id: 'stock',
            accessorKey: 'stock_qty_m',
            header: t('col_stock', 'Stock used'),
            cell: ({ getValue }) => {
                const v = Number(getValue() ?? 0)
                return v > 0 ? (
                    <span className="cell-mono text-info">{formatNumber(v)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Stock used', align: 'right' },
        },
        {
            id: 'new_prod',
            header: t('col_new', 'New (m)'),
            cell: ({ row }) => {
                const newProd =
                    Number(row.original.total_qty_m) - Number(row.original.stock_qty_m ?? 0)
                return <span className="cell-mono">{formatNumber(newProd)}</span>
            },
            meta: { label: 'New', align: 'right' },
        },
        {
            id: 'issued_date',
            accessorKey: 'issued_date',
            header: t('col_issued', 'Issued'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                return v ? (
                    <span className="text-xs font-mono">{formatDate(v)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Issued' },
        },
    ]

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', '공장 발주서')}
                subtitle={t(
                    'subtitle',
                    'Internal purchase orders sent to factories. Issue from a weekly sales order, deduct stock, and track each lot.',
                )}
                actions={
                    <Button onClick={() => setCreateOpen(true)}>
                        <Plus /> {t('new', '신규 발주')}
                    </Button>
                }
            />

            <div className="grid grid-cols-5 gap-3">
                <KpiCard label="DRAFT" value={counts.DRAFT} tone="default" />
                <KpiCard label="ISSUED" value={counts.ISSUED} tone="info" />
                <KpiCard label="IN PROD" value={counts.IN_PRODUCTION} tone="warning" />
                <KpiCard label="COMPLETED" value={counts.COMPLETED} tone="success" />
                <KpiCard label="CANCELLED" value={counts.CANCELLED} tone="default" />
            </div>

            {(shortageAlerts.negotiable.length > 0 || shortageAlerts.needsProduction.length > 0) && (
                <div className="card-elevated p-4 border-l-4 border-l-warning bg-warning-soft/50">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="text-warning h-5 w-5 mt-0.5" />
                        <div className="flex-1 space-y-2">
                            <p className="text-sm font-semibold">
                                {t('shortage_title', 'Draft purchase orders short on ML/STOCK')}
                            </p>
                            {shortageAlerts.negotiable.length > 0 && (
                                <p className="text-xs">
                                    <span className="badge-status badge-yellow mr-2">
                                        {t('shortage_negotiable', 'Negotiable')}
                                    </span>
                                    {t(
                                        'shortage_negotiable_desc',
                                        '{n} purchase order(s) short by ≤ {threshold}m — can ship as-is after buyer agreement.',
                                        {
                                            n: shortageAlerts.negotiable.length,
                                            threshold: ML_NEGOTIABLE_THRESHOLD_M,
                                        },
                                    )}
                                </p>
                            )}
                            {shortageAlerts.needsProduction.length > 0 && (
                                <p className="text-xs">
                                    <span className="badge-status badge-red mr-2">
                                        {t('shortage_production', 'Needs production')}
                                    </span>
                                    {t(
                                        'shortage_production_desc',
                                        '{n} purchase order(s) short by > {threshold}m — additional production required.',
                                        {
                                            n: shortageAlerts.needsProduction.length,
                                            threshold: ML_NEGOTIABLE_THRESHOLD_M,
                                        },
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="flex items-center gap-3 text-sm">
                <label>{t('filter_status', 'Status')}</label>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="erp-select w-40"
                >
                    <option value="">— {t('all', 'all')} —</option>
                    {['DRAFT', 'ISSUED', 'IN_PRODUCTION', 'COMPLETED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No purchase orders')}
                    description={t(
                        'empty_desc',
                        'Issue a purchase order from a weekly sales order and send it to the factory.',
                    )}
                />
            ) : (
                <ErpDataTable
                isLoading={isLoading}
                    data={rows}
                    columns={columns}
                    getRowId={(r) => r.po_id}
                />
            )}

            <CreateStpoModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                onCreated={() => {
                    setCreateOpen(false)
                    refetch()
                }}
            />
        </div>
    )
}
