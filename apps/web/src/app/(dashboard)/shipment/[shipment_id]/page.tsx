'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { PageHeader, Button, KpiCard, ErpTabs } from '@solto/ui'
import { ArrowLeft, Truck, Check, X } from 'lucide-react'
import { formatDate, formatNumber } from '@solto/shared'
import {
    getShipmentDetail,
    updateShipmentStatus,
    updateShipment,
    getForwardersForSelect,
    generateInvoiceFromShipment,
    getCommercialInvoices,
} from '@/actions/logistics'

const NEXT_STATUS: Record<string, string | null> = {
    BOOKING_REQUESTED: 'BOOKED',
    BOOKED: 'PACKED',
    PACKED: 'SHIPPED',
    SHIPPED: 'IN_TRANSIT',
    IN_TRANSIT: 'DELIVERED',
    DELIVERED: null,
    CANCELLED: null,
}

const NEXT_LABEL: Record<string, string> = {
    BOOKING_REQUESTED: 'Mark as booked',
    BOOKED: 'Start packing',
    PACKED: 'Confirm shipment',
    SHIPPED: 'Mark in transit',
    IN_TRANSIT: 'Mark delivered',
}

const STATUS_COLORS: Record<string, string> = {
    BOOKING_REQUESTED: 'badge-gray',
    BOOKED: 'badge-blue',
    PACKED: 'badge-purple',
    SHIPPED: 'badge-yellow',
    IN_TRANSIT: 'badge-yellow',
    DELIVERED: 'badge-green',
    CANCELLED: 'badge-red',
}

