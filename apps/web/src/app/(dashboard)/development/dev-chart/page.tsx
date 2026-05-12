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
import { Plus } from 'lucide-react'
import { formatDate } from '@solto/shared'
import { getDevCharts, getDevTrials, upsertDevChart, addTrial } from '@/actions/dev-quality'
import { CoachSamplesPanel } from '@/components/dev-chart/coach-samples-panel'
import { MkCommentAiSection } from '@/components/dev-chart/mk-comment-ai'

interface DevChartRow {
    dev_id: number
    request_date: string
    season: string
    brand: string
    category: string | null
    item_id: string | null
    item_name_raw: string | null
    quality: string | null
    color_name: string | null
    working_factory: string | null
    requester: string | null
    status: string
    latest_trial_no: number | null
    trial_count: number | null
    comments: string | null
}

interface TrialRow {
    trial_id: number
    dev_id: number
    trial_no: number
    submit_date: string | null
    comment_en: string | null
    comment_ko: string | null
    result: string | null
    rejection_reason: string | null
}

const STATUS_COLORS: Record<string, string> = {
    DROP: 'badge-gray',
    HOLD: 'badge-yellow',
    PENDING_TRIAL: 'badge-blue',
    SENT_OUT: 'badge-purple',
    APPROVED: 'badge-green',
}

// F6 (2026-05-12) — MKD-012 PDF 4단계 행 배경색 (D09 Screen 26)
const STATUS_ROW_CLASS: Record<string, string> = {
    DROP: 'bg-red-50 hover:bg-red-100 dark:bg-red-950/30',
    HOLD: 'bg-red-50 hover:bg-red-100 dark:bg-red-950/30',
    PENDING_TRIAL: 'bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/30',
    SENT_OUT: 'bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-950/30',
    APPROVED: 'bg-green-50 hover:bg-green-100 dark:bg-green-950/30',
}

