'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Link from 'next/link'
import { useT } from '@/i18n/use-t'
import { PageHeader, Button, KpiCard, DateInput} from '@solto/ui'
import { Plus, ArrowLeft, FileDown, Loader2 } from 'lucide-react'
import { formatDate, formatNumber } from '@solto/shared'
import {
    getProductionOrderDetail,
    updateProductionOrderStatus,
    addProductionLot,
    updateProductionLot,
    renderStpoPdfAction,
    getStpoPdfUrl,
} from '@/actions/production'
import { ApprovalCard } from '@/components/approvals/approval-card'

type Lot = {
    lot_id: number
    production_order_id: string
    lot_number: string
    qty_m: number
    status: string
    process_status: string | null
    post_processing_date: string | null
    completed_date: string | null
}

const STATUS_COLORS: Record<string, string> = {
    DRAFT: 'badge-gray',
    ISSUED: 'badge-blue',
    IN_PRODUCTION: 'badge-yellow',
    COMPLETED: 'badge-green',
    CANCELLED: 'badge-red',
}

const LOT_STATUS_COLORS: Record<string, string> = {
    PLANNED: 'badge-gray',
    IN_PROGRESS: 'badge-yellow',
    COMPLETED: 'badge-green',
    CANCELLED: 'badge-red',
}

