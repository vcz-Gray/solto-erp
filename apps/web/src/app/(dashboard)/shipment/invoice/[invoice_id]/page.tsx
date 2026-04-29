'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { PageHeader, Button, KpiCard } from '@solto/ui'
import { ArrowLeft, Send, X, FileDown, Loader2 } from 'lucide-react'
import { formatCurrency, formatDate } from '@solto/shared'
import {
    getCommercialInvoiceDetail,
    markInvoiceSent,
    cancelCommercialInvoice,
    renderInvoicePdfAction,
    getInvoicePdfUrl,
    updateCommercialInvoice,
} from '@/actions/logistics'
import { ApprovalCard } from '@/components/approvals/approval-card'

const TYPE_COLORS: Record<string, string> = {
    K: 'badge-blue',
    V: 'badge-purple',
    G: 'badge-yellow',
    '0': 'badge-gray',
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

export default function InvoiceDetailPage() {
    const params = useParams<{ invoice_id: string }>()
    const router = useRouter()
    const t = useT('invoice_detail')
    const qc = useQueryClient()

    const { data, isLoading } = useQuery({
        queryKey: ['invoice-detail', params.invoice_id],
        queryFn: async () => {
            const r = await getCommercialInvoiceDetail({ invoice_id: params.invoice_id })
            if (!r.success) throw new Error(r.error.message)
            return r.data
        },
    })

    const send = useMutation({
        mutationFn: async () => {
            const r = await markInvoiceSent({ invoice_id: params.invoice_id })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('sent', 'Marked as sent'))
            qc.invalidateQueries({ queryKey: ['invoice-detail', params.invoice_id] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const cancel = useMutation({
        mutationFn: async () => {
            const r = await cancelCommercialInvoice({ invoice_id: params.invoice_id })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('cancelled', 'Invoice cancelled'))
            qc.invalidateQueries({ queryKey: ['invoice-detail', params.invoice_id] })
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

    const { invoice, lines, shipment } = data as {
        invoice: InvoiceFull
        lines: Array<InvoiceLineRow>
        shipment: {
            shipment_id: string
            etd: string | null
            eta: string | null
            actual_ship_date: string | null
            ship_mode: string
            bl_number: string | null
            total_qty_m: number | null
            total_rolls: number | null
            gross_weight_kg: number | null
            volume_cbm: number | null
        } | null
    }

    const status = invoice.status ?? 'DRAFT'
    const isFinal = status === 'CANCELLED' || status === 'PAID'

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
                        {invoice.invoice_number}{' '}
                        <span
                            className={`badge-status ml-1 ${TYPE_COLORS[invoice.invoice_type] ?? 'badge-gray'}`}
                        >
                            {invoice.invoice_type}
                        </span>
                        <span
                            className={`badge-status ml-1 ${STATUS_COLORS[status] ?? 'badge-gray'}`}
                        >
                            {status}
                        </span>
                    </span>
                }
                subtitle={
                    <span>
                        {invoice.sp?.kr_display_name ?? invoice.sp?.legal_name ?? invoice.sp_id}
                        {' · '}
                        {formatDate(invoice.invoice_date)}
                        {' · '}
                        {invoice.entity?.legal_name ?? '-'}
                    </span>
                }
                actions={
                    <div className="flex gap-2">
                        <InvoicePdfButton invoiceId={invoice.invoice_id} />
                        {!isFinal && status !== 'SENT' && (
                            <Button variant="secondary" onClick={() => cancel.mutate()}>
                                <X /> {t('cancel_invoice', 'Cancel')}
                            </Button>
                        )}
                        {status === 'ISSUED' && (
                            <Button onClick={() => send.mutate()}>
                                <Send /> {t('mark_sent', 'Mark as sent')}
                            </Button>
                        )}
                    </div>
                }
            />

            <ApprovalCard
                targetType="COMMERCIAL_INVOICE"
                targetId={invoice.invoice_id}
                title={`${invoice.invoice_number} · ${invoice.sp?.legal_name ?? invoice.sp?.kr_display_name ?? invoice.sp_id}`}
                summary={`${invoice.invoice_type} · ${invoice.description_of_goods ?? 'WOVEN FABRIC'}`}
                amount={Number(invoice.total_amount)}
                currency={invoice.currency}
                canSubmit={status === 'DRAFT'}
            />

            <div className="grid grid-cols-4 gap-3">
                <KpiCard
                    label={t('kpi_total', 'Total amount')}
                    value={formatCurrency(Number(invoice.total_amount), invoice.currency)}
                />
                <KpiCard
                    label={t('kpi_lines', 'Lines')}
                    value={lines.length}
                />
                <KpiCard
                    label={t('kpi_terms', 'Payment terms')}
                    value={invoice.payment_terms ?? '-'}
                />
                <KpiCard
                    label={t('kpi_due', 'Due date')}
                    value={
                        invoice.payment_due_date ? formatDate(invoice.payment_due_date) : '-'
                    }
                    tone={
                        invoice.payment_due_date &&
                        invoice.payment_due_date < new Date().toISOString().slice(0, 10) &&
                        status !== 'PAID' &&
                        status !== 'CANCELLED'
                            ? 'danger'
                            : 'default'
                    }
                />
            </div>

            <SixteenBoxGrid
                invoice={invoice}
                shipment={shipment}
                locked={isFinal || status === 'SENT'}
                onSaved={() =>
                    qc.invalidateQueries({ queryKey: ['invoice-detail', params.invoice_id] })
                }
            />

            {shipment && (
                <div className="card-elevated p-5 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{t('linked_shipment', 'Linked shipment')}</h3>
                        <Link
                            href={`/shipment/${shipment.shipment_id}`}
                            className="text-info hover:underline font-mono text-xs"
                        >
                            {shipment.shipment_id}
                        </Link>
                    </div>
                    <div className="grid grid-cols-4 gap-3 text-xs">
                        <Field
                            label="ETD"
                            value={shipment.etd ? formatDate(shipment.etd) : '-'}
                            mono
                        />
                        <Field
                            label="ETA"
                            value={shipment.eta ? formatDate(shipment.eta) : '-'}
                            mono
                        />
                        <Field
                            label={t('actual_ship', 'Actual ship')}
                            value={
                                shipment.actual_ship_date
                                    ? formatDate(shipment.actual_ship_date)
                                    : '-'
                            }
                            mono
                        />
                        <Field label="Mode" value={shipment.ship_mode} />
                        <Field label="B/L" value={shipment.bl_number ?? '-'} mono />
                        <Field
                            label="Total qty"
                            value={
                                shipment.total_qty_m
                                    ? `${Number(shipment.total_qty_m).toLocaleString()}m`
                                    : '-'
                            }
                        />
                        <Field label="Rolls" value={shipment.total_rolls ?? '-'} />
                        <Field
                            label="GW"
                            value={
                                shipment.gross_weight_kg
                                    ? `${Number(shipment.gross_weight_kg).toFixed(0)} kg`
                                    : '-'
                            }
                        />
                    </div>
                </div>
            )}

            <GroupedLinesTable
                lines={lines}
                showCompensation={!!invoice.show_compensation_col}
                currency={invoice.currency}
                totalAmount={Number(invoice.total_amount)}
            />
        </div>
    )
}

function Field({
    label,
    value,
    mono,
}: {
    label: string
    value: React.ReactNode
    mono?: boolean
}) {
    return (
        <div>
            <label className="text-xs text-muted-foreground">{label}</label>
            <p className={`text-sm mt-0.5 ${mono ? 'font-mono' : ''}`}>{value}</p>
        </div>
    )
}

interface InvoiceFull {
    invoice_id: string
    invoice_number: string
    invoice_type: string
    shipment_id: string | null
    sp_id: string
    invoice_date: string
    currency: string
    total_amount: number
    description_of_goods: string | null
    remark: string | null
    payment_terms: string | null
    payment_due_date: string | null
    status: string | null
    email_sent_at: string | null
    bill_to_label: string | null
    account_bp_id: string | null
    notify_party_text: string | null
    port_of_loading: string | null
    final_destination: string | null
    carrier: string | null
    sailing_date: string | null
    lc_no_date: string | null
    lc_issuing_bank: string | null
    remarks_text: string | null
    shipping_marks: Record<string, unknown> | null
    show_compensation_col: boolean | null
    show_sample_label: boolean | null
    show_fob_label: boolean | null
    hs_code: string | null
    freight_account_no: string | null
    sp: {
        kr_display_name: string | null
        legal_name: string | null
        country: string | null
        address: string | null
        contact_name: string | null
        contact_email: string | null
        payment_terms: string | null
    } | null
    entity: {
        entity_id: string
        legal_name: string
        address: string | null
        tax_id: string | null
        bank_account: string | null
    } | null
}

interface InvoiceLineRow {
    line_id: number
    item_id: string
    color_id: string | null
    po_number: string | null
    qty_m: number
    unit_price: number
    total_amount: number
    group_no: number | null
    group_label: string | null
    item_description_override: string | null
    color_pantone: string | null
    compensation_qty_m: number | null
    line_no: number | null
    items: { item_id: string; common_name: string | null; hs_code: string | null } | null
    color_variants: { color_id: string; color_name_en: string | null } | null
}

interface ShipmentInfo {
    shipment_id: string
    etd: string | null
    eta: string | null
    actual_ship_date: string | null
    ship_mode: string
    bl_number: string | null
    total_qty_m: number | null
    total_rolls: number | null
    gross_weight_kg: number | null
    volume_cbm: number | null
}

const SECTION = 'rounded border bg-card'

function SixteenBoxGrid({
    invoice,
    shipment,
    locked,
    onSaved,
}: {
    invoice: InvoiceFull
    shipment: ShipmentInfo | null
    locked: boolean
    onSaved: () => void
}) {
    const [billToLabel, setBillToLabel] = useState(invoice.bill_to_label ?? 'For account&Risk messrs')
    const [notifyParty, setNotifyParty] = useState(invoice.notify_party_text ?? '')
    const [lcNoDate, setLcNoDate] = useState(invoice.lc_no_date ?? '')
    const [lcBank, setLcBank] = useState(invoice.lc_issuing_bank ?? '')
    const [remarks, setRemarks] = useState(invoice.remarks_text ?? '')
    const [freightAcc, setFreightAcc] = useState(invoice.freight_account_no ?? '')
    const [hsCode, setHsCode] = useState(invoice.hs_code ?? '')
    const [showSample, setShowSample] = useState(!!invoice.show_sample_label)
    const [showFob, setShowFob] = useState(!!invoice.show_fob_label)
    const [showComp, setShowComp] = useState(!!invoice.show_compensation_col)
    const [paymentTerms, setPaymentTerms] = useState(invoice.payment_terms ?? '')
    const [dueDate, setDueDate] = useState(invoice.payment_due_date ?? '')
    const [description, setDescription] = useState(invoice.description_of_goods ?? 'WOVEN FABRIC')
    const [currency, setCurrency] = useState(invoice.currency ?? 'USD')
    const [remark, setRemark] = useState(invoice.remark ?? '')
    const [portLoading, setPortLoading] = useState(invoice.port_of_loading ?? '')
    const [finalDest, setFinalDest] = useState(invoice.final_destination ?? '')
    const [carrier, setCarrier] = useState(invoice.carrier ?? '')
    const [sailingDate, setSailingDate] = useState(invoice.sailing_date ?? '')

    // Box 12 marks (5 fields)
    const marks = (invoice.shipping_marks ?? {}) as {
        brand?: string
        po?: string
        item?: string
        qty?: string
        carton_no?: string
        original_country?: string
    }
    const [showMarks, setShowMarks] = useState(Object.keys(marks).length > 0)
    const [marksBrand, setMarksBrand] = useState(marks.brand ?? '')
    const [marksPo, setMarksPo] = useState(marks.po ?? '')
    const [marksItem, setMarksItem] = useState(marks.item ?? '')
    const [marksQty, setMarksQty] = useState(marks.qty ?? '')
    const [marksCarton, setMarksCarton] = useState(marks.carton_no ?? '')
    const [marksOrigin, setMarksOrigin] = useState(marks.original_country ?? 'MADE IN KOREA')

    const save = useMutation({
        mutationFn: async () => {
            const shippingMarksPayload = showMarks
                ? {
                      brand: marksBrand || null,
                      po: marksPo || null,
                      item: marksItem || null,
                      qty: marksQty || null,
                      carton_no: marksCarton || null,
                      original_country: marksOrigin || null,
                  }
                : null
            const r = await updateCommercialInvoice({
                invoice_id: invoice.invoice_id,
                bill_to_label: billToLabel,
                notify_party_text: notifyParty || null,
                lc_no_date: lcNoDate || null,
                lc_issuing_bank: lcBank || null,
                remarks_text: remarks || null,
                freight_account_no: freightAcc || null,
                hs_code: hsCode || null,
                show_sample_label: showSample,
                show_fob_label: showFob,
                show_compensation_col: showComp,
                payment_terms: paymentTerms || null,
                payment_due_date: dueDate || null,
                description_of_goods: description || null,
                currency: currency || null,
                remark: remark || null,
                port_of_loading: portLoading || null,
                final_destination: finalDest || null,
                carrier: carrier || null,
                sailing_date: sailingDate || null,
                shipping_marks: shippingMarksPayload,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success('저장됨')
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
                {/* Box 1 + Box 8/9 column */}
                <div className={`${SECTION} p-3 space-y-1`}>
                    <BoxLabel n={1} text="Shipper/Exporter" />
                    <p className="font-semibold">{invoice.entity?.legal_name ?? '-'}</p>
                    <p className="text-xs whitespace-pre-line">{invoice.entity?.address ?? ''}</p>
                </div>
                <div className="space-y-3">
                    <div className={`${SECTION} p-3`}>
                        <BoxLabel n={8} text="No. & date of invoice" />
                        <p className="font-mono text-sm">
                            {invoice.invoice_number} · {invoice.invoice_date}
                        </p>
                    </div>
                    <div className={`${SECTION} p-3 space-y-1`}>
                        <BoxLabel n={9} text="No. & date of L/C" />
                        <input
                            value={lcNoDate}
                            onChange={(e) => setLcNoDate(e.target.value)}
                            placeholder='T/T 또는 L/C 번호'
                            className="erp-select w-full text-sm font-mono"
                            disabled={locked}
                        />
                    </div>
                </div>

                {/* Box 2 + Box 10 */}
                <div className={`${SECTION} p-3 space-y-1`}>
                    <div className="flex items-center gap-3">
                        <BoxLabel n={2} text="" />
                        <select
                            value={billToLabel}
                            onChange={(e) => setBillToLabel(e.target.value)}
                            className="erp-select text-xs h-7"
                            disabled={locked}
                        >
                            <option value="Bill to">Bill to</option>
                            <option value="For account&Risk messrs">For account&Risk messrs</option>
                        </select>
                    </div>
                    <p className="font-semibold">
                        {invoice.sp?.legal_name ?? invoice.sp?.kr_display_name ?? '-'}
                    </p>
                    <p className="text-xs whitespace-pre-line">{invoice.sp?.address ?? ''}</p>
                    {invoice.sp?.contact_name && (
                        <p className="text-xs">
                            Attn: {invoice.sp.contact_name}
                            {invoice.sp.contact_email ? ` · ${invoice.sp.contact_email}` : ''}
                        </p>
                    )}
                </div>
                <div className={`${SECTION} p-3 space-y-1`}>
                    <BoxLabel n={10} text="L/C issuing bank" />
                    <textarea
                        value={lcBank}
                        onChange={(e) => setLcBank(e.target.value)}
                        placeholder={
                            invoice.entity?.bank_account
                                ? `자동 (entity bank): ${invoice.entity.bank_account}`
                                : 'Bank info 입력...'
                        }
                        className="erp-select w-full text-xs min-h-[80px]"
                        disabled={locked}
                    />
                </div>

                {/* Box 3 + Box 11 */}
                <div className={`${SECTION} p-3 space-y-1`}>
                    <BoxLabel n={3} text="Notify Party" />
                    <textarea
                        value={notifyParty}
                        onChange={(e) => setNotifyParty(e.target.value)}
                        placeholder="SAME AS ABOVE 또는 별도 주소"
                        className="erp-select w-full text-xs min-h-[80px]"
                        disabled={locked}
                    />
                </div>
                <div className={`${SECTION} p-3 space-y-1`}>
                    <BoxLabel n={11} text="Remarks" />
                    <textarea
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="2026 APR PLAN 등"
                        className="erp-select w-full text-xs min-h-[60px]"
                        disabled={locked}
                    />
                    <label className="text-xs inline-flex items-center gap-1">
                        DHL ACC:
                        <input
                            value={freightAcc}
                            onChange={(e) => setFreightAcc(e.target.value)}
                            placeholder="953481107"
                            className="erp-select text-xs h-6 w-32 font-mono"
                            disabled={locked}
                        />
                    </label>
                </div>
            </div>

            {/* Box 4-7 column */}
            <div className="grid grid-cols-4 gap-3">
                <div className={`${SECTION} p-3`}>
                    <BoxLabel n={4} text="Port of loading" />
                    <input
                        value={portLoading}
                        onChange={(e) => setPortLoading(e.target.value)}
                        className="erp-select w-full text-sm"
                        disabled={locked}
                    />
                </div>
                <div className={`${SECTION} p-3`}>
                    <BoxLabel n={5} text="Final destination" />
                    <input
                        value={finalDest}
                        onChange={(e) => setFinalDest(e.target.value)}
                        className="erp-select w-full text-sm"
                        disabled={locked}
                    />
                </div>
                <div className={`${SECTION} p-3`}>
                    <BoxLabel n={6} text="Carrier" />
                    <input
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        className="erp-select w-full text-sm"
                        disabled={locked}
                    />
                </div>
                <div className={`${SECTION} p-3`}>
                    <BoxLabel n={7} text="Sailing on or about" />
                    <input
                        type="date"
                        value={sailingDate}
                        onChange={(e) => setSailingDate(e.target.value)}
                        className="erp-select w-full text-sm"
                        disabled={locked}
                    />
                </div>
            </div>

            {/* Box 12 마커 */}
            <div className={`${SECTION} p-3 space-y-2`}>
                <div className="flex items-center justify-between">
                    <BoxLabel n={12} text="Marks and numbers of PKGS" />
                    <label className="text-xs inline-flex items-center gap-1">
                        <input
                            type="checkbox"
                            checked={showMarks}
                            onChange={(e) => setShowMarks(e.target.checked)}
                            disabled={locked}
                        />
                        마커 표시 (3자무역)
                    </label>
                </div>
                {showMarks && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                        <input
                            value={marksBrand}
                            onChange={(e) => setMarksBrand(e.target.value)}
                            placeholder="Brand (GOLDEN STAR)"
                            className="erp-select"
                            disabled={locked}
                        />
                        <input
                            value={marksPo}
                            onChange={(e) => setMarksPo(e.target.value)}
                            placeholder="PO#"
                            className="erp-select font-mono"
                            disabled={locked}
                        />
                        <input
                            value={marksItem}
                            onChange={(e) => setMarksItem(e.target.value)}
                            placeholder="ITEM#"
                            className="erp-select font-mono"
                            disabled={locked}
                        />
                        <input
                            value={marksQty}
                            onChange={(e) => setMarksQty(e.target.value)}
                            placeholder="Q'TY"
                            className="erp-select font-mono"
                            disabled={locked}
                        />
                        <input
                            value={marksCarton}
                            onChange={(e) => setMarksCarton(e.target.value)}
                            placeholder="CARTON NO."
                            className="erp-select font-mono"
                            disabled={locked}
                        />
                        <input
                            value={marksOrigin}
                            onChange={(e) => setMarksOrigin(e.target.value)}
                            placeholder="MADE IN KOREA"
                            className="erp-select"
                            disabled={locked}
                        />
                    </div>
                )}
            </div>

            {/* Box 13 토글 + 메타 */}
            <div className={`${SECTION} p-3 space-y-3`}>
                <BoxLabel n={13} text="Description options" />
                <div className="flex flex-wrap gap-3 text-sm">
                    <label className="inline-flex items-center gap-1">
                        <input
                            type="checkbox"
                            checked={showSample}
                            onChange={(e) => setShowSample(e.target.checked)}
                            disabled={locked}
                        />
                        *SAMPLE
                    </label>
                    <label className="inline-flex items-center gap-1">
                        <input
                            type="checkbox"
                            checked={showFob}
                            onChange={(e) => setShowFob(e.target.checked)}
                            disabled={locked}
                        />
                        *FOB KOREA
                    </label>
                    <label className="inline-flex items-center gap-1">
                        <input
                            type="checkbox"
                            checked={showComp}
                            onChange={(e) => setShowComp(e.target.checked)}
                            disabled={locked}
                        />
                        Box 14 Compensation 컬럼
                    </label>
                </div>
                <div className="grid grid-cols-3 gap-3 text-sm">
                    <div>
                        <label className="text-xs">HS CODE</label>
                        <input
                            value={hsCode}
                            onChange={(e) => setHsCode(e.target.value)}
                            placeholder="5903 10 0000"
                            className="erp-select w-full font-mono"
                            disabled={locked}
                        />
                    </div>
                    <div>
                        <label className="text-xs">Description of goods</label>
                        <input
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="erp-select w-full"
                            disabled={locked}
                        />
                    </div>
                    <div>
                        <label className="text-xs">통화 / Remark</label>
                        <div className="flex gap-1">
                            <select
                                value={currency}
                                onChange={(e) => setCurrency(e.target.value)}
                                className="erp-select w-24"
                                disabled={locked}
                            >
                                <option>USD</option>
                                <option>KRW</option>
                                <option>VND</option>
                            </select>
                            <input
                                value={remark}
                                onChange={(e) => setRemark(e.target.value)}
                                placeholder="2026 APR PLAN"
                                className="erp-select flex-1"
                                disabled={locked}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs">결제 조건</label>
                        <input
                            value={paymentTerms}
                            onChange={(e) => setPaymentTerms(e.target.value)}
                            placeholder="T/T 60 days"
                            className="erp-select w-full font-mono"
                            disabled={locked}
                        />
                    </div>
                    <div>
                        <label className="text-xs">결제 기한</label>
                        <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="erp-select w-full"
                            disabled={locked}
                        />
                    </div>
                </div>
            </div>

            {shipment && (
                <div className={`${SECTION} p-3 grid grid-cols-4 gap-3 text-xs`}>
                    <Field label="ETD" value={shipment.etd ? formatDate(shipment.etd) : '-'} mono />
                    <Field label="ETA" value={shipment.eta ? formatDate(shipment.eta) : '-'} mono />
                    <Field
                        label="실출하"
                        value={
                            shipment.actual_ship_date ? formatDate(shipment.actual_ship_date) : '-'
                        }
                        mono
                    />
                    <Field label="Mode" value={shipment.ship_mode} />
                    <Field label="B/L" value={shipment.bl_number ?? '-'} mono />
                    <Field
                        label="Qty"
                        value={
                            shipment.total_qty_m
                                ? `${Number(shipment.total_qty_m).toLocaleString()}m`
                                : '-'
                        }
                    />
                    <Field label="Rolls" value={shipment.total_rolls ?? '-'} />
                    <Field
                        label="GW"
                        value={
                            shipment.gross_weight_kg
                                ? `${Number(shipment.gross_weight_kg).toFixed(0)} kg`
                                : '-'
                        }
                    />
                </div>
            )}

            <div className="flex justify-end">
                <Button onClick={() => save.mutate()} disabled={save.isPending || locked}>
                    {save.isPending ? '저장 중...' : '16박스 저장'}
                </Button>
            </div>
        </div>
    )
}

function BoxLabel({ n, text }: { n: number; text: string }) {
    return (
        <p className="text-[11px] font-bold text-muted-foreground">
            {n}. {text}
        </p>
    )
}

function GroupedLinesTable({
    lines,
    showCompensation,
    currency,
    totalAmount,
}: {
    lines: InvoiceLineRow[]
    showCompensation: boolean
    currency: string
    totalAmount: number
}) {
    const groups: Record<number, InvoiceLineRow[]> = {}
    for (const l of lines) {
        const g = l.group_no ?? 1
        ;(groups[g] ||= []).push(l)
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                    14. Quantity / {showCompensation && 'COMPENSATION QTTY / '}Unit-price / Amount
                </h3>
                <span className="text-xs text-muted-foreground">
                    {lines.length} lines · {Object.keys(groups).length} groups
                </span>
            </div>
            {Object.entries(groups).map(([gNo, gLines]) => {
                const first = gLines[0]!
                const groupTotal = gLines.reduce((s, l) => s + Number(l.total_amount ?? 0), 0)
                const groupQty = gLines.reduce((s, l) => s + Number(l.qty_m ?? 0), 0)
                return (
                    <div key={gNo} className="rounded border bg-card overflow-hidden">
                        <div className="px-3 py-2 bg-muted/40 text-sm flex items-center justify-between">
                            <span className="font-semibold font-mono">
                                {first.group_label ?? first.po_number ?? '-'}
                            </span>
                            <span className="text-xs">
                                {first.item_description_override ?? first.items?.common_name ?? first.item_id}
                            </span>
                        </div>
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs text-muted-foreground border-b">
                                    <th className="px-3 py-1.5">Color</th>
                                    <th className="py-1.5 text-right">Qty (m)</th>
                                    {showCompensation && (
                                        <th className="py-1.5 text-right">Comp (m)</th>
                                    )}
                                    <th className="py-1.5 text-right">Unit</th>
                                    <th className="px-3 py-1.5 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {gLines.map((l) => (
                                    <tr key={l.line_id} className="border-b">
                                        <td className="px-3 py-1.5">
                                            {l.color_variants?.color_name_en ?? '-'}
                                            {l.color_pantone && (
                                                <span className="text-xs text-muted-foreground ml-1">
                                                    ({l.color_pantone})
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-1.5 text-right font-mono">
                                            {Number(l.qty_m).toFixed(1)}
                                        </td>
                                        {showCompensation && (
                                            <td className="py-1.5 text-right font-mono">
                                                {l.compensation_qty_m && Number(l.compensation_qty_m) > 0
                                                    ? Number(l.compensation_qty_m).toFixed(1)
                                                    : ''}
                                            </td>
                                        )}
                                        <td className="py-1.5 text-right font-mono">
                                            {Number(l.unit_price).toFixed(2)}
                                        </td>
                                        <td className="px-3 py-1.5 text-right font-mono">
                                            {Number(l.total_amount).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                                <tr className="font-semibold">
                                    <td className="px-3 py-1.5 text-right">소계</td>
                                    <td className="py-1.5 text-right font-mono">
                                        {groupQty.toFixed(1)}
                                    </td>
                                    {showCompensation && <td></td>}
                                    <td></td>
                                    <td className="px-3 py-1.5 text-right font-mono">
                                        {groupTotal.toFixed(2)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )
            })}
            <div className="flex justify-end text-base font-bold">
                <span className="font-mono">
                    TOTAL {formatCurrency(totalAmount, currency)}
                </span>
            </div>
        </div>
    )
}

function InvoicePdfButton({ invoiceId }: { invoiceId: string }) {
    const render = useMutation({
        mutationFn: async () => {
            const r1 = await renderInvoicePdfAction({ invoice_id: invoiceId })
            if (!r1.success) throw new Error(r1.error.message)
            const r2 = await getInvoicePdfUrl({ invoice_id: invoiceId })
            if (!r2.success) throw new Error(r2.error.message)
            return r2.data.url
        },
        onSuccess: (url) => {
            window.open(url, '_blank', 'noopener')
        },
        onError: (e: Error) => toast.error(e.message),
    })
    return (
        <Button variant="secondary" onClick={() => render.mutate()} disabled={render.isPending}>
            {render.isPending ? <Loader2 className="animate-spin" /> : <FileDown />}
            PDF
        </Button>
    )
}
