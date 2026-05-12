'use client'

import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import {
    PageHeader,
    ErpDataTable,
    type ErpColumnDef,
    KpiCard,
    Button,
    ErpTabs,
    Modal,
    EmptyState,
} from '@solto/ui'
import { Plus, Send, AlertTriangle } from 'lucide-react'
import { formatDate } from '@solto/shared'
import { getColorStandards, upsertColorStd, markFactoryDispatched } from '@/actions/dev-quality'
import { StdCardsPanel } from '@/components/std/std-cards-panel'

interface StdRow {
    std_id: number
    item_id: string
    color_id: string | null
    raw_color_name: string | null
    status: string
    approval_date: string | null
    approval_from: string | null
    trial_no: number | null
    mill: string | null
    factory_dispatched: boolean
    factory_dispatch_method: string | null
    factory_dispatch_date: string | null
    variant_type: string | null
    same_face_as: string | null
    mk_ny_comment: string | null
    internal_comment: string | null
    // D04e §5.1 추가 컬럼
    season_code: string | null
    season_suffix: string | null
    registered_date: string | null
    item_name_full: string | null
    color_name_full: string | null
    base_color: string | null
    current_trial_note: string | null
    approval_code: string | null
    submit_date: string | null
    // S1 D04f 5계통 통합
    source_system: string | null
    lab_dip_round: number | null
    internal_approver: string | null
    internal_approval_date: string | null
    bulk_adoption_status: string | null
    cross_approval_cm_codes: unknown
    // F3 (2026-05-12) MKD-006 §8a 운영 4컬럼
    factory_delivery_log: string | null
    extra_cutting_history: unknown
    additional_approval_comment: string | null
    std_storage_code: string | null
    items?: { common_name: string | null } | null
    color_variants?: { color_name_en: string | null; pantone_code: string | null } | null
}

const SOURCE_BADGE: Record<string, { label: string; cls: string }> = {
    MK_KR: { label: 'MK-KR', cls: 'badge-blue' },
    VN_COACH_INTERNAL: { label: 'VN-Coach', cls: 'badge-orange' },
    VN_MK: { label: 'VN-MK', cls: 'badge-purple' },
    STD_CARD: { label: 'STD-Card', cls: 'badge-green' },
    COLOR_APPROVAL_RECORD: { label: 'CAR', cls: 'badge-yellow' },
}

const BULK_ADOPTION_BADGE: Record<string, string> = {
    APPROVED: 'badge-green',
    PENDING: 'badge-yellow',
    RESUBMIT_REQUIRED: 'badge-red',
}

const STATUS_COLORS: Record<string, string> = {
    PENDING: 'badge-yellow',
    SUBMITTED: 'badge-blue',
    APPROVED: 'badge-green',
    REJECTED: 'badge-red',
    EXPIRED: 'badge-gray',
    CARRY_OVER: 'badge-purple',
}

function isExpiringSoon(approvalDate: string | null): boolean {
    if (!approvalDate) return false
    const d = new Date(approvalDate)
    const fourYears = 4 * 365 * 86400_000
    const ninetyDays = 90 * 86400_000
    const now = Date.now()
    const expiry = d.getTime() + fourYears
    return expiry - now < ninetyDays
}

function isExpired(approvalDate: string | null): boolean {
    if (!approvalDate) return false
    const d = new Date(approvalDate)
    const fourYears = 4 * 365 * 86400_000
    return d.getTime() + fourYears < Date.now()
}