export default function DevChartPage() {
    const t = useT('dev_chart')
    const qc = useQueryClient()
    const [view, setView] = useState<'charts' | 'inbox' | 'coach_samples'>('charts')
    const [season, setSeason] = useState('FA26')
    const [brand, setBrand] = useState('MK')
    const [editOpen, setEditOpen] = useState(false)
    const [editing, setEditing] = useState<DevChartRow | null>(null)
    const [openDevId, setOpenDevId] = useState<number | null>(null)

    const { data: rows = [], isLoading } = useQuery({
        queryKey: ['dev-charts', season, brand],
        queryFn: async () => {
            const r = await getDevCharts({ season, brand })
            if (!r.success) throw new Error(r.error.message)
            return r.data as DevChartRow[]
        },
    })

    const columns: ErpColumnDef<DevChartRow>[] = [
        {
            id: 'dev_id',
            accessorKey: 'dev_id',
            header: 'DEV',
            cell: ({ getValue }) => (
                <span className="font-mono text-xs">D-{String(getValue()).padStart(4, '0')}</span>
            ),
            meta: { label: 'DEV' },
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
            id: 'request_date',
            accessorKey: 'request_date',
            header: t('col_request', 'Requested'),
            cell: ({ getValue }) => (
                <span className="text-xs font-mono">{formatDate(String(getValue()))}</span>
            ),
            meta: { label: 'Requested' },
        },
        {
            id: 'item',
            header: t('col_item', 'Item'),
            cell: ({ row }) => (
                <span className="font-medium">
                    {row.original.item_name_raw ?? row.original.item_id ?? (
                        <span className="text-muted-foreground">-</span>
                    )}
                </span>
            ),
            meta: { label: 'Item' },
        },
        {
            id: 'color_name',
            accessorKey: 'color_name',
            header: t('col_color', 'Color'),
            cell: ({ getValue }) => <span>{(getValue() as string) ?? '-'}</span>,
            meta: { label: 'Color' },
        },
        {
            id: 'working_factory',
            accessorKey: 'working_factory',
            header: t('col_factory', 'Factory'),
            cell: ({ getValue }) => (
                <span className="text-xs">{(getValue() as string) ?? '-'}</span>
            ),
            meta: { label: 'Factory' },
        },
        {
            id: 'trial',
            header: t('col_trial', 'Trial'),
            cell: ({ row }) => (
                <span className="text-xs">
                    {row.original.latest_trial_no ?? 0} / {row.original.trial_count ?? 0}
                </span>
            ),
            meta: { label: 'Trial', align: 'center' },
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setOpenDevId(row.original.dev_id)}
                        className="text-xs text-info hover:underline"
                    >
                        {t('open', 'Open')}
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
                title={t('title', 'Development Chart')}
                subtitle={t(
                    'subtitle',
                    'Track development progress by season. Review 1st, 2nd and 3rd trial results in one timeline.',
                )}
                actions={
                    view === 'charts' ? (
                        <Button
                            onClick={() => {
                                setEditing(null)
                                setEditOpen(true)
                            }}
                        >
                            <Plus /> {t('new', 'New chart entry')}
                        </Button>
                    ) : null
                }
            />

            <div className="border-b flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => setView('charts')}
                    className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
                        view === 'charts'
                            ? 'border-primary text-primary font-medium'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t('view_charts', 'Dev Charts')}
                </button>
                <button
                    type="button"
                    onClick={() => setView('inbox')}
                    className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
                        view === 'inbox'
                            ? 'border-primary text-primary font-medium'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    📥 {t('view_inbox', 'MK Comment Inbox')}
                </button>
                <button
                    type="button"
                    onClick={() => setView('coach_samples')}
                    className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
                        view === 'coach_samples'
                            ? 'border-primary text-primary font-medium'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {t('view_coach_samples', 'Coach 샘플 PO')}
                </button>
            </div>

            {view === 'coach_samples' && <CoachSamplesPanel />}

            {view === 'inbox' && (
                <div className="rounded border bg-card p-6 text-center text-sm text-muted-foreground space-y-2">
                    <p className="text-2xl">📥</p>
                    <p className="font-semibold">MK Comment Inbox (Phase 2 예정)</p>
                    <p className="text-xs max-w-md mx-auto">
                        Gmail 자동 인입 → AI 파싱 → 개발차트 자동 매칭/반영. 현 단계는 폴백 paste 흐름만
                        사용 가능 — Dev Charts 탭에서 행 클릭 후 사이드 패널의 "MK Comment AI 분석"
                        섹션에 영문 코멘트를 붙여넣으세요. (D06 §3.5 / S06 §6a.3)
                    </p>
                </div>
            )}

            {view === 'charts' && (<>
            <div className="flex items-center gap-3 text-sm">
                <label>{t('filter_season', 'Season')}</label>
                <input
                    value={season}
                    onChange={(e) => setSeason(e.target.value.toUpperCase())}
                    className="erp-select w-28 font-mono"
                />
                <label>{t('filter_brand', 'Brand')}</label>
                <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="erp-select w-28"
                >
                    <option value="MK">MK</option>
                    <option value="COACH">COACH</option>
                    <option value="KS">KS</option>
                </select>

                {/* F6 KPI 박스 (MKD-012 우측 상단 박스) */}
                <div className="ml-auto flex items-center gap-2 text-xs">
                    {(['DROP', 'HOLD', 'PENDING_TRIAL', 'SENT_OUT', 'APPROVED'] as const).map((s) => {
                        const n = rows.filter((r) => r.status === s).length
                        return (
                            <span key={s} className={`px-2 py-1 rounded ${STATUS_ROW_CLASS[s] ?? ''}`}>
                                <span className="font-medium">{s}</span>{' '}
                                <span className="font-mono">{n}</span>
                            </span>
                        )
                    })}
                    <span className="px-2 py-1 rounded bg-muted">
                        <span className="font-medium">TOTAL</span> <span className="font-mono">{rows.length}</span>
                    </span>
                </div>
            </div>

            {isLoading ? (
                <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
            ) : rows.length === 0 ? (
                <EmptyState
                    title={t('empty_title', 'No development entries')}
                    description={t(
                        'empty_desc',
                        'Track ongoing color/quality development per season here.',
                    )}
                />
            ) : (
                <DevChartGrouped
                    rows={rows}
                    onRowClick={(devId) => setOpenDevId(devId)}
                    t={t}
                />
            )}
            </>)}

            <DevEditModal
                open={editOpen}
                onClose={() => setEditOpen(false)}
                initial={editing}
                defaultSeason={season}
                defaultBrand={brand}
                onSaved={() => {
                    setEditOpen(false)
                    qc.invalidateQueries({ queryKey: ['dev-charts'] })
                }}
            />

            <DevDetailPanel
                devId={openDevId}
                onClose={() => setOpenDevId(null)}
                row={rows.find((r) => r.dev_id === openDevId) ?? null}
            />
        </div>
    )
}