export default function StpoDetailPage() {
    const params = useParams<{ po_id: string }>()
    const router = useRouter()
    const t = useT('stpo_detail')
    const qc = useQueryClient()
    const [showAddLot, setShowAddLot] = useState(false)

    const { data, isLoading } = useQuery({
        queryKey: ['stpo-detail', params.po_id],
        queryFn: async () => {
            const r = await getProductionOrderDetail({ po_id: params.po_id })
            if (!r.success) throw new Error(r.error.message)
            return r.data
        },
    })

    const statusMutation = useMutation({
        mutationFn: async (status: 'IN_PRODUCTION' | 'COMPLETED' | 'CANCELLED') => {
            const r = await updateProductionOrderStatus({ po_id: params.po_id, status })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('updated', 'Status updated'))
            qc.invalidateQueries({ queryKey: ['stpo-detail', params.po_id] })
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

    const { order, lines, remarks, lots, originalOrder } = data as unknown as {
        order: {
            po_id: string
            order_id: string | null
            factory_id: string
            attn_override: string | null
            season: string | null
            delivery_to: string | null
            payment_terms_code: string | null
            packing_note: string | null
            color_std_note: string | null
            non_phthalate: boolean | null
            status: string
            issued_date: string | null
            created_at: string | null
            business_partners: {
                kr_display_name: string | null
                legal_name: string | null
                country: string | null
                contact_name?: string | null
            } | null
        }
        lines: Array<{
            line_id: number
            group_no: number
            description_category: string | null
            item_id: string
            color_id: string
            qty_m: number
            stock_qty_m: number
            unit_price: number | null
            unit_price_term_code: string | null
            currency: string
            line_amount: number | null
            line_no: number
            items: { item_id: string; common_name: string | null; thickness_mm: number | null } | null
            color_variants: { color_id: string; color_name_en: string | null } | null
        }>
        remarks: Array<{
            remark_id: number
            seq: number
            text: string
            is_warning: boolean | null
        }>
        lots: Lot[]
        originalOrder: {
            order_id: string
            po_number: string
            sp_id: string
            brand: string | null
            season: string | null
            order_qty_m: number
        } | null
    }

    const total = lines.reduce((s, l) => s + Number(l.qty_m), 0)
    const stock = lines.reduce((s, l) => s + Number(l.stock_qty_m), 0)
    const newProd = total - stock
    const totalAmount = lines.reduce((s, l) => s + Number(l.line_amount ?? 0), 0)
    const lotTotal = lots.reduce((s, l) => s + Number(l.qty_m), 0)
    const currency = lines[0]?.currency ?? 'USD'

    type LineItem = (typeof lines)[number]
    const groupedLines: Record<number, LineItem[]> = {}
    for (const ln of lines) {
        ;(groupedLines[ln.group_no] ||= []).push(ln)
    }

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
                        {order.po_id}{' '}
                        <span
                            className={`badge-status ml-2 ${STATUS_COLORS[order.status] ?? 'badge-gray'}`}
                        >
                            {order.status}
                        </span>
                    </span>
                }
                subtitle={
                    <span>
                        {order.business_partners?.kr_display_name ??
                            order.business_partners?.legal_name ??
                            order.factory_id}
                        {order.season ? ` · ${order.season}` : ''}
                        {' · '}
                        {t('subtitle_lines_groups', '라인 {n}개 / 그룹 {g}개', { n: lines.length, g: Object.keys(groupedLines).length })}
                    </span>
                }
                actions={
                    <div className="flex gap-2">
                        <PdfButton poId={order.po_id} />
                        {order.status === 'DRAFT' && (
                            <Button
                                variant="secondary"
                                onClick={() => statusMutation.mutate('CANCELLED')}
                            >
                                {t('cancel', 'Cancel')}
                            </Button>
                        )}
                        {order.status === 'ISSUED' && (
                            <Button onClick={() => statusMutation.mutate('IN_PRODUCTION')}>
                                {t('start_production', 'Start production')}
                            </Button>
                        )}
                        {order.status === 'IN_PRODUCTION' && (
                            <Button onClick={() => statusMutation.mutate('COMPLETED')}>
                                {t('mark_completed', 'Mark completed')}
                            </Button>
                        )}
                    </div>
                }
            />

            <ApprovalCard
                targetType="STPO"
                targetId={order.po_id}
                title={`${order.po_id} · ${order.business_partners?.kr_display_name ?? order.factory_id}`}
                summary={t('approval_summary', '{t}m (신규 {n}m) · {c} {a}', { t: formatNumber(total), n: formatNumber(newProd), c: currency, a: formatNumber(totalAmount) })}
                amount={totalAmount}
                currency={currency}
                canSubmit={order.status === 'DRAFT'}
            />

            {/* 수량 KPI */}
            <div className="grid grid-cols-4 gap-3">
                <KpiCard label={t('kpi_total', 'Total ordered')} value={`${formatNumber(total)}m`} />
                <KpiCard
                    label={t('kpi_stock', 'Stock used')}
                    value={`${formatNumber(stock)}m`}
                    tone="info"
                />
                <KpiCard
                    label={t('kpi_new', 'New production')}
                    value={`${formatNumber(newProd)}m`}
                    tone={newProd > 0 ? 'warning' : 'success'}
                />
                <KpiCard
                    label={t('kpi_lots', 'Lot total')}
                    value={`${formatNumber(lotTotal)}m`}
                    tone={lotTotal === newProd ? 'success' : 'default'}
                    hint={
                        lotTotal !== newProd
                            ? t('lots_mismatch', 'Lot sum ≠ new prod')
                            : undefined
                    }
                />
            </div>

            <div className="grid grid-cols-2 gap-6">
                {/* Header info */}
                <div className="card-elevated p-5 space-y-3">
                    <h3 className="text-sm font-semibold">{t('h_order_info', '발주 정보')}</h3>
                    <Field label="PO #" value={order.po_id} mono />
                    <Field
                        label={t('lbl_factory', '공장')}
                        value={`${order.business_partners?.kr_display_name ?? '-'} (${order.factory_id})`}
                    />
                    <Field
                        label="ATTN"
                        value={
                            order.attn_override ??
                            order.business_partners?.contact_name ??
                            '-'
                        }
                    />
                    <Field label={t('lbl_season', '시즌 (EMBOSS)')} value={order.season ?? '-'} />
                    <Field
                        label="DELIVERY / PACKING / PAYMENT"
                        value={`${order.delivery_to ?? '-'} · ${order.packing_note || 'STANDARD EXPORT PACKING'} · ${order.payment_terms_code ?? '-'}`}
                    />
                    {originalOrder && (
                        <Field
                            label={t('lbl_orig_po', '원 PO')}
                            value={
                                <Link
                                    href={`/weekly?po=${originalOrder.po_number}`}
                                    className="text-info hover:underline font-mono text-xs"
                                >
                                    {originalOrder.po_number} ({originalOrder.brand} {originalOrder.season})
                                </Link>
                            }
                        />
                    )}
                    <Field
                        label={t('lbl_issued_date', '발행일')}
                        value={order.issued_date ? formatDate(order.issued_date) : '-'}
                    />
                </div>

                {/* REMARKS / COLOR STD */}
                <div className="card-elevated p-5 space-y-3">
                    <h3 className="text-sm font-semibold">REMARKS</h3>
                    {remarks.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{t('remarks_none', 'REMARKS 없음')}</p>
                    ) : (
                        <ol className="text-sm space-y-1">
                            {remarks.map((r) => (
                                <li
                                    key={r.remark_id}
                                    className={r.is_warning ? 'text-danger font-semibold' : ''}
                                >
                                    {r.seq}) {r.text}
                                </li>
                            ))}
                        </ol>
                    )}
                    <hr />
                    <div>
                        <label className="text-xs text-muted-foreground">COLOR STD</label>
                        <p className="text-sm mt-0.5">{order.color_std_note ?? '-'}</p>
                        {order.non_phthalate && (
                            <p className="text-sm font-semibold mt-1">{t('non_phthalate', 'NON PHTHALATE 작업 요망')}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* 라인 그룹 */}
            <div className="space-y-4">
                <h3 className="text-sm font-semibold">
                    {t('h_lines', '라인')} ({t('count_lines_groups', '{n}개 / {g}그룹', { n: lines.length, g: Object.keys(groupedLines).length })})
                </h3>
                {Object.entries(groupedLines).map(([groupNo, groupLines]) => {
                    const first = groupLines[0]!
                    const groupTotal = groupLines.reduce((s, l) => s + Number(l.qty_m), 0)
                    const groupAmount = groupLines.reduce(
                        (s, l) => s + Number(l.line_amount ?? 0),
                        0,
                    )
                    return (
                        <div key={groupNo} className="card-elevated p-4 space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="font-semibold">
                                    {t('lbl_group', '그룹')} {groupNo} · {first.description_category ?? '-'} ·{' '}
                                    {first.items?.common_name ?? first.item_id}
                                </span>
                                <span className="font-mono text-xs text-muted-foreground">
                                    {first.unit_price != null
                                        ? `${first.currency} ${first.unit_price} ${first.unit_price_term_code ?? ''}`
                                        : t('unit_price_unset', '단가 미설정')}
                                </span>
                            </div>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-xs text-muted-foreground border-b">
                                        <th className="py-1.5">{t('th_color', '컬러')}</th>
                                        <th className="py-1.5 text-right">{t('th_qty_m', '수량 (m)')}</th>
                                        <th className="py-1.5 text-right">Stock</th>
                                        <th className="py-1.5 text-right">{t('th_new', '신규')}</th>
                                        <th className="py-1.5 text-right">{t('th_amount', '금액')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {groupLines.map((l) => {
                                        const newQ = Number(l.qty_m) - Number(l.stock_qty_m)
                                        return (
                                            <tr key={l.line_id} className="border-b">
                                                <td className="py-1.5">
                                                    {l.color_variants?.color_name_en ?? l.color_id}
                                                </td>
                                                <td className="py-1.5 text-right font-mono">
                                                    {formatNumber(Number(l.qty_m))}
                                                </td>
                                                <td className="py-1.5 text-right font-mono text-info">
                                                    {Number(l.stock_qty_m) > 0
                                                        ? formatNumber(Number(l.stock_qty_m))
                                                        : '-'}
                                                </td>
                                                <td className="py-1.5 text-right font-mono">
                                                    {formatNumber(newQ)}
                                                </td>
                                                <td className="py-1.5 text-right font-mono">
                                                    {l.line_amount != null
                                                        ? `${l.currency} ${formatNumber(Number(l.line_amount))}`
                                                        : '-'}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                    <tr className="border-t-2 font-semibold">
                                        <td className="py-1.5 text-right">{t('lbl_subtotal', '소계')}</td>
                                        <td className="py-1.5 text-right font-mono">
                                            {formatNumber(groupTotal)}
                                        </td>
                                        <td colSpan={2}></td>
                                        <td className="py-1.5 text-right font-mono">
                                            {first.currency} {formatNumber(groupAmount)}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    )
                })}
            </div>

            {/* Lots */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                        {t('lots_title', 'Production lots')}{' '}
                        <span className="text-muted-foreground font-normal">
                            ({lots.length})
                        </span>
                    </h3>
                    {order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
                        <Button size="sm" onClick={() => setShowAddLot(true)}>
                            <Plus /> {t('add_lot', 'Add lot')}
                        </Button>
                    )}
                </div>

                {lots.length === 0 ? (
                    <p className="text-sm text-muted-foreground p-6 border border-dashed rounded">
                        {t(
                            'no_lots',
                            'No lots yet. Split the new production into 1ST/2ND LOT or STOCK.',
                        )}
                    </p>
                ) : (
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left border-b text-xs text-muted-foreground">
                                <th className="py-2">{t('lot_no', 'LOT')}</th>
                                <th className="py-2 text-right">{t('lot_qty', 'Qty (m)')}</th>
                                <th className="py-2 text-center">{t('lot_status', 'Status')}</th>
                                <th className="py-2">{t('lot_process', 'Process')}</th>
                                <th className="py-2">{t('lot_completed', 'Completed')}</th>
                                <th className="py-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {lots.map((lot) => (
                                <LotRow
                                    key={lot.lot_id}
                                    lot={lot}
                                    onUpdated={() =>
                                        qc.invalidateQueries({
                                            queryKey: ['stpo-detail', params.po_id],
                                        })
                                    }
                                />
                            ))}
                        </tbody>
                    </table>
                )}

                {showAddLot && (
                    <AddLotForm
                        poId={params.po_id}
                        onClose={() => setShowAddLot(false)}
                        onAdded={() => {
                            setShowAddLot(false)
                            qc.invalidateQueries({ queryKey: ['stpo-detail', params.po_id] })
                        }}
                    />
                )}
            </div>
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

function LotRow({ lot, onUpdated }: { lot: Lot; onUpdated: () => void }) {
    const t = useT('stpo_detail')
    const update = useMutation({
        mutationFn: async (patch: {
            status?: string
            process_status?: string | null
            completed_date?: string | null
        }) => {
            const r = await updateProductionLot({ lot_id: lot.lot_id, ...patch })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('lot_updated', 'Lot updated'))
            onUpdated()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <tr className="border-b">
            <td className="py-2 font-mono text-xs">{lot.lot_number}</td>
            <td className="py-2 text-right font-mono">{formatNumber(Number(lot.qty_m))}</td>
            <td className="py-2 text-center">
                <select
                    value={lot.status}
                    onChange={(e) => update.mutate({ status: e.target.value })}
                    className={`badge-status text-xs border-0 ${LOT_STATUS_COLORS[lot.status] ?? ''}`}
                >
                    {['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </td>
            <td className="py-2">
                <input
                    defaultValue={lot.process_status ?? ''}
                    onBlur={(e) => {
                        const v = e.target.value || null
                        if (v !== lot.process_status) update.mutate({ process_status: v })
                    }}
                    placeholder={t('ph_process_status', '출고완료 / 검사완료 / AIR')}
                    className="erp-select w-32 text-xs"
                />
            </td>
            <td className="py-2">
                <DateInput
                    defaultValue={lot.completed_date ?? ''}
                    onBlur={(raw) => {
                        const v = raw || null
                        if (v !== lot.completed_date) update.mutate({ completed_date: v })
                    }}
                    className="erp-select w-36 text-xs"
                />
            </td>
            <td></td>
        </tr>
    )
}

function AddLotForm({
    poId,
    onClose,
    onAdded,
}: {
    poId: string
    onClose: () => void
    onAdded: () => void
}) {
    const t = useT('stpo_detail')
    const [lotNumber, setLotNumber] = useState('1차')
    const [qtyM, setQtyM] = useState('')

    const submit = useMutation({
        mutationFn: async () => {
            const qty = Number(qtyM)
            if (!qty) throw new Error('Qty required')
            const r = await addProductionLot({
                production_order_id: poId,
                lot_number: lotNumber,
                qty_m: qty,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('lot_added', 'Lot added'))
            onAdded()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <div className="rounded-md border bg-muted/30 p-4 space-y-3">
            <p className="text-sm font-semibold">{t('add_lot_title', 'Add production lot')}</p>
            <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                    <label className="text-xs">{t('lot_no', 'Lot number')}</label>
                    <select
                        value={lotNumber}
                        onChange={(e) => setLotNumber(e.target.value)}
                        className="erp-select w-full text-sm"
                    >
                        <option value="STOCK">{t('lot_opt_stock', 'STOCK / 재고')}</option>
                        <option value="1차">{t('lot_opt_1', '1차 (1ST LOT)')}</option>
                        <option value="2차">{t('lot_opt_2', '2차 (2ND LOT)')}</option>
                        <option value="3차">{t('lot_opt_3', '3차 (3RD LOT)')}</option>
                    </select>
                </div>
                <div>
                    <label className="text-xs">{t('lot_qty', 'Qty (m)')}</label>
                    <input
                        type="number"
                        step="0.1"
                        value={qtyM}
                        onChange={(e) => setQtyM(e.target.value)}
                        className="erp-select w-full text-sm font-mono text-right"
                    />
                </div>
                <div className="flex gap-2 justify-end">
                    <Button variant="secondary" size="sm" type="button" onClick={onClose}>
                        {t('cancel', 'Cancel')}
                    </Button>
                    <Button size="sm" onClick={() => submit.mutate()} disabled={submit.isPending}>
                        {submit.isPending ? t('saving', '...') : t('add', 'Add')}
                    </Button>
                </div>
            </div>
        </div>
    )
}

function PdfButton({ poId }: { poId: string }) {
    const render = useMutation({
        mutationFn: async () => {
            const r1 = await renderStpoPdfAction({ po_id: poId })
            if (!r1.success) throw new Error(r1.error.message)
            const r2 = await getStpoPdfUrl({ po_id: poId })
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