export default function StdListPage() {
    const t = useT('std_list')
    const qc = useQueryClient()
    const [view, setView] = useState<'standards' | 'cards'>('standards')
    const [tab, setTab] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'expiring' | 'carry_over'>('all')
    const [sourceFilter, setSourceFilter] = useState<string>('all')
    const [editing, setEditing] = useState<StdRow | null>(null)
    const [editOpen, setEditOpen] = useState(false)
    const [dispatchTarget, setDispatchTarget] = useState<StdRow | null>(null)

    const statusFilter =
        tab === 'pending' ? 'PENDING' : tab === 'approved' ? 'APPROVED' : tab === 'rejected' ? 'REJECTED' : undefined

    const { data: rows = [], isLoading } = useQuery({
        queryKey: ['color-standards', tab, sourceFilter],
        queryFn: async () => {
            const r = await getColorStandards({
                status: statusFilter,
                expiring_only: tab === 'expiring' ? true : undefined,
                carry_over_only: tab === 'carry_over' ? true : undefined,
                source_system: sourceFilter !== 'all' ? sourceFilter : undefined,
            })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as StdRow[]
        },
    })

    const counts = useMemo(() => {
        return {
            total: rows.length,
            approved: rows.filter((r) => r.status === 'APPROVED').length,
            pending: rows.filter((r) => r.status === 'PENDING' || r.status === 'SUBMITTED').length,
            expiring: rows.filter((r) => r.status === 'APPROVED' && isExpiringSoon(r.approval_date)).length,
            tooOld: rows.filter((r) => r.status === 'APPROVED' && isExpired(r.approval_date)).length,
            carryOver: rows.filter((r) => r.status === 'CARRY_OVER').length,
        }
    }, [rows])

    const dispatchMutation = useMutation({
        mutationFn: async (input: { std_id: number; method: string; date: string }) => {
            const r = await markFactoryDispatched(input)
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('dispatched', 'Marked as dispatched'))
            setDispatchTarget(null)
            qc.invalidateQueries({ queryKey: ['color-standards'] })
        },
        onError: (e: Error) => toast.error(e.message),
    })

    const columns: ErpColumnDef<StdRow>[] = [
        {
            id: 'source_system',
            accessorKey: 'source_system',
            header: t('col_source', 'Source'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                if (!v) return <span className="text-muted-foreground text-xs">-</span>
                const b = SOURCE_BADGE[v]
                return (
                    <span className={`badge-status ${b?.cls ?? 'badge-gray'} text-[10px]`}>
                        {b?.label ?? v}
                    </span>
                )
            },
            meta: { label: 'Source', width: '80px', align: 'center' },
        },
        {
            id: 'std_id',
            accessorKey: 'std_id',
            header: 'STD',
            cell: ({ getValue }) => (
                <span className="font-mono text-xs">S-{String(getValue()).padStart(4, '0')}</span>
            ),
            meta: { label: 'STD' },
        },
        {
            id: 'registered_date',
            accessorKey: 'registered_date',
            header: t('col_registered', 'Date'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                return (
                    <span className="text-xs cell-mono text-muted-foreground">
                        {v ? formatDate(v) : '-'}
                    </span>
                )
            },
            meta: { label: 'Date', width: '90px' },
        },
        {
            id: 'season',
            header: t('col_season', 'Season'),
            cell: ({ row }) => (
                <span className="text-xs">
                    <span className="font-medium">{row.original.season_code ?? '-'}</span>
                    {row.original.season_suffix && (
                        <>
                            <br />
                            <span className="text-muted-foreground text-[10px]">
                                {row.original.season_suffix}
                            </span>
                        </>
                    )}
                </span>
            ),
            meta: { label: 'Season', width: '90px' },
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: t('col_status', 'Status'),
            cell: ({ row }) => {
                const expired = isExpired(row.original.approval_date)
                const status = expired && row.original.status === 'APPROVED' ? 'EXPIRED' : row.original.status
                return (
                    <span className={`badge-status ${STATUS_COLORS[status] ?? 'badge-gray'}`}>
                        {status}
                    </span>
                )
            },
            meta: { label: 'Status', align: 'center' },
        },
        {
            id: 'item_id',
            accessorKey: 'item_id',
            header: t('col_item', 'Item'),
            cell: ({ row }) => (
                <a
                    href={`/development/items/${encodeURIComponent(row.original.item_id)}/dossier`}
                    className="text-xs block hover:underline"
                    title="Dossier 통합 조회"
                >
                    <p className="font-medium truncate">
                        {row.original.item_name_full ?? row.original.items?.common_name ?? row.original.item_id}
                    </p>
                    <p className="text-muted-foreground font-mono text-[10px]">{row.original.item_id}</p>
                </a>
            ),
            meta: { label: 'Item', width: '220px' },
        },
        {
            id: 'color',
            header: t('col_color', 'Color'),
            cell: ({ row }) => (
                <div className="text-xs">
                    <p>
                        {row.original.color_name_full ??
                            row.original.color_variants?.color_name_en ??
                            row.original.color_id ??
                            row.original.raw_color_name ??
                            '-'}
                    </p>
                    {row.original.base_color && (
                        <p className="text-muted-foreground text-[10px]">base: {row.original.base_color}</p>
                    )}
                    {row.original.color_variants?.pantone_code && (
                        <p className="font-mono text-[10px] text-muted-foreground">
                            #{row.original.color_variants.pantone_code}
                        </p>
                    )}
                </div>
            ),
            meta: { label: 'Color', width: '180px' },
        },
        {
            id: 'submit_date',
            accessorKey: 'submit_date',
            header: t('col_submit', 'Submit'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                return (
                    <span className="text-xs cell-mono text-muted-foreground">
                        {v ? formatDate(v) : '-'}
                    </span>
                )
            },
            meta: { label: 'Submit', width: '90px' },
        },
        {
            id: 'trial',
            header: t('col_trial', 'Trial #'),
            cell: ({ row }) => {
                const note = row.original.current_trial_note
                const no = row.original.trial_no
                if (note) {
                    return <span className="text-xs truncate block max-w-[260px]" title={note}>{note}</span>
                }
                return no ? (
                    <span className="text-xs">{no}회차</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Trial #', width: '260px' },
        },
        {
            id: 'approval_code',
            accessorKey: 'approval_code',
            header: t('col_approval_code', 'APV Code'),
            cell: ({ getValue }) => (
                <span className="text-xs font-mono">{(getValue() as string | null) ?? '-'}</span>
            ),
            meta: { label: 'Approval Code', width: '90px' },
        },
        {
            id: 'approval_date',
            accessorKey: 'approval_date',
            header: t('col_approval', 'Approved'),
            cell: ({ row }) => {
                const v = row.original.approval_date
                if (!v) return <span className="text-muted-foreground">-</span>
                const expired = isExpired(v)
                const expiring = !expired && isExpiringSoon(v)
                return (
                    <span
                        className={`text-xs font-mono ${expired ? 'text-danger font-bold' : expiring ? 'text-warning' : ''}`}
                    >
                        {formatDate(v)}
                        {expired && ' 🔴'}
                        {expiring && ' ⚠️'}
                    </span>
                )
            },
            meta: { label: 'Approved' },
        },
        {
            id: 'lab_dip',
            header: t('col_ldip', 'L/DIP'),
            cell: ({ row }) => {
                const r = row.original.lab_dip_round
                const a = row.original.internal_approver
                if (!r && !a) return <span className="text-muted-foreground text-xs">-</span>
                return (
                    <div className="text-xs">
                        {r ? (
                            <p>{r === 1 ? '1st' : r === 2 ? '2nd' : r === 3 ? '3rd' : `${r}th`} L/DIP</p>
                        ) : null}
                        {a ? (
                            <p className={`text-[10px] ${a.toLowerCase().includes('jay') ? 'text-blue-700 font-semibold' : 'text-muted-foreground'}`}>
                                by {a}
                            </p>
                        ) : null}
                    </div>
                )
            },
            meta: { label: 'L/DIP', width: '100px' },
        },
        {
            id: 'bulk_adoption',
            accessorKey: 'bulk_adoption_status',
            header: t('col_bulk', 'Bulk'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                if (!v) return <span className="text-muted-foreground text-xs">-</span>
                return (
                    <span className={`badge-status ${BULK_ADOPTION_BADGE[v] ?? 'badge-gray'} text-[10px]`}>
                        {v}
                    </span>
                )
            },
            meta: { label: 'Bulk Adoption', width: '110px', align: 'center' },
        },
        {
            id: 'cross_app',
            header: t('col_cross', 'Cross app'),
            cell: ({ row }) => {
                const v = row.original.cross_approval_cm_codes
                if (!v) return <span className="text-muted-foreground text-xs">-</span>
                const list = Array.isArray(v) ? (v as unknown[]).map(String) : Object.keys(v as Record<string, unknown>)
                if (list.length === 0) return <span className="text-muted-foreground text-xs">-</span>
                return (
                    <span className="text-[10px] font-mono" title={list.join(', ')}>
                        {list.slice(0, 2).join(', ')}
                        {list.length > 2 ? ` +${list.length - 2}` : ''}
                    </span>
                )
            },
            meta: { label: 'Cross app', width: '110px' },
        },
        {
            id: 'mill',
            accessorKey: 'mill',
            header: t('col_mill', 'Mill'),
            cell: ({ getValue }) => (
                <span className="text-xs">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Mill' },
        },
        {
            id: 'variant',
            accessorKey: 'variant_type',
            header: t('col_variant', 'Variant'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                return v ? (
                    <span className="badge-status badge-purple text-[10px]">{v}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Variant', align: 'center' },
        },
        {
            id: 'dispatched',
            accessorKey: 'factory_dispatched',
            header: t('col_dispatched', 'Dispatched'),
            cell: ({ row }) =>
                row.original.factory_dispatched ? (
                    <span className="text-success text-xs">
                        ✅ {row.original.factory_dispatch_method ?? ''}
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => setDispatchTarget(row.original)}
                        className="text-xs text-info hover:underline inline-flex items-center gap-1"
                    >
                        <Send className="h-3 w-3" /> {t('mark_send', 'Mark sent')}
                    </button>
                ),
            meta: { label: 'Dispatched', align: 'center' },
        },
        // ─── F3 (2026-05-12) MKD-006 §8a 운영 4컬럼 ───
        {
            id: 'factory_delivery_log',
            accessorKey: 'factory_delivery_log',
            header: t('col_factory_delivery', '공장전달'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                if (!v) return <span className="text-muted-foreground text-xs">-</span>
                return (
                    <span className="text-xs whitespace-pre-line truncate block max-w-[220px]" title={v}>
                        {v}
                    </span>
                )
            },
            meta: { label: '공장전달', width: '220px' },
        },
        {
            id: 'extra_cutting',
            accessorKey: 'extra_cutting_history',
            header: t('col_extra_cutting', 'Extra cutting'),
            cell: ({ getValue }) => {
                const v = getValue()
                if (!v || !Array.isArray(v) || v.length === 0)
                    return <span className="text-muted-foreground text-xs">-</span>
                const last = v[v.length - 1] as { date?: string; recipient?: string; items?: Array<{ cat?: string; qty?: number }> }
                const items = (last.items ?? []).map((it) => `${it.cat ?? '-'}(${it.qty ?? '?'})`).join('+')
                return (
                    <span className="text-xs" title={JSON.stringify(v, null, 2)}>
                        {last.date} {last.recipient ?? ''}({items})
                        {v.length > 1 && <span className="text-muted-foreground"> +{v.length - 1}</span>}
                    </span>
                )
            },
            meta: { label: 'Extra cutting', width: '160px' },
        },
        {
            id: 'additional_comment',
            accessorKey: 'additional_approval_comment',
            header: t('col_addl_comment', '추가 코멘트'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                if (!v) return <span className="text-muted-foreground text-xs">-</span>
                return <span className="text-xs">{v}</span>
            },
            meta: { label: '추가 코멘트', width: '120px' },
        },
        {
            id: 'std_storage_code',
            accessorKey: 'std_storage_code',
            header: t('col_storage', 'STD 위치'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                if (!v) return <span className="text-muted-foreground text-xs">-</span>
                return <span className="font-mono text-xs">{v}</span>
            },
            meta: { label: 'STD 위치', width: '110px' },
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <button
                    type="button"
                    onClick={() => {
                        setEditing(row.original)
                        setEditOpen(true)
                    }}
                    className="text-xs text-info hover:underline"
                >
                    {t('edit', 'Edit')}
                </button>
            ),
            meta: { label: '', align: 'center' },
        },
    ]

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', 'MK STD List')}
                subtitle={t(
                    'subtitle',
                    'Color standard registration, approval and factory dispatch. Standards must be renewed every 4 years.',
                )}
                actions={
                    view === 'standards' ? (
                        <Button
                            onClick={() => {
                                setEditing(null)
                                setEditOpen(true)
                            }}
                        >
                            <Plus /> {t('new', 'New STD')}
                        </Button>
                    ) : null
                }
            />

            <div className="border-b flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => setView('standards')}
                    className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
                        view === 'standards'
                            ? 'border-primary text-primary font-medium'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t('view_standards', 'STD Standards')}
                </button>
                <button
                    type="button"
                    onClick={() => setView('cards')}
                    className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
                        view === 'cards'
                            ? 'border-primary text-primary font-medium'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t('view_cards', 'STD Card 배포 (HENRY)')}
                </button>
            </div>

            {view === 'cards' && <StdCardsPanel />}
            {view === 'standards' && (<>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <KpiCard label={t('kpi_total', 'Total')} value={counts.total} />
                <KpiCard label={t('kpi_approved', 'Approved')} value={counts.approved} tone="success" />
                <KpiCard label={t('kpi_pending', 'Pending / Submitted')} value={counts.pending} tone="warning" />
                <KpiCard
                    label={t('kpi_expiring', 'Expiring soon (D-90)')}
                    value={counts.expiring}
                    tone="danger"
                    hint={counts.expiring > 0 ? t('expiring_hint', 'Plan resubmission') : undefined}
                />
                <KpiCard
                    label={t('kpi_too_old', '4yr 초과 (재승인 필요)')}
                    value={counts.tooOld}
                    tone="danger"
                />
            </div>

            <div className="flex items-center gap-3 flex-wrap">
                <ErpTabs
                    value={tab}
                    onChange={(v) => setTab(v as typeof tab)}
                    items={[
                        { key: 'all', label: t('tab_all', 'All') },
                        { key: 'pending', label: t('tab_pending', 'Pending') },
                        { key: 'approved', label: t('tab_approved', 'Approved') },
                        { key: 'rejected', label: t('tab_rejected', 'Rejected') },
                        {
                            key: 'expiring',
                            label: (
                                <span className="inline-flex items-center gap-1 text-warning">
                                    <AlertTriangle className="h-3 w-3" /> {t('tab_expiring', '4yr expiring')}
                                </span>
                            ),
                        },
                        {
                            key: 'carry_over',
                            label: (
                                <span className="inline-flex items-center gap-1">
                                    🔄 {t('tab_carry_over', 'Carry-Over')} ({counts.carryOver})
                                </span>
                            ),
                        },
                    ]}
                />
                <label className="text-xs flex items-center gap-1 ml-auto">
                    <span className="text-muted-foreground">Source:</span>
                    <select
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value)}
                        className="erp-select"
                    >
                        <option value="all">{t('all', 'All')}</option>
                        {Object.entries(SOURCE_BADGE).map(([key, b]) => (
                            <option key={key} value={key}>
                                {b.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No standards in this view')}
                    description={t(
                        'empty_desc',
                        'Color standards drive PI publication — register from approved trials.',
                    )}
                />
            ) : (
                <ErpDataTable
                    data={rows}
                    columns={columns}
                    getRowId={(r) => String(r.std_id)}
                    getRowClassName={(r) => {
                        if (r.status === 'APPROVED' && isExpired(r.approval_date)) return 'row-gray'
                        if (r.status === 'APPROVED') return 'row-yellow'
                        if (r.status === 'OBSOLETE' || r.status === 'EXPIRED') return 'row-gray'
                        if (r.status === 'PENDING' || r.status === 'SUBMITTED') return 'row-white'
                        return ''
                    }}
                    pagination="virtual"
                    rowHeight={56}
                    enableExcelExport
                    excelFilename="std-list"
                />
            )}
            </>)}

            <StdEditModal
                open={editOpen}
                onClose={() => setEditOpen(false)}
                initial={editing}
                onSaved={() => {
                    setEditOpen(false)
                    qc.invalidateQueries({ queryKey: ['color-standards'] })
                }}
            />

            <DispatchModal
                target={dispatchTarget}
                onClose={() => setDispatchTarget(null)}
                onSubmit={(method, date) =>
                    dispatchTarget &&
                    dispatchMutation.mutate({ std_id: dispatchTarget.std_id, method, date })
                }
                pending={dispatchMutation.isPending}
            />
        </div>
    )
}

