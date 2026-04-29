'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import {
    PageHeader,
    ErpDataTable,
    type ErpColumnDef,
    Button,
    Modal,
    SlideOutPanel,
    EmptyState,
} from '@solto/ui'
import { Plus, FileText } from 'lucide-react'
import { formatDate } from '@solto/shared'
import { getPdtList, upsertPdt, getPdtLogs, appendPdtLog } from '@/actions/dev-quality'

interface PdtRow {
    pdt_id: number
    cmp: string
    cm_code: string
    cm_description: string | null
    color_full: string | null
    p_code: string | null
    scale: string | null
    has_script: boolean | null
    thickness_mm: number | null
    pu_color_approved: boolean
    type_of_rp: string | null
    film_code: string | null
    backing_type: string | null
    submission_status: string | null
    month_plan: string | null
    updated_at: string
}

interface LogRow {
    log_id: number
    pdt_id: number
    log_date: string
    status: string | null
    qty_m: number | null
    comment: string | null
}

export default function PdtFollowingPage() {
    const t = useT('pdt')
    const qc = useQueryClient()
    const [editOpen, setEditOpen] = useState(false)
    const [editing, setEditing] = useState<PdtRow | null>(null)
    const [logPdtId, setLogPdtId] = useState<number | null>(null)
    const [puFilter, setPuFilter] = useState<string>('')
    const [typeRpFilter, setTypeRpFilter] = useState<string>('')
    const [search, setSearch] = useState('')

    const { data: rows = [], isLoading } = useQuery({
        queryKey: ['pdt', puFilter, typeRpFilter, search],
        queryFn: async () => {
            const r = await getPdtList({
                pu_approved: puFilter === 'true' ? true : puFilter === 'false' ? false : undefined,
                type_of_rp: typeRpFilter || undefined,
                q: search || undefined,
            })
            if (!r.success) throw new Error(r.error.message)
            return r.data as PdtRow[]
        },
    })

    const columns: ErpColumnDef<PdtRow>[] = [
        {
            id: 'cmp',
            accessorKey: 'cmp',
            header: 'CMP',
            cell: ({ getValue }) => (
                <span className="font-mono text-xs font-bold">{String(getValue())}</span>
            ),
            meta: { label: 'CMP' },
        },
        {
            id: 'cm_code',
            accessorKey: 'cm_code',
            header: t('col_cm', 'CM Code'),
            cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span>,
            meta: { label: 'CM Code' },
        },
        {
            id: 'cm_description',
            accessorKey: 'cm_description',
            header: t('col_desc', 'Description'),
            cell: ({ getValue }) => <span className="font-medium">{(getValue() as string) ?? '-'}</span>,
            meta: { label: 'Description' },
        },
        {
            id: 'color_full',
            accessorKey: 'color_full',
            header: t('col_color', 'Color'),
            cell: ({ getValue }) => (
                <span className="text-xs">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Color' },
        },
        {
            id: 'p_code',
            accessorKey: 'p_code',
            header: t('col_p', 'P-code'),
            cell: ({ getValue }) => <span className="font-mono text-xs">{(getValue() as string) ?? '-'}</span>,
            meta: { label: 'P-code' },
        },
        {
            id: 'thickness_mm',
            accessorKey: 'thickness_mm',
            header: t('col_thickness', 'mm'),
            cell: ({ getValue }) => {
                const v = getValue() as number | null
                return v != null ? <span className="font-mono text-right block">{Number(v).toFixed(2)}</span> : <span className="text-muted-foreground">-</span>
            },
            meta: { label: 'mm', align: 'right' },
        },
        {
            id: 'pu_color_approved',
            accessorKey: 'pu_color_approved',
            header: t('col_pu', 'PU OK'),
            cell: ({ getValue }) =>
                getValue() ? (
                    <span className="text-success">✅</span>
                ) : (
                    <span className="text-warning">⚠️</span>
                ),
            meta: { label: 'PU OK', align: 'center' },
        },
        {
            id: 'type_of_rp',
            accessorKey: 'type_of_rp',
            header: t('col_rp', 'Type RP'),
            cell: ({ getValue }) => (
                <span className="text-xs font-mono">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Type RP', align: 'center' },
        },
        {
            id: 'month_plan',
            accessorKey: 'month_plan',
            header: t('col_month', 'Month'),
            cell: ({ getValue }) => (
                <span className="text-xs">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Month' },
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setLogPdtId(row.original.pdt_id)}
                        className="text-xs text-info hover:underline inline-flex items-center gap-1"
                    >
                        <FileText className="h-3 w-3" /> {t('logs', 'Logs')}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setEditing(row.original)
                            setEditOpen(true)
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground"
                    >
                        {t('edit', 'Edit')}
                    </button>
                </div>
            ),
            meta: { label: '', align: 'center' },
        },
    ]

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', 'VN PDT Following')}
                subtitle={t(
                    'subtitle',
                    'Vietnam PDT progress by CM/P code — color, film, backing and submission status.',
                )}
                actions={
                    <Button
                        onClick={() => {
                            setEditing(null)
                            setEditOpen(true)
                        }}
                    >
                        <Plus /> {t('new', 'New CMP')}
                    </Button>
                }
            />

            <div className="grid grid-cols-4 gap-3 text-sm">
                <div>
                    <label>{t('filter_pu', 'PU approved')}</label>
                    <select
                        value={puFilter}
                        onChange={(e) => setPuFilter(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="">— {t('all', 'all')} —</option>
                        <option value="true">✅ {t('approved', 'Approved')}</option>
                        <option value="false">⚠️ {t('not_approved', 'Not yet')}</option>
                    </select>
                </div>
                <div>
                    <label>{t('filter_rp', 'Type RP')}</label>
                    <select
                        value={typeRpFilter}
                        onChange={(e) => setTypeRpFilter(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="">—</option>
                        {['PU1', 'PU2', 'PU3', 'PU4', 'PU5'].map((v) => (
                            <option key={v} value={v}>
                                {v}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="col-span-2">
                    <label>{t('filter_search', 'Search CMP / CM Code')}</label>
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="CM01-P05 / CM01"
                        className="erp-select w-full"
                    />
                </div>
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No PDT entries')}
                    description={t(
                        'empty_desc',
                        'Import legacy CSV or register CMP entries here to replace the Excel workbook.',
                    )}
                />
            ) : (
                <ErpDataTable
                    data={rows}
                    columns={columns}
                    getRowId={(r) => String(r.pdt_id)}
                />
            )}

            <PdtEditModal
                open={editOpen}
                onClose={() => setEditOpen(false)}
                initial={editing}
                onSaved={() => {
                    setEditOpen(false)
                    qc.invalidateQueries({ queryKey: ['pdt'] })
                }}
            />

            <PdtLogPanel pdtId={logPdtId} onClose={() => setLogPdtId(null)} />
        </div>
    )
}

function PdtEditModal({
    open,
    onClose,
    initial,
    onSaved,
}: {
    open: boolean
    onClose: () => void
    initial: PdtRow | null
    onSaved: () => void
}) {
    const t = useT('pdt')
    const [cm, setCm] = useState(initial?.cm_code ?? '')
    const [p, setP] = useState(initial?.p_code ?? '')
    const [desc, setDesc] = useState(initial?.cm_description ?? '')
    const [color, setColor] = useState(initial?.color_full ?? '')
    const [scale, setScale] = useState(initial?.scale ?? '')
    const [thickness, setThickness] = useState<string>(initial?.thickness_mm?.toString() ?? '')
    const [puApproved, setPuApproved] = useState(initial?.pu_color_approved ?? false)
    const [typeRp, setTypeRp] = useState(initial?.type_of_rp ?? '')
    const [filmCode, setFilmCode] = useState(initial?.film_code ?? '')
    const [backing, setBacking] = useState(initial?.backing_type ?? '')
    const [subStatus, setSubStatus] = useState(initial?.submission_status ?? '')
    const [monthPlan, setMonthPlan] = useState(initial?.month_plan ?? '')
    const [hasScript, setHasScript] = useState(initial?.has_script ?? false)

    const cmp = cm && p ? `${cm}-${p}` : initial?.cmp ?? ''

    const submit = useMutation({
        mutationFn: async () => {
            if (!cm) throw new Error('CM code required')
            if (!cmp) throw new Error('CMP composite key required')
            const r = await upsertPdt({
                pdt_id: initial?.pdt_id,
                cmp,
                cm_code: cm,
                cm_description: desc || null,
                color_full: color || null,
                p_code: p || null,
                scale: scale || null,
                has_script: hasScript,
                thickness_mm: thickness ? Number(thickness) : null,
                pu_color_approved: puApproved,
                type_of_rp: typeRp || null,
                film_code: filmCode || null,
                backing_type: backing || null,
                submission_status: subStatus || null,
                month_plan: monthPlan || null,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('saved', 'PDT saved'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={initial ? t('edit_title', 'Edit PDT') : t('new_title', 'New PDT')}
            size="lg"
        >
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-4">
                    <div>
                        <label className="text-sm">CM Code *</label>
                        <input
                            value={cm}
                            onChange={(e) => setCm(e.target.value.toUpperCase())}
                            className="erp-select w-full font-mono"
                            placeholder="CM01"
                            disabled={!!initial}
                        />
                    </div>
                    <div>
                        <label className="text-sm">P Code</label>
                        <input
                            value={p}
                            onChange={(e) => setP(e.target.value.toUpperCase())}
                            className="erp-select w-full font-mono"
                            placeholder="P05"
                            disabled={!!initial}
                        />
                    </div>
                    <div>
                        <label className="text-sm">CMP</label>
                        <input
                            value={cmp}
                            readOnly
                            className="erp-select w-full font-mono bg-muted"
                        />
                    </div>
                    <div className="col-span-3">
                        <label className="text-sm">{t('field_desc', 'Description')}</label>
                        <input
                            value={desc}
                            onChange={(e) => setDesc(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="text-sm">{t('field_color', 'Color (full)')}</label>
                        <input
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_scale', 'Scale')}</label>
                        <input
                            value={scale}
                            onChange={(e) => setScale(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_thickness', 'Thickness mm')}</label>
                        <input
                            type="number"
                            step="0.01"
                            value={thickness}
                            onChange={(e) => setThickness(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">Type RP</label>
                        <select
                            value={typeRp}
                            onChange={(e) => setTypeRp(e.target.value)}
                            className="erp-select w-full"
                        >
                            <option value="">—</option>
                            {['PU1', 'PU2', 'PU3', 'PU4', 'PU5'].map((v) => (
                                <option key={v} value={v}>
                                    {v}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm">{t('field_film', 'Film code')}</label>
                        <input
                            value={filmCode}
                            onChange={(e) => setFilmCode(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_backing', 'Backing type')}</label>
                        <input
                            value={backing}
                            onChange={(e) => setBacking(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_sub_status', 'Submission status')}</label>
                        <input
                            value={subStatus}
                            onChange={(e) => setSubStatus(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_month', 'Month plan')}</label>
                        <input
                            value={monthPlan}
                            onChange={(e) => setMonthPlan(e.target.value)}
                            className="erp-select w-full"
                            placeholder="04월 / May"
                        />
                    </div>
                    <div className="col-span-3 flex items-center gap-6">
                        <label className="text-sm flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={puApproved}
                                onChange={(e) => setPuApproved(e.target.checked)}
                            />
                            {t('field_pu_approved', 'PU color approved')}
                        </label>
                        <label className="text-sm flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={hasScript}
                                onChange={(e) => setHasScript(e.target.checked)}
                            />
                            {t('field_script', 'Has script')}
                        </label>
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('cancel', 'Cancel')}
                    </Button>
                    <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
                        {submit.isPending ? t('saving', 'Saving...') : t('save', 'Save')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}

function PdtLogPanel({ pdtId, onClose }: { pdtId: number | null; onClose: () => void }) {
    const t = useT('pdt')
    const qc = useQueryClient()
    const today = new Date().toISOString().slice(0, 10)
    const [logDate, setLogDate] = useState(today)
    const [logStatus, setLogStatus] = useState('')
    const [logQty, setLogQty] = useState<string>('')
    const [logComment, setLogComment] = useState('')

    const { data: logs = [] } = useQuery({
        queryKey: ['pdt-logs', pdtId],
        enabled: pdtId !== null,
        queryFn: async () => {
            if (pdtId === null) return []
            const r = await getPdtLogs({ pdt_id: pdtId })
            if (!r.success) throw new Error(r.error.message)
            return r.data as LogRow[]
        },
    })

    const submit = useMutation({
        mutationFn: async () => {
            if (pdtId === null) throw new Error('No pdt')
            const r = await appendPdtLog({
                pdt_id: pdtId,
                log_date: logDate,
                status: logStatus || null,
                qty_m: logQty ? Number(logQty) : null,
                comment: logComment || null,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('log_added', 'Log added'))
            setLogStatus('')
            setLogQty('')
            setLogComment('')
            qc.invalidateQueries({ queryKey: ['pdt-logs', pdtId] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <SlideOutPanel
            open={pdtId !== null}
            onClose={onClose}
            title={t('logs_title', 'Daily status logs')}
            size="md"
        >
            <div className="p-4 space-y-4">
                <div className="border rounded-md p-3 bg-muted/30 space-y-2">
                    <p className="text-sm font-semibold">{t('add_log', 'Add log entry')}</p>
                    <div className="grid grid-cols-2 gap-2">
                        <input
                            type="date"
                            value={logDate}
                            onChange={(e) => setLogDate(e.target.value)}
                            className="erp-select w-full text-sm"
                        />
                        <input
                            value={logStatus}
                            onChange={(e) => setLogStatus(e.target.value)}
                            placeholder={t('log_status_ph', 'Status (e.g. SAMPLE_SENT)')}
                            className="erp-select w-full text-sm"
                        />
                        <input
                            type="number"
                            value={logQty}
                            onChange={(e) => setLogQty(e.target.value)}
                            placeholder={t('log_qty_ph', 'Qty (m)')}
                            className="erp-select w-full text-sm font-mono"
                        />
                        <Button size="sm" onClick={() => submit.mutate()} disabled={submit.isPending}>
                            {submit.isPending ? t('saving', '...') : t('add', 'Add')}
                        </Button>
                    </div>
                    <input
                        value={logComment}
                        onChange={(e) => setLogComment(e.target.value)}
                        placeholder={t('log_comment_ph', 'Comment (optional)')}
                        className="erp-select w-full text-sm"
                    />
                </div>

                {logs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('logs_empty', 'No logs yet.')}</p>
                ) : (
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-muted-foreground text-xs border-b">
                                <th className="text-left py-2">{t('col_date', 'Date')}</th>
                                <th className="text-left py-2">{t('col_status', 'Status')}</th>
                                <th className="text-right py-2">{t('col_qty', 'Qty m')}</th>
                                <th className="text-left py-2">{t('col_comment', 'Comment')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((l) => (
                                <tr key={l.log_id} className="border-b">
                                    <td className="py-1.5 font-mono text-xs">
                                        {formatDate(l.log_date)}
                                    </td>
                                    <td className="py-1.5">{l.status ?? '-'}</td>
                                    <td className="py-1.5 font-mono text-right">
                                        {l.qty_m != null ? Number(l.qty_m).toFixed(1) : '-'}
                                    </td>
                                    <td className="py-1.5 text-xs">{l.comment ?? '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </SlideOutPanel>
    )
}
