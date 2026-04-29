'use client'

import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { Button } from '@solto/ui'
import { createClient as createBrowserSupabase } from '@solto/supabase/client'
import { Check, X, MessageSquare, RotateCcw } from 'lucide-react'
import { formatDate } from '@solto/shared'
import {
    getApprovalRequest,
    decideStep,
    withdrawApproval,
} from '@/actions/approvals'
import { getSignatureSignedUrl } from '@/actions/approval-config'
import { ApprovalSubmitModal } from './approval-submit-modal'

interface Step {
    step_id: number
    step_no: number
    step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'
    approver_id: string
    delegated_from: string | null
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED'
    decided_at: string | null
    signature_path: string | null
    comment: string | null
    approver: {
        id: string
        display_name: string | null
        email: string
        avatar_url: string | null
        job_title: string | null
    } | null
}

interface Request {
    request_id: number
    target_type: string
    target_id: string
    title: string
    summary: string | null
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'DRAFT'
    submitted_at: string | null
    finalized_at: string | null
    initiator_id: string
    initiator: {
        id: string
        display_name: string | null
        email: string
        avatar_url: string | null
    } | null
}

const STATUS_TEXT: Record<string, string> = {
    PENDING: '진행 중',
    APPROVED: '결재 완료',
    REJECTED: '반려',
    WITHDRAWN: '회수',
    SKIPPED: '미진행',
}

const STATUS_COLORS: Record<string, string> = {
    PENDING: 'badge-yellow',
    APPROVED: 'badge-green',
    REJECTED: 'badge-red',
    WITHDRAWN: 'badge-gray',
    SKIPPED: 'badge-gray',
}

const STEP_TYPE_LABEL: Record<string, string> = {
    APPROVE: '결재',
    CONSULT: '합의',
    REFERENCE: '참조',
}

interface Props {
    targetType: string
    targetId: string
    title: string
    summary?: string
    amount?: number
    currency?: string
    canSubmit?: boolean
    onChanged?: () => void
}