function StdEditModal({
    open,
    onClose,
    initial,
    onSaved,
}: {
    open: boolean
    onClose: () => void
    initial: StdRow | null
    onSaved: () => void
}) {
    const t = useT('std_list')
    const [itemId, setItemId] = useState(initial?.item_id ?? '')
    const [colorId, setColorId] = useState(initial?.color_id ?? '')
    const [rawColorName, setRawColorName] = useState(initial?.raw_color_name ?? '')
    const [status, setStatus] = useState(initial?.status ?? 'PENDING')
    const [approvalDate, setApprovalDate] = useState(initial?.approval_date ?? '')
    const [approvalFrom, setApprovalFrom] = useState(initial?.approval_from ?? '')
    const [trialNo, setTrialNo] = useState<string>(initial?.trial_no?.toString() ?? '')
    const [mill, setMill] = useState(initial?.mill ?? '')
    const [variantType, setVariantType] = useState(initial?.variant_type ?? '')
    const [sameFaceAs, setSameFaceAs] = useState(initial?.same_face_as ?? '')
    const [comment, setComment] = useState(initial?.mk_ny_comment ?? '')

    const submit = useMutation({
        mutationFn: async () => {
            if (!itemId) throw new Error('item required')
            const r = await upsertColorStd({
                std_id: initial?.std_id,
                item_id: itemId,
                color_id: colorId || null,
                raw_color_name: rawColorName || null,
                status,
                approval_date: approvalDate || null,
                approval_from: approvalFrom || null,
                trial_no: trialNo ? Number(trialNo) : null,
                mill: mill || null,
                variant_type: variantType || null,
                same_face_as: sameFaceAs || null,
                mk_ny_comment: comment || null,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('saved', 'STD saved'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={initial ? t('edit_title', 'Edit STD') : t('new_title', 'New STD')}
            size="lg"
        >
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">{t('field_item', 'Item ID')} *</label>
                        <input
                            value={itemId}
                            onChange={(e) => setItemId(e.target.value)}
                            className="erp-select w-full font-mono"
                            placeholder="MK SIG SM"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_color', 'Color ID')}</label>
                        <input
                            value={colorId}
                            onChange={(e) => setColorId(e.target.value)}
                            className="erp-select w-full font-mono"
                            placeholder="(or leave blank, use raw)"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="text-sm">{t('field_raw_color', 'Raw color name')}</label>
                        <input
                            value={rawColorName}
                            onChange={(e) => setRawColorName(e.target.value)}
                            className="erp-select w-full"
                            placeholder="BROWN / NAVY / ..."
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_status', 'Status')} *</label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="erp-select w-full"
                        >
                            {['PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED', 'EXPIRED', 'CARRY_OVER'].map(
                                (s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm">{t('field_trial', 'Trial #')}</label>
                        <input
                            type="number"
                            value={trialNo}
                            onChange={(e) => setTrialNo(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_approval_date', 'Approval date')}</label>
                        <input
                            type="date"
                            value={approvalDate}
                            onChange={(e) => setApprovalDate(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_approval_from', 'Approved by')}</label>
                        <input
                            value={approvalFrom}
                            onChange={(e) => setApprovalFrom(e.target.value)}
                            className="erp-select w-full"
                            placeholder="Tiffany / Jay / ..."
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_mill', 'Mill')}</label>
                        <input
                            value={mill}
                            onChange={(e) => setMill(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_variant', 'Variant type')}</label>
                        <select
                            value={variantType}
                            onChange={(e) => setVariantType(e.target.value)}
                            className="erp-select w-full"
                        >
                            <option value="">—</option>
                            {['OUTLET', 'TROLLY', 'CANVAS_BACKING', 'SOFT_UNLINED', 'ULTRA_THIN'].map(
                                (v) => (
                                    <option key={v} value={v}>
                                        {v}
                                    </option>
                                ),
                            )}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm">{t('field_same_face', 'Same face as (item)')}</label>
                        <input
                            value={sameFaceAs}
                            onChange={(e) => setSameFaceAs(e.target.value)}
                            className="erp-select w-full font-mono"
                            placeholder="MK SIG SM"
                        />
                    </div>
                </div>
                <div>
                    <label className="text-sm">{t('field_comment', 'MK NY comment')}</label>
                    <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="erp-select w-full min-h-[80px]"
                    />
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

function DispatchModal({
    target,
    onClose,
    onSubmit,
    pending,
}: {
    target: StdRow | null
    onClose: () => void
    onSubmit: (method: string, date: string) => void
    pending: boolean
}) {
    const t = useT('std_list')
    const [method, setMethod] = useState('EMS')
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10))

    return (
        <Modal
            open={target !== null}
            onClose={onClose}
            title={t('dispatch_title', 'Mark as factory dispatched')}
            size="sm"
        >
            <div className="p-6 space-y-4">
                <p className="text-sm text-muted-foreground">
                    {t('dispatch_for', 'For STD')} {target ? `S-${String(target.std_id).padStart(4, '0')}` : ''}
                </p>
                <div>
                    <label className="text-sm">{t('field_method', 'Dispatch method')}</label>
                    <select
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                        className="erp-select w-full"
                    >
                        <option value="EMS">EMS</option>
                        <option value="DHL">DHL</option>
                        <option value="HAND_CARRY">HAND_CARRY</option>
                        <option value="OTHER">OTHER</option>
                    </select>
                </div>
                <div>
                    <label className="text-sm">{t('field_dispatch_date', 'Dispatch date')}</label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="erp-select w-full"
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t('cancel', 'Cancel')}
                    </Button>
                    <Button onClick={() => onSubmit(method, date)} disabled={pending}>
                        {pending ? t('saving', 'Saving...') : t('confirm', 'Confirm')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}
