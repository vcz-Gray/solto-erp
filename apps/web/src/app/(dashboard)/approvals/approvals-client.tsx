'use client'

import { useState } from 'react'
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
import { getMyPendingApprovals, getMyInitiatedApprovals } from '@/actions/approvals'
import { detailLinkFor } from '@/lib/approval-constants'

type PendingRow = {
    step_id: number
    step_no: number
    step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'
    request_id: number
    approval_requests: {
        request_id: number
        target_type: string
        target_id: string
        title: string
        summary: string | null
        amount: number | null
        currency: string | null
        status: string
        submitted_at: string | null
        initiator: { id: string; display_name: string | null; email: string } | null
    }
}

type RequestRow = {
    request_id: number
    target_type: string
    target_id: string
    title: string
    summary: string | null
    amount: number | null
    currency: string | null
    status: string
    submitted_at: string | null
    finalized_at: string | null
}

const STATUS_COLORS: Record<string, string> = {
    PENDING: 'badge-yellow',
    APPROVED: 'badge-green',
    REJECTED: 'badge-red',
    WITHDRAWN: 'badge-gray',
    DRAFT: 'badge-gray',
}

const STEP_TYPE_LABEL: Record<string, string> = {
    APPROVE: '결재',
    CONSULT: '합의',
    REFERENCE: '참조',
}