export default function ShipmentDetailPage() {
    const params = useParams<{ shipment_id: string }>()
    const router = useRouter()
    const t = useT('shipment_detail')
    const qc = useQueryClient()
    const [tab, setTab] = useState<'lines' | 'logistics' | 'documents'>('lines')

    const { data, isLoading } = useQuery({
        queryKey: ['shipment-detail', params.shipment_id],
        queryFn: async () => {
            const r = await getShipmentDetail({ shipment_id: params.shipment_id })
            if (!r.success) throw new Error(r.error.message)
            return r.data
        },
    })

    const advance = useMutation({
        mutationFn: async () => {
            if (!data) return
            const next = NEXT_STATUS[(data as { shipment: { status: string } }).shipment.status]
            if (!next) throw new Error('No next status available')
            const isShipConfirm = next === 'SHIPPED'
            const r = await updateShipmentStatus({
                shipment_id: params.shipment_id,
                status: next as 'BOOKED' | 'PACKED' | 'SHIPPED' | 'IN_TRANSIT' | 'DELIVERED',
                ...(isShipConfirm
                    ? { actual_ship_date: new Date().toISOString().slice(0, 10) }
                    : {}),
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('advanced', 'Status updated'))
            qc.invalidateQueries({ queryKey: ['shipment-detail', params.shipment_id] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const cancel = useMutation({
        mutationFn: async () => {
            const r = await updateShipmentStatus({
                shipment_id: params.shipment_id,
                status: 'CANCELLED',
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('cancelled', 'Shipment cancelled'))
            qc.invalidateQueries({ queryKey: ['shipment-detail', params.shipment_id] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    if (isLoading) {
        return (
            <div className="p-6">
                <p className="text-sm text-muted-foreground">{t('loading', 'Loading...')}</p>
            </div>
        )
    }
    if (!data) return null

    const { shipment, lines } = data as {
        shipment: {
            shipment_id: string
            shipment_type: string
            sp_id: string
            brand: string | null
            etd: string | null
            eta: string | null
            actual_ship_date: string | null
            ship_mode: string
            bl_type: string | null
            bl_number: string | null
            on_behalf_of: string | null
            freight_terms: string | null
            description_of_goods: string | null
            forwarder_id: string | null
            total_qty_m: number | null
            total_rolls: number | null
            gross_weight_kg: number | null
            volume_cbm: number | null
            status: string
            sp: { kr_display_name: string | null; legal_name: string | null; country: string | null } | null
            account_bp: { kr_display_name: string | null; legal_name: string | null; country: string | null } | null
            forwarder: { kr_display_name: string | null; legal_name: string | null } | null
            entity: { entity_id: string; legal_name: string } | null
        }
        lines: Array<{
            line_id: number
            order_id: string
            qty_m: number
            rolls: number | null
            unit_price: number | null
            total_amount: number | null
            items: { item_id: string; common_name: string | null; thickness_mm: number | null } | null
            color_variants: { color_id: string; color_name_en: string | null } | null
            sales_orders: { order_id: string; po_number: string; brand: string | null; season: string | null } | null
        }>
    }

    const next = NEXT_STATUS[shipment.status]
    const isFinal = shipment.status === 'DELIVERED' || shipment.status === 'CANCELLED'

    return (
        <div className="p-6 space-y-6">
            <button
                onClick={() => router.back()}
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
            >
                <ArrowLeft className="h-3 w-3" /> {t('back', 'Back')}
            </button>

            <PageHeader
                title={
                    <span className="font-mono">
                        {shipment.shipment_id}
                        <span
                            className={`badge-status ml-2 ${STATUS_COLORS[shipment.status] ?? 'badge-gray'}`}
                        >
                            {shipment.status}
                        </span>
                    </span>
                }
                subtitle={
                    <span>
                        {shipment.sp?.kr_display_name ?? shipment.sp?.legal_name ?? shipment.sp_id}
                        {' · '}
                        {shipment.ship_mode}
                        {' · '}
                        {shipment.brand ?? '-'}
                    </span>
                }
                actions={
                    <div className="flex gap-2">
                        {!isFinal && (
                            <Button variant="secondary" onClick={() => cancel.mutate()}>
                                <X /> {t('cancel_shipment', 'Cancel')}
                            </Button>
                        )}
                        {next && (
                            <Button onClick={() => advance.mutate()}>
                                {next === 'SHIPPED' ? <Truck /> : <Check />}
                                {t(`next_${shipment.status.toLowerCase()}`, NEXT_LABEL[shipment.status] ?? 'Advance')}
                            </Button>
                        )}
                    </div>
                }
            />

            <div className="grid grid-cols-4 gap-3">
                <KpiCard
                    label={t('kpi_qty', 'Total qty')}
                    value={shipment.total_qty_m ? `${formatNumber(Number(shipment.total_qty_m))}m` : '-'}
                />
                <KpiCard
                    label={t('kpi_rolls', 'Rolls')}
                    value={shipment.total_rolls ?? '-'}
                />
                <KpiCard
                    label={t('kpi_gw', 'Gross weight')}
                    value={
                        shipment.gross_weight_kg
                            ? `${formatNumber(Number(shipment.gross_weight_kg))} kg`
                            : '-'
                    }
                />
                <KpiCard
                    label={t('kpi_cbm', 'Volume')}
                    value={shipment.volume_cbm ? `${Number(shipment.volume_cbm).toFixed(3)} CBM` : '-'}
                />
            </div>

            <ErpTabs
                value={tab}
                onChange={(v) => setTab(v as typeof tab)}
                items={[
                    { key: 'lines', label: t('tab_lines', 'Lines'), count: lines.length },
                    { key: 'logistics', label: t('tab_logistics', 'Logistics & Documents') },
                    { key: 'documents', label: t('tab_invoice', 'Invoice') },
                ]}
            />

            {tab === 'lines' && <LinesTable lines={lines} />}
            {tab === 'logistics' && (
                <LogisticsForm
                    shipmentId={params.shipment_id}
                    shipment={shipment}
                    onSaved={() =>
                        qc.invalidateQueries({ queryKey: ['shipment-detail', params.shipment_id] })
                    }
                />
            )}
            {tab === 'documents' && (
                <InvoiceTab
                    shipmentId={params.shipment_id}
                    shipmentStatus={shipment.status}
                />
            )}
        </div>
    )
}

function InvoiceTab({
    shipmentId,
    shipmentStatus,
}: {
    shipmentId: string
    shipmentStatus: string
}) {
    const t = useT('shipment_detail')
    const router = useRouter()
    const qc = useQueryClient()

    type ShipInv = {
        invoice_id: string
        invoice_number: string
        invoice_type: string
        status: string | null
        total_amount: number
        currency: string
        shipment_id: string | null
    }
    const { data: invoices = [] } = useQuery<ShipInv[]>({
        queryKey: ['shipment-invoices', shipmentId],
        queryFn: async () => {
            const r = await getCommercialInvoices({})
            if (!r.success) throw new Error(r.error.message)
            return (r.data as unknown as ShipInv[]).filter((i) => i.shipment_id === shipmentId)
        },
    })

    const generate = useMutation({
        mutationFn: async () => {
            const r = await generateInvoiceFromShipment({ shipment_id: shipmentId })
            if (!r.success) throw new Error(r.error.message)
            return r.data as { invoice_id: string; invoice_number: string }
        },
        onSuccess: (data) => {
            toast.success(t('invoice_generated', 'Invoice {n} created', { n: data.invoice_number }))
            qc.invalidateQueries({ queryKey: ['shipment-invoices', shipmentId] })
            router.push(`/shipment/invoice/${data.invoice_id}`)
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const canGenerate =
        invoices.length === 0 &&
        (shipmentStatus === 'PACKED' ||
            shipmentStatus === 'SHIPPED' ||
            shipmentStatus === 'IN_TRANSIT' ||
            shipmentStatus === 'DELIVERED')

    if (invoices.length > 0) {
        return (
            <div className="space-y-2">
                {invoices.map((inv) => (
                    <Link
                        key={inv.invoice_id}
                        href={`/shipment/invoice/${inv.invoice_id}`}
                        className="card-elevated p-4 flex items-center justify-between hover:shadow-md transition-shadow"
                    >
                        <div>
                            <p className="font-mono font-semibold">
                                {inv.invoice_number}{' '}
                                <span className="badge-status badge-blue ml-1">
                                    {inv.invoice_type}
                                </span>
                                <span className="badge-status badge-gray ml-1">
                                    {inv.status ?? 'DRAFT'}
                                </span>
                            </p>
                        </div>
                        <p className="font-mono text-sm">
                            {formatNumber(Number(inv.total_amount))} {inv.currency}
                        </p>
                    </Link>
                ))}
            </div>
        )
    }

    return (
        <div className="card-elevated p-6 text-center space-y-3 mt-2">
            <p className="text-sm text-muted-foreground">
                {canGenerate
                    ? t(
                          'no_invoice_yet',
                          'No invoice has been generated for this shipment.',
                      )
                    : t(
                          'invoice_locked',
                          'Mark the shipment as packed before generating an invoice.',
                      )}
            </p>
            <Button onClick={() => generate.mutate()} disabled={!canGenerate || generate.isPending}>
                {generate.isPending
                    ? t('generating', 'Generating...')
                    : t('generate_invoice', 'Generate invoice')}
            </Button>
        </div>
    )
}

function LinesTable({
    lines,
}: {
    lines: Array<{
        line_id: number
        order_id: string
        qty_m: number
        rolls: number | null
        unit_price: number | null
        total_amount: number | null
        items: { item_id: string; common_name: string | null } | null
        color_variants: { color_id: string; color_name_en: string | null } | null
        sales_orders: { po_number: string; brand: string | null } | null
    }>
}) {
    const t = useT('shipment_detail')
    if (lines.length === 0) {
        return (
            <p className="text-sm text-muted-foreground p-6 border border-dashed rounded">
                {t('no_lines', 'No shipment lines.')}
            </p>
        )
    }
    return (
        <table className="w-full text-sm">
            <thead>
                <tr className="text-left border-b text-xs text-muted-foreground">
                    <th className="py-2">PO</th>
                    <th className="py-2">{t('col_item', 'Item')}</th>
                    <th className="py-2">{t('col_color', 'Color')}</th>
                    <th className="py-2 text-right">{t('col_qty', 'Qty (m)')}</th>
                    <th className="py-2 text-right">{t('col_rolls', 'Rolls')}</th>
                    <th className="py-2 text-right">{t('col_unit_price', 'Unit')}</th>
                    <th className="py-2 text-right">{t('col_amount', 'Amount')}</th>
                </tr>
            </thead>
            <tbody>
                {lines.map((l) => (
                    <tr key={l.line_id} className="border-b">
                        <td className="py-2">
                            <Link
                                href={`/weekly?po=${l.sales_orders?.po_number ?? ''}`}
                                className="text-info hover:underline font-mono text-xs"
                            >
                                {l.sales_orders?.po_number ?? '-'}
                            </Link>
                        </td>
                        <td className="py-2">{l.items?.common_name ?? '-'}</td>
                        <td className="py-2">{l.color_variants?.color_name_en ?? '-'}</td>
                        <td className="py-2 text-right font-mono">
                            {formatNumber(Number(l.qty_m))}
                        </td>
                        <td className="py-2 text-right font-mono">{l.rolls ?? '-'}</td>
                        <td className="py-2 text-right font-mono">
                            {l.unit_price != null ? `$${Number(l.unit_price).toFixed(2)}` : '-'}
                        </td>
                        <td className="py-2 text-right font-mono">
                            {l.total_amount != null
                                ? `$${formatNumber(Number(l.total_amount))}`
                                : '-'}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    )
}

function LogisticsForm({
    shipmentId,
    shipment,
    onSaved,
}: {
    shipmentId: string
    shipment: {
        etd: string | null
        eta: string | null
        bl_type: string | null
        bl_number: string | null
        on_behalf_of: string | null
        freight_terms: string | null
        description_of_goods: string | null
        forwarder_id: string | null
    }
    onSaved: () => void
}) {
    const t = useT('shipment_detail')
    const [etd, setEtd] = useState(shipment.etd ?? '')
    const [eta, setEta] = useState(shipment.eta ?? '')
    const [forwarderId, setForwarderId] = useState(shipment.forwarder_id ?? '')
    const [blType, setBlType] = useState(shipment.bl_type ?? '')
    const [blNumber, setBlNumber] = useState(shipment.bl_number ?? '')
    const [onBehalf, setOnBehalf] = useState(shipment.on_behalf_of ?? '')
    const [freightTerms, setFreightTerms] = useState(shipment.freight_terms ?? 'COLLECT')
    const [description, setDescription] = useState(
        shipment.description_of_goods ?? 'WOVEN FABRIC',
    )

    const { data: forwarders = [] } = useQuery({
        queryKey: ['forwarders'],
        queryFn: async () => {
            const r = await getForwardersForSelect({})
            if (!r.success) throw new Error(r.error.message)
            return r.data as Array<{ bp_id: string; kr_display_name: string | null; legal_name: string }>
        },
    })

    const save = useMutation({
        mutationFn: async () => {
            const r = await updateShipment({
                shipment_id: shipmentId,
                etd: etd || null,
                eta: eta || null,
                forwarder_id: forwarderId || null,
                bl_type: blType || null,
                bl_number: blNumber || null,
                on_behalf_of: onBehalf || null,
                freight_terms: freightTerms || null,
                description_of_goods: description || null,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('saved', 'Saved'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <div className="card-elevated p-5 space-y-4">
            <div className="grid grid-cols-3 gap-4">
                <div>
                    <label className="text-sm">ETD</label>
                    <input
                        type="date"
                        value={etd}
                        onChange={(e) => setEtd(e.target.value)}
                        className="erp-select w-full"
                    />
                </div>
                <div>
                    <label className="text-sm">ETA</label>
                    <input
                        type="date"
                        value={eta}
                        onChange={(e) => setEta(e.target.value)}
                        className="erp-select w-full"
                    />
                </div>
                <div>
                    <label className="text-sm">{t('field_forwarder', 'Forwarder')}</label>
                    <select
                        value={forwarderId}
                        onChange={(e) => setForwarderId(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="">—</option>
                        {forwarders.map((f) => (
                            <option key={f.bp_id} value={f.bp_id}>
                                {f.kr_display_name ?? f.legal_name}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="text-sm">{t('field_bl_type', 'B/L type')}</label>
                    <select
                        value={blType}
                        onChange={(e) => setBlType(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="">—</option>
                        <option value="SURRENDER">SURRENDER</option>
                        <option value="ORIGINAL">ORIGINAL</option>
                    </select>
                </div>
                <div>
                    <label className="text-sm">{t('field_bl_number', 'B/L number')}</label>
                    <input
                        value={blNumber}
                        onChange={(e) => setBlNumber(e.target.value)}
                        className="erp-select w-full font-mono"
                    />
                </div>
                <div>
                    <label className="text-sm">{t('field_freight', 'Freight terms')}</label>
                    <select
                        value={freightTerms}
                        onChange={(e) => setFreightTerms(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="COLLECT">COLLECT</option>
                        <option value="PREPAID">PREPAID</option>
                    </select>
                </div>
                <div className="col-span-2">
                    <label className="text-sm">{t('field_on_behalf', 'On behalf of')}</label>
                    <input
                        value={onBehalf}
                        onChange={(e) => setOnBehalf(e.target.value)}
                        className="erp-select w-full"
                        placeholder="ON BEHALF OF SOLTO INDUSTRIES"
                    />
                </div>
                <div>
                    <label className="text-sm">
                        {t('field_description', 'Description of goods')}
                    </label>
                    <input
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="erp-select w-full"
                    />
                </div>
            </div>
            <div className="flex justify-end">
                <Button onClick={() => save.mutate()} disabled={save.isPending}>
                    {save.isPending ? t('saving', 'Saving...') : t('save', 'Save')}
                </Button>
            </div>
        </div>
    )
}