export function ApprovalCard({
    targetType,
    targetId,
    title,
    summary,
    amount,
    currency,
    canSubmit = true,
    onChanged,
}: Props) {
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    useEffect(() => {
        const sb = createBrowserSupabase()
        sb.auth.getUser().then(({ data }) => {
            setCurrentUserId(data.user?.id ?? null)
        })
    }, [])
    const t = useT('approval')
    const qc = useQueryClient()
    const [submitOpen, setSubmitOpen] = useState(false)

    const queryKey = ['approval-request', targetType, targetId]
    const { data, isLoading, refetch } = useQuery({
        queryKey,
        queryFn: async () => {
            const r = await getApprovalRequest({ target_type: targetType, target_id: targetId })
            if (!r.success) throw new Error(r.error.message)
            return r.data as { request: Request; steps: Step[] } | null
        },
    })

    const withdraw = useMutation({
        mutationFn: async () => {
            if (!data) throw new Error('No request')
            const r = await withdrawApproval({ request_id: data.request.request_id })
            if (!r.success) throw new Error(r.error.message)
        },
        onSuccess: () => {
            toast.success(t('withdrawn', '결재가 회수되었습니다'))
            refetch()
            onChanged?.()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    if (isLoading) {
        return (
            <div className="card-elevated p-4 text-sm text-muted-foreground">
                {t('loading', 'Loading...')}
            </div>
        )
    }

    if (!data) {
        return (
            <>
                <div className="card-elevated p-5 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                        {t('not_submitted', '아직 결재가 올라가지 않은 문서입니다.')}
                    </p>
                    {canSubmit && (
                        <Button onClick={() => setSubmitOpen(true)}>
                            {t('submit', '결재 요청')}
                        </Button>
                    )}
                </div>
                {submitOpen && (
                    <ApprovalSubmitModal
                        open={submitOpen}
                        onClose={() => setSubmitOpen(false)}
                        targetType={targetType}
                        targetId={targetId}
                        title={title}
                        summary={summary}
                        amount={amount}
                        currency={currency}
                        onSubmitted={() => {
                            setSubmitOpen(false)
                            refetch()
                            onChanged?.()
                            qc.invalidateQueries({ queryKey: ['my-pending-approvals'] })
                        }}
                    />
                )}
            </>
        )
    }

    const { request, steps } = data
    const myPendingStep = steps.find(
        (s) => s.approver_id === currentUserId && s.status === 'PENDING' && request.status === 'PENDING',
    )
    const isInitiator = request.initiator_id === currentUserId

    return (
        <div className="card-elevated p-5 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                    {t('progress_title', '결재 진행')}
                    <span className={`badge-status ml-2 ${STATUS_COLORS[request.status] ?? 'badge-gray'}`}>
                        {STATUS_TEXT[request.status] ?? request.status}
                    </span>
                </h3>
                {request.status === 'PENDING' && isInitiator && (
                    <Button variant="secondary" size="sm" onClick={() => withdraw.mutate()} disabled={withdraw.isPending}>
                        <RotateCcw /> {t('withdraw', '회수')}
                    </Button>
                )}
            </div>

            <div className="text-xs text-muted-foreground">
                {t('initiator', '기안자')}: {request.initiator?.display_name ?? request.initiator?.email}
                {request.submitted_at && ` · ${formatDate(request.submitted_at)}`}
            </div>

            <ol className="space-y-2 border-l-2 border-muted pl-4">
                {steps.map((s) => (
                    <StepRow key={s.step_id} step={s} />
                ))}
            </ol>

            {myPendingStep && (
                <DecisionPanel
                    stepId={myPendingStep.step_id}
                    stepType={myPendingStep.step_type}
                    onDecided={() => {
                        refetch()
                        onChanged?.()
                        qc.invalidateQueries({ queryKey: ['my-pending-approvals'] })
                    }}
                />
            )}
        </div>
    )
}

function StepRow({ step }: { step: Step }) {
    const t = useT('approval')
    const isCurrent = step.status === 'PENDING'
    const dotColor =
        step.status === 'APPROVED'
            ? 'bg-success'
            : step.status === 'REJECTED'
              ? 'bg-danger'
              : step.status === 'PENDING'
                ? 'bg-warning animate-pulse'
                : 'bg-muted'

    return (
        <li className="relative">
            <span className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full ${dotColor}`} />
            <div className="flex items-start gap-3">
                <div className="flex-1">
                    <div className="text-sm">
                        <span className="font-medium">
                            {step.step_no}. {step.approver?.display_name ?? step.approver?.email}
                        </span>
                        {step.approver?.job_title && (
                            <span className="text-xs text-muted-foreground ml-1">
                                ({step.approver.job_title})
                            </span>
                        )}
                        <span className="badge-status badge-gray text-[10px] ml-2">
                            {STEP_TYPE_LABEL[step.step_type] ?? step.step_type}
                        </span>
                        {step.delegated_from && (
                            <span className="badge-status badge-purple text-[10px] ml-1">
                                {t('delegated', '대결')}
                            </span>
                        )}
                    </div>
                    {step.decided_at && (
                        <p className="text-xs text-muted-foreground font-mono">
                            {formatDate(step.decided_at)}{' '}
                            {step.decided_at.slice(11, 16)}
                        </p>
                    )}
                    {step.comment && (
                        <p className="text-xs mt-0.5 italic">"{step.comment}"</p>
                    )}
                </div>
                <StatusStamp status={step.status} signaturePath={step.signature_path} />
                {isCurrent && (
                    <span className="text-xs text-warning font-semibold">
                        {t('current_step', '결재 대기')}
                    </span>
                )}
            </div>
        </li>
    )
}

function StatusStamp({ status, signaturePath }: { status: string; signaturePath: string | null }) {
    const { data: signedUrl } = useQuery({
        queryKey: ['signature-url', signaturePath],
        enabled: !!signaturePath,
        queryFn: async () => {
            if (!signaturePath) return null
            const r = await getSignatureSignedUrl({ storage_path: signaturePath })
            if (!r.success) return null
            return r.data.url
        },
    })

    if (status === 'APPROVED' && signedUrl) {
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={signedUrl} alt="signature" className="h-10 w-auto opacity-80" />
    }
    if (status === 'APPROVED') {
        return (
            <span className="border-2 border-success text-success text-xs px-2 py-0.5 rounded font-bold">
                승인
            </span>
        )
    }
    if (status === 'REJECTED') {
        return (
            <span className="border-2 border-danger text-danger text-xs px-2 py-0.5 rounded font-bold">
                반려
            </span>
        )
    }
    return null
}

function DecisionPanel({
    stepId,
    stepType,
    onDecided,
}: {
    stepId: number
    stepType: string
    onDecided: () => void
}) {
    const t = useT('approval')
    const [comment, setComment] = useState('')
    const [showComment, setShowComment] = useState(false)

    const decide = useMutation({
        mutationFn: async (decision: 'APPROVE' | 'REJECT') => {
            const r = await decideStep({ step_id: stepId, decision, comment: comment || null })
            if (!r.success) throw new Error(r.error.message)
            return r.data
        },
        onSuccess: () => {
            toast.success(t('decided', '처리되었습니다'))
            setComment('')
            setShowComment(false)
            onDecided()
        },
        onError: (e: Error) => toast.error(e.message),
    })

    return (
        <div className="rounded-md border bg-warning-soft/30 p-3 space-y-2">
            <p className="text-sm font-semibold inline-flex items-center gap-1">
                {t('your_turn', '본인 차례입니다')}{' '}
                <span className="badge-status badge-yellow text-[10px]">
                    {STEP_TYPE_LABEL[stepType] ?? stepType}
                </span>
            </p>
            {showComment && (
                <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t('comment_ph', '코멘트 (선택)')}
                    className="erp-select w-full text-sm min-h-[60px]"
                />
            )}
            <div className="flex justify-between items-center">
                <button
                    type="button"
                    onClick={() => setShowComment(!showComment)}
                    className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                >
                    <MessageSquare className="h-3 w-3" />
                    {showComment ? t('hide_comment', '코멘트 숨기기') : t('add_comment', '코멘트 추가')}
                </button>
                <div className="flex gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => decide.mutate('REJECT')}
                        disabled={decide.isPending}
                    >
                        <X /> {t('reject', '반려')}
                    </Button>
                    <Button
                        size="sm"
                        onClick={() => decide.mutate('APPROVE')}
                        disabled={decide.isPending}
                    >
                        <Check /> {t('approve', '결재')}
                    </Button>
                </div>
            </div>
        </div>
    )
}