export function ApprovalsClient(_props: { currentUserId: string }) {
    const t = useT('approvals')
    const [tab, setTab] = useState<'pending_approve' | 'pending_consult' | 'initiated' | 'completed'>(
        'pending_approve',
    )

    const { data: pendingApprove = [], isLoading: l1 } = useQuery({
        queryKey: ['my-pending-approvals', 'APPROVE'],
        queryFn: async () => {
            const r = await getMyPendingApprovals({ step_type: 'APPROVE' })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as PendingRow[]
        },
    })
    const { data: pendingConsult = [], isLoading: l2 } = useQuery({
        queryKey: ['my-pending-approvals', 'CONSULT'],
        queryFn: async () => {
            const r = await getMyPendingApprovals({ step_type: 'CONSULT' })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as PendingRow[]
        },
    })
    const { data: initiated = [], isLoading: l3 } = useQuery({
        queryKey: ['my-initiated', 'PENDING'],
        queryFn: async () => {
            const r = await getMyInitiatedApprovals({ status: 'PENDING' })
            if (!r.success) throw new Error(r.error.message)
            return r.data as unknown as RequestRow[]
        },
    })
    const { data: completed = [], isLoading: l4 } = useQuery({
        queryKey: ['my-initiated', 'completed'],
        queryFn: async () => {
            const r = await getMyInitiatedApprovals({})
            if (!r.success) throw new Error(r.error.message)
            return (r.data as unknown as RequestRow[]).filter(
                (r) => r.status === 'APPROVED' || r.status === 'REJECTED' || r.status === 'WITHDRAWN',
            )
        },
    })

    const pendingColumns: ErpColumnDef<PendingRow>[] = [
        {
            id: 'step_type',
            accessorKey: 'step_type',
            header: t('col_type', '유형'),
            cell: ({ getValue }) => (
                <span className="badge-status badge-blue text-[10px]">
                    {STEP_TYPE_LABEL[String(getValue())] ?? String(getValue())}
                </span>
            ),
            meta: { label: 'Type', align: 'center' },
        },
        {
            id: 'target_type',
            header: t('col_target_type', '대상'),
            cell: ({ row }) => (
                <span className="text-xs font-mono text-muted-foreground">
                    {row.original.approval_requests.target_type}
                </span>
            ),
            meta: { label: 'Target' },
        },
        {
            id: 'title',
            header: t('col_title', '제목'),
            cell: ({ row }) => {
                const r = row.original.approval_requests
                return (
                    <Link
                        href={detailLinkFor(r.target_type, r.target_id)}
                        className="font-medium text-info hover:underline"
                    >
                        {r.title}
                    </Link>
                )
            },
            meta: { label: 'Title' },
        },
        {
            id: 'amount',
            header: t('col_amount', '금액'),
            cell: ({ row }) => {
                const r = row.original.approval_requests
                if (r.amount == null) return <span className="text-muted-foreground">-</span>
                return (
                    <span className="cell-mono">
                        {formatCurrency(Number(r.amount), r.currency ?? 'USD')}
                    </span>
                )
            },
            meta: { label: 'Amount', align: 'right' },
        },
        {
            id: 'initiator',
            header: t('col_initiator', '기안자'),
            cell: ({ row }) => (
                <span className="text-xs">
                    {row.original.approval_requests.initiator?.display_name ??
                        row.original.approval_requests.initiator?.email ??
                        '-'}
                </span>
            ),
            meta: { label: 'Initiator' },
        },
        {
            id: 'submitted_at',
            header: t('col_submitted', '요청'),
            cell: ({ row }) => {
                const v = row.original.approval_requests.submitted_at
                return v ? (
                    <span className="text-xs font-mono">{formatDate(v)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Submitted' },
        },
    ]

    const requestColumns: ErpColumnDef<RequestRow>[] = [
        {
            id: 'status',
            accessorKey: 'status',
            header: t('col_status', '상태'),
            cell: ({ getValue }) => (
                <span className={`badge-status ${STATUS_COLORS[String(getValue())] ?? 'badge-gray'}`}>
                    {String(getValue())}
                </span>
            ),
            meta: { label: 'Status', align: 'center' },
        },
        {
            id: 'target_type',
            accessorKey: 'target_type',
            header: t('col_target_type', '대상'),
            cell: ({ getValue }) => (
                <span className="text-xs font-mono text-muted-foreground">{String(getValue())}</span>
            ),
            meta: { label: 'Target' },
        },
        {
            id: 'title',
            accessorKey: 'title',
            header: t('col_title', '제목'),
            cell: ({ row }) => (
                <Link
                    href={detailLinkFor(row.original.target_type, row.original.target_id)}
                    className="font-medium text-info hover:underline"
                >
                    {row.original.title}
                </Link>
            ),
            meta: { label: 'Title' },
        },
        {
            id: 'amount',
            accessorKey: 'amount',
            header: t('col_amount', '금액'),
            cell: ({ row }) => {
                if (row.original.amount == null)
                    return <span className="text-muted-foreground">-</span>
                return (
                    <span className="cell-mono">
                        {formatCurrency(Number(row.original.amount), row.original.currency ?? 'USD')}
                    </span>
                )
            },
            meta: { label: 'Amount', align: 'right' },
        },
        {
            id: 'submitted_at',
            accessorKey: 'submitted_at',
            header: t('col_submitted', '요청'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                return v ? (
                    <span className="text-xs font-mono">{formatDate(v)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Submitted' },
        },
        {
            id: 'finalized_at',
            accessorKey: 'finalized_at',
            header: t('col_finalized', '완료'),
            cell: ({ getValue }) => {
                const v = getValue() as string | null
                return v ? (
                    <span className="text-xs font-mono">{formatDate(v)}</span>
                ) : (
                    <span className="text-muted-foreground">-</span>
                )
            },
            meta: { label: 'Finalized' },
        },
    ]

    const view = () => {
        if (tab === 'pending_approve') {
            return l1 ? (
                <Loading t={t} />
            ) : pendingApprove.length === 0 ? (
                <Empty t={t} kind="approve" />
            ) : (
                <ErpDataTable
                    isLoading={l1 || l2 || l3}
                    data={pendingApprove}
                    columns={pendingColumns}
                    getRowId={(r) => String(r.step_id)}
                />
            )
        }
        if (tab === 'pending_consult') {
            return l2 ? (
                <Loading t={t} />
            ) : pendingConsult.length === 0 ? (
                <Empty t={t} kind="consult" />
            ) : (
                <ErpDataTable
                    isLoading={l1 || l2 || l3}
                    data={pendingConsult}
                    columns={pendingColumns}
                    getRowId={(r) => String(r.step_id)}
                />
            )
        }
        if (tab === 'initiated') {
            return l3 ? (
                <Loading t={t} />
            ) : initiated.length === 0 ? (
                <Empty t={t} kind="initiated" />
            ) : (
                <ErpDataTable
                    isLoading={l1 || l2 || l3}
                    data={initiated}
                    columns={requestColumns}
                    getRowId={(r) => String(r.request_id)}
                />
            )
        }
        return l4 ? (
            <Loading t={t} />
        ) : completed.length === 0 ? (
            <Empty t={t} kind="completed" />
        ) : (
            <ErpDataTable
                    isLoading={l1 || l2 || l3}
                data={completed}
                columns={requestColumns}
                getRowId={(r) => String(r.request_id)}
            />
        )
    }

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title', '결재함')}
                subtitle={t(
                    'subtitle',
                    '내 결재/합의 대기 건과 내가 올린 결재를 한 곳에서 관리합니다.',
                )}
            />

            <div className="grid grid-cols-4 gap-3">
                <KpiCard
                    label={t('kpi_approve', '결재 대기')}
                    value={pendingApprove.length}
                    tone={pendingApprove.length > 0 ? 'warning' : 'default'}
                />
                <KpiCard
                    label={t('kpi_consult', '합의 대기')}
                    value={pendingConsult.length}
                    tone={pendingConsult.length > 0 ? 'info' : 'default'}
                />
                <KpiCard
                    label={t('kpi_initiated', '내가 올린 (진행)')}
                    value={initiated.length}
                />
                <KpiCard label={t('kpi_completed', '완료')} value={completed.length} tone="success" />
            </div>

            <ErpTabs
                value={tab}
                onChange={(v) => setTab(v as typeof tab)}
                items={[
                    {
                        key: 'pending_approve',
                        label: t('tab_approve', '내 결재 대기'),
                        count: pendingApprove.length,
                    },
                    {
                        key: 'pending_consult',
                        label: t('tab_consult', '내 합의 대기'),
                        count: pendingConsult.length,
                    },
                    { key: 'initiated', label: t('tab_initiated', '내가 올린'), count: initiated.length },
                    { key: 'completed', label: t('tab_completed', '완료'), count: completed.length },
                ]}
            />

            {view()}
        </div>
    )
}

function Loading({ t }: { t: ReturnType<typeof useT> }) {
    return <p className="text-sm text-muted-foreground p-6">{t('loading', 'Loading...')}</p>
}

function Empty({
    t,
    kind,
}: {
    t: ReturnType<typeof useT>
    kind: 'approve' | 'consult' | 'initiated' | 'completed'
}) {
    const messages: Record<typeof kind, [string, string]> = {
        approve: [t('empty_approve_t', '결재 대기 없음'), t('empty_approve_d', '본인 차례 결재가 도착하면 여기 표시됩니다.')],
        consult: [t('empty_consult_t', '합의 대기 없음'), t('empty_consult_d', '합의 요청이 도착하면 여기 표시됩니다.')],
        initiated: [t('empty_initiated_t', '진행 중 결재 없음'), t('empty_initiated_d', '문서 상세에서 결재를 요청하면 여기 진행 상황이 표시됩니다.')],
        completed: [t('empty_completed_t', '완료된 결재 없음'), t('empty_completed_d', '완료/반려/회수된 결재가 여기 보관됩니다.')],
    }
    const [title, desc] = messages[kind]
    return <EmptyState title={title} description={desc} />
}
