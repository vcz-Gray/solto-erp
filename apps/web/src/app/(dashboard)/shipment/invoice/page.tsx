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
    EmptyState,
    ErpTabs,
} from '@solto/ui'
import { formatCurrency, formatDate } from '@solto/shared'
import { getCommercialInvoices } from '@/actions/logistics'

type InvoiceRow = {
    invoice_id: string
    invoice_number: string
    invoice_type: string
    sp_id: string
    invoice_date: string
    currency: string
    total_amount: number
    payment_terms: string | null
    payment_due_date: string | null
    status: string | null
    sp: { bp_id: string; kr_display_name: string | null; legal_name: string | null; country: string | null } | null
    entity: { entity_id: string; legal_name: string } | null
}

const TYPE_COLORS: Record<string, string> = {
    K: 'badge-blue',
    V: 'badge-purple',
    G: 'badge-yellow',
    '0': 'badge-gray',
    ZERO: 'badge-gray',
}

const STATUS_COLORS: Record<string, string> = {
    DRAFT: 'badge-gray',
    ISSUED: 'badge-blue',
    SENT: 'badge-purple',
    PARTIALLY_PAID: 'badge-yellow',
    PAID: 'badge-green',
    OVERDUE: 'badge-red',
    CANCELLED: 'badge-red',
}