// ─── F6 (2026-05-12) 카테고리별 그룹 렌더링 + 4단계 색상 행 (D09 Screen 26, MKD-012) ───
function DevChartGrouped({
    rows,
    onRowClick,
    t,
}: {
    rows: DevChartRow[]
    onRowClick: (devId: number) => void
    t: ReturnType<typeof useT>
}) {
    // category별 그룹핑 (null/빈 카테고리는 "기타" 그룹)
    const groups = rows.reduce<Record<string, DevChartRow[]>>((acc, r) => {
        const key = r.category?.trim() || t('cat_uncategorized', '기타')
        ;(acc[key] ??= []).push(r)
        return acc
    }, {})

    const groupKeys = Object.keys(groups).sort()

    return (
        <div className="space-y-6">
            {groupKeys.map((cat) => (
                <section key={cat}>
                    <h3 className="text-sm font-semibold mb-2 pb-1 border-b">
                        ─── {cat} ─── ({groups[cat]?.length ?? 0})
                    </h3>
                    <table className="w-full text-xs">
                        <thead className="text-left text-muted-foreground">
                            <tr className="border-b">
                                <th className="p-2 w-20">DEV</th>
                                <th className="p-2 w-24">요청일</th>
                                <th className="p-2 w-24">Requester</th>
                                <th className="p-2">ITEM NAME</th>
                                <th className="p-2 w-32">QUALITY</th>
                                <th className="p-2 w-32">COLOR NAME</th>
                                <th className="p-2 w-20">공장</th>
                                <th className="p-2 w-16 text-center">Trial</th>
                                <th className="p-2 w-32">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(groups[cat] ?? []).map((r) => (
                                <tr
                                    key={r.dev_id}
                                    onClick={() => onRowClick(r.dev_id)}
                                    className={`border-b cursor-pointer ${STATUS_ROW_CLASS[r.status] ?? ''}`}
                                >
                                    <td className="p-2 font-mono">D-{String(r.dev_id).padStart(4, '0')}</td>
                                    <td className="p-2 font-mono text-[10px]">
                                        {formatDate(r.request_date)}
                                    </td>
                                    <td className="p-2">{r.requester ?? '-'}</td>
                                    <td className="p-2 truncate max-w-[260px]" title={r.item_name_raw ?? r.item_id ?? ''}>
                                        {r.item_name_raw ?? r.item_id ?? '-'}
                                    </td>
                                    <td className="p-2 text-[11px]">{r.quality ?? '-'}</td>
                                    <td className="p-2">{r.color_name ?? '-'}</td>
                                    <td className="p-2 text-[11px]">{r.working_factory ?? '-'}</td>
                                    <td className="p-2 text-center font-mono">
                                        {r.latest_trial_no ?? 0}
                                    </td>
                                    <td className="p-2">
                                        <span
                                            className={`badge-status ${STATUS_COLORS[r.status] ?? 'badge-gray'} text-[10px]`}
                                        >
                                            {r.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            ))}
        </div>
    )
}

function DevEditModal({
    open,
    onClose,
    initial,
    defaultSeason,
    defaultBrand,
    onSaved,
}: {
    open: boolean
    onClose: () => void
    initial: DevChartRow | null
    defaultSeason: string
    defaultBrand: string
    onSaved: () => void
}) {
    const t = useT('dev_chart')
    const today = new Date().toISOString().slice(0, 10)
    const [requestDate, setRequestDate] = useState(initial?.request_date ?? today)
    const [season, setSeason] = useState(initial?.season ?? defaultSeason)
    const [brand, setBrand] = useState(initial?.brand ?? defaultBrand)
    const [category, setCategory] = useState(initial?.category ?? '')
    const [itemId, setItemId] = useState(initial?.item_id ?? '')
    const [itemNameRaw, setItemNameRaw] = useState(initial?.item_name_raw ?? '')
    const [colorName, setColorName] = useState(initial?.color_name ?? '')
    const [factory, setFactory] = useState(initial?.working_factory ?? '')
    const [requester, setRequester] = useState(initial?.requester ?? '')
    const [status, setStatus] = useState(initial?.status ?? 'PENDING_TRIAL')
    const [comments, setComments] = useState(initial?.comments ?? '')

    const submit = useMutation({
        mutationFn: async () => {
            const r = await upsertDevChart({
                dev_id: initial?.dev_id,
                request_date: requestDate,
                season,
                brand,
                category: category || null,
                item_id: itemId || null,
                item_name_raw: itemNameRaw || null,
                color_name: colorName || null,
                working_factory: factory || null,
                requester: requester || null,
                status,
                comments: comments || null,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('saved', 'Chart entry saved'))
            onSaved()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={initial ? t('edit_title', 'Edit dev entry') : t('new_title', 'New dev entry')}
            size="lg"
        >
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">{t('field_request_date', 'Request date')} *</label>
                        <input
                            type="date"
                            value={requestDate}
                            onChange={(e) => setRequestDate(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_season', 'Season')} *</label>
                        <input
                            value={season}
                            onChange={(e) => setSeason(e.target.value.toUpperCase())}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_brand', 'Brand')}</label>
                        <select
                            value={brand}
                            onChange={(e) => setBrand(e.target.value)}
                            className="erp-select w-full"
                        >
                            <option value="MK">MK</option>
                            <option value="COACH">COACH</option>
                            <option value="KS">KS</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-sm">{t('field_category', 'Category')}</label>
                        <input
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="erp-select w-full"
                            placeholder="HANDBAG / SLG / ..."
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_item_id', 'Item ID')}</label>
                        <input
                            value={itemId}
                            onChange={(e) => setItemId(e.target.value)}
                            className="erp-select w-full font-mono"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_item_raw', 'Item name (raw)')}</label>
                        <input
                            value={itemNameRaw}
                            onChange={(e) => setItemNameRaw(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_color', 'Color name')}</label>
                        <input
                            value={colorName}
                            onChange={(e) => setColorName(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_factory', 'Working factory')}</label>
                        <input
                            value={factory}
                            onChange={(e) => setFactory(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_requester', 'Requester')}</label>
                        <input
                            value={requester}
                            onChange={(e) => setRequester(e.target.value)}
                            className="erp-select w-full"
                        />
                    </div>
                    <div>
                        <label className="text-sm">{t('field_status', 'Status')} *</label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="erp-select w-full"
                        >
                            {['DROP', 'HOLD', 'PENDING_TRIAL', 'SENT_OUT', 'APPROVED'].map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="text-sm">{t('field_comments', 'Comments')}</label>
                    <textarea
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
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

function DevDetailPanel({
    devId,
    row,
    onClose,
}: {
    devId: number | null
    row: DevChartRow | null
    onClose: () => void
}) {
    const t = useT('dev_chart')
    const qc = useQueryClient()
    const [showAddTrial, setShowAddTrial] = useState(false)

    const { data: trials = [] } = useQuery({
        queryKey: ['dev-trials', devId],
        enabled: devId !== null,
        queryFn: async () => {
            if (devId === null) return []
            const r = await getDevTrials({ dev_id: devId })
            if (!r.success) throw new Error(r.error.message)
            return r.data as TrialRow[]
        },
    })

    return (
        <SlideOutPanel
            open={devId !== null}
            onClose={onClose}
            title={
                row
                    ? `${row.season} · ${row.item_name_raw ?? row.item_id ?? '—'} · ${row.color_name ?? '—'}`
                    : t('detail_title', 'Dev detail')
            }
            size="lg"
        >
            <div className="p-4 space-y-4">
                <div className="text-xs text-muted-foreground">
                    {row && (
                        <span>
                            {t('requested', 'Requested')} {formatDate(row.request_date)} ·{' '}
                            {row.requester ?? '-'} · {row.working_factory ?? '-'}
                        </span>
                    )}
                </div>

                {/* MK Comment AI — D06 §3.5 정합 (2026-05-12) */}
                {devId !== null && (
                    <MkCommentAiSection
                        currentDevId={devId}
                        onApplied={() => qc.invalidateQueries({ queryKey: ['dev-trials', devId] })}
                    />
                )}

                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('trials_timeline', 'Trials timeline')}</h3>
                    <Button size="sm" onClick={() => setShowAddTrial(true)}>
                        <Plus /> {t('add_trial', 'New trial')}
                    </Button>
                </div>

                {trials.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">
                        {t('no_trials', 'No trials yet — add the first one.')}
                    </p>
                ) : (
                    <ol className="space-y-3 border-l-2 border-muted pl-4">
                        {trials.map((tr) => (
                            <li key={tr.trial_id} className="relative">
                                <span className="absolute -left-[22px] top-1.5 h-3 w-3 rounded-full bg-primary"></span>
                                <div className="text-sm">
                                    <span className="font-bold">
                                        {tr.trial_no}
                                        {tr.trial_no === 1 ? 'ST' : tr.trial_no === 2 ? 'ND' : tr.trial_no === 3 ? 'RD' : 'TH'}
                                    </span>
                                    {tr.submit_date && (
                                        <span className="text-xs text-muted-foreground ml-2 font-mono">
                                            {formatDate(tr.submit_date)}
                                        </span>
                                    )}
                                    {tr.result && (
                                        <span
                                            className={`badge-status ml-2 ${
                                                tr.result === 'APPROVED'
                                                    ? 'badge-green'
                                                    : tr.result === 'REJECTED'
                                                      ? 'badge-red'
                                                      : 'badge-blue'
                                            }`}
                                        >
                                            {tr.result}
                                        </span>
                                    )}
                                </div>
                                {tr.comment_en && (
                                    <p className="text-xs mt-1">
                                        <span className="text-muted-foreground">EN:</span> {tr.comment_en}
                                    </p>
                                )}
                                {tr.comment_ko && (
                                    <p className="text-xs mt-1 text-info">
                                        <span className="text-muted-foreground">🤖 KO:</span> {tr.comment_ko}
                                    </p>
                                )}
                                {tr.rejection_reason && (
                                    <p className="text-xs mt-1 text-danger">
                                        ✗ {tr.rejection_reason}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ol>
                )}

                {showAddTrial && devId && (
                    <AddTrialForm
                        devId={devId}
                        nextTrialNo={(trials.at(-1)?.trial_no ?? 0) + 1}
                        onClose={() => setShowAddTrial(false)}
                        onAdded={() => {
                            setShowAddTrial(false)
                            qc.invalidateQueries({ queryKey: ['dev-trials', devId] })
                            qc.invalidateQueries({ queryKey: ['dev-charts'] })
                        }}
                    />
                )}
            </div>
        </SlideOutPanel>
    )
}

function AddTrialForm({
    devId,
    nextTrialNo,
    onClose,
    onAdded,
}: {
    devId: number
    nextTrialNo: number
    onClose: () => void
    onAdded: () => void
}) {
    const t = useT('dev_chart')
    const today = new Date().toISOString().slice(0, 10)
    const [submitDate, setSubmitDate] = useState(today)
    const [commentEn, setCommentEn] = useState('')
    const [commentKo, setCommentKo] = useState('')
    const [result, setResult] = useState('PENDING')

    const submit = useMutation({
        mutationFn: async () => {
            const r = await addTrial({
                dev_id: devId,
                trial_no: nextTrialNo,
                submit_date: submitDate,
                comment_en: commentEn || null,
                comment_ko: commentKo || null,
                result,
            })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('trial_added', 'Trial added'))
            onAdded()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <div className="border rounded-md p-4 bg-muted/30 space-y-3">
            <p className="text-sm font-semibold">
                {t('adding_trial', 'Adding trial')} {nextTrialNo}
            </p>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="text-xs">{t('field_submit_date', 'Submit date')}</label>
                    <input
                        type="date"
                        value={submitDate}
                        onChange={(e) => setSubmitDate(e.target.value)}
                        className="erp-select w-full"
                    />
                </div>
                <div>
                    <label className="text-xs">{t('field_result', 'Result')}</label>
                    <select
                        value={result}
                        onChange={(e) => setResult(e.target.value)}
                        className="erp-select w-full"
                    >
                        {['PENDING', 'APPROVED', 'REJECTED', 'RESEND_AW'].map((r) => (
                            <option key={r} value={r}>
                                {r}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <div>
                <label className="text-xs">{t('field_comment_en', 'Comment (EN)')}</label>
                <textarea
                    value={commentEn}
                    onChange={(e) => setCommentEn(e.target.value)}
                    className="erp-select w-full min-h-[60px]"
                    placeholder="Approver comment in English..."
                />
            </div>
            <div>
                <label className="text-xs">
                    {t('field_comment_ko', 'Comment (KO)')}{' '}
                    <span className="text-muted-foreground">
                        — {t('ko_hint', 'AI auto-translate planned')}
                    </span>
                </label>
                <textarea
                    value={commentKo}
                    onChange={(e) => setCommentKo(e.target.value)}
                    className="erp-select w-full min-h-[60px]"
                />
            </div>
            <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={onClose}>
                    {t('cancel', 'Cancel')}
                </Button>
                <Button size="sm" onClick={() => submit.mutate()} disabled={submit.isPending}>
                    {submit.isPending ? t('saving', 'Saving...') : t('add', 'Add')}
                </Button>
            </div>
        </div>
    )
}