export default function InvoicePage() {
    const t = useT('invoice')
    const [typeTab, setTypeTab] = useState<'all' | 'K' | 'V' | 'G' | '0' | 'overdue'>('all')
    const [statusFilter, setStatusFilter] = useState('')
    const [search, setSearch] = useState('')

    const { data: rows = [], isLoading } = useQuery({
        queryKey: ['invoices', typeTab, statusFilter, search],
        queryFn: async () => {
            const r = await getCommercialInvoices({
                invoice_type:
                    typeTab === 'all' || typeTab === 'overdue' ? undefined : typeTab,
                status: statusFilter || undefined,
                overdue_only: typeTab === 'overdue',
                q: search || undefined,
            })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as InvoiceRow[]
        },
    })

    const kpis = useMemo(() => {
        const today = new Date().toISOString().slice(0, 10)
        let totalIssued = 0
        let unpaid = 0
        let overdueAmount = 0
        let countOverdue = 0
        for (const r of rows) {
            const amt = Number(r.total_amount ?? 0)
            if (r.status === 'CANCELLED') continue
            totalIssued += amt
            if (r.status === 'PAID') continue
            unpaid += amt
            if (
                r.payment_due_date != null &&
                r.payment_due_date < today &&
                r.status !== 'PAID'
            ) {
                overdueAmount += amt
                countOverdue++
            }
        }
        return {
            totalIssued,
            unpaid,
            overdueAmount,
            countOverdue,
            count: rows.length,
        }
    }, [rows])

    const columns: ErpColumnDef<InvoiceRow>[] = [
        {
            id: 'invoice_number',
            accessorKey: 'invoice_number',
            header: 'Invoice #',
            cell: ({ row }) => (
                <Link
                    href={`/shipment/invoice/${row.original.invoice_id}`}
                    className="font-mono text-xs text-info hover:underline"
                >
                    {row.original.invoice_number}
                </Link>
            ),
            meta: { label: 'Invoice #' },
        },
        {
            id: 'invoice_type',
            accessorKey: 'invoice_type',
            header: t('col_type', 'Type'),
            cell: ({ getValue }) => {
                const v = String(getValue())
                return (
                    <span className={`badge-status ${TYPE_COLORS[v] ?? 'badge-gray'}`}>{v}</span>
                )
            },
            meta: { label: 'Type', align: 'center' },
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: t('col_status', 'Status'),
            cell: ({ getValue }) => {
                const v = String(getValue() ?? 'DRAFT')
                return (
                    <span className={`badge-status ${STATUS_COLORS[v] ?? 'badge-gray'}`}>{v}</span>
                )
            },
            meta: { label: 'Status', align: 'center' },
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
            id: 'entity',
            header: t('col_entity', 'Entity'),
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground">
                    {row.original.entity?.legal_name ?? '-'}
                </span>
            ),
            meta: { label: 'Entity' },
        },
        {
            id: 'invoice_date',
            accessorKey: 'invoice_date',
            header: t('col_date', 'Date'),
            cell: ({ getValue }) => (
                <span className="text-xs font-mono">{formatDate(String(getValue()))}</span>
            ),
            meta: { label: 'Date' },
        },
        {
            id: 'total_amount',
            accessorKey: 'total_amount',
            header: t('col_amount', 'Amount'),
            cell: ({ row }) => (
                <span className="cell-mono">
                    {formatCurrency(Number(row.original.total_amount), row.original.currency)}
                </span>
            ),
            meta: { label: 'Amount', align: 'right' },
        },
        {
            id: 'payment_due_date',
            accessorKey: 'payment_due_date',
            header: t('col_due', 'Due'),
            cell: ({ row }) => {
                const v = row.original.payment_due_date
                if (!v) return <span className="text-muted-foreground">-</span>
                const today = new Date().toISOString().slice(0, 10)
                const overdue =
                    v < today && row.original.status !== 'PAID' && row.original.status !== 'CANCELLED'
                return (
                    <span className={`text-xs font-mono ${overdue ? 'text-danger font-bold' : ''}`}>
                        {formatDate(v)}
                        {overdue ? ' !' : ''}
                    </span>
                )
            },
            meta: { label: 'Due' },
        },
        {
            id: 'payment_terms',
            accessorKey: 'payment_terms',
            header: t('col_terms', 'Terms'),
            cell: ({ getValue }) => (
                <span className="text-xs">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Terms' },
        },
    ]

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', 'Commercial Invoices')}
                subtitle={t(
                    'subtitle',
                    'K (KR export) / V (VN export) / G (domestic) / 0 (transfer paper). Generate one from a confirmed shipment.',
                )}
            />

            <div className="grid grid-cols-4 gap-3">
                <KpiCard label={t('kpi_count', 'Invoices')} value={kpis.count} />
                <KpiCard
                    label={t('kpi_total', 'Total amount')}
                    value={formatCurrency(kpis.totalIssued, 'USD')}
                />
                <KpiCard
                    label={t('kpi_unpaid', 'Unpaid')}
                    value={formatCurrency(kpis.unpaid, 'USD')}
                    tone="warning"
                />
                <KpiCard
                    label={t('kpi_overdue', 'Overdue')}
                    value={formatCurrency(kpis.overdueAmount, 'USD')}
                    tone="danger"
                    hint={
                        kpis.countOverdue > 0
                            ? t('overdue_hint', '{n} invoices', { n: kpis.countOverdue })
                            : undefined
                    }
                />
            </div>

            <ErpTabs
                value={typeTab}
                onChange={(v) => setTypeTab(v as typeof typeTab)}
                items={[
                    { key: 'all', label: t('tab_all', 'All') },
                    { key: 'K', label: 'K — KR Export' },
                    { key: 'V', label: 'V — VN Export' },
                    { key: 'G', label: 'G — Domestic' },
                    { key: '0', label: '0 — Transfer paper' },
                    { key: 'overdue', label: t('tab_overdue', 'Overdue') },
                ]}
            />

            <div className="flex items-center gap-3 text-sm">
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="erp-select w-40"
                >
                    <option value="">{t('all_status', 'All status')}</option>
                    {['DRAFT', 'ISSUED', 'SENT', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED'].map(
                        (s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ),
                    )}
                </select>
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('search_ph', 'Invoice # search')}
                    className="erp-select flex-1 max-w-md font-mono"
                />
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No invoices')}
                    description={t(
                        'empty_desc',
                        'Generate an invoice from a confirmed shipment in the shipment detail page.',
                    )}
                />
            ) : (
                <ErpDataTable
                isLoading={isLoading}
                    data={rows}
                    columns={columns}
                    getRowId={(r) => r.invoice_id}
                />
            )}
        </div>
    )
}
