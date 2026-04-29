'use server'

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { revalidatePath } from 'next/cache'
import { runApprovalEffect } from '@/lib/approval-effects'
import { detailLinkFor } from '@/lib/approval-constants'
import type { Json } from '@solto/supabase'

const ALL_AUTHENTICATED = [
    'admin',
    'executive',
    'mk_order',
    'coach_order',
    'development',
    'shipping',
    'accounting',
    'vn_sales',
    'vn_pdt_mk',
    'vn_pdt_quality',
    'vn_design',
    'vn_finance',
    'mk_ny',
    'fulin',
]

interface StepInput {
    approver_user_id: string
    step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'
}

async function resolveDelegate(
    sb: ReturnType<typeof createServiceRoleClient>,
    userId: string,
): Promise<{ user_id: string; delegated_from: string | null }> {
    const today = new Date().toISOString().slice(0, 10)
    const { data } = await sb
        .from('approval_delegations')
        .select('delegate_id')
        .eq('delegator_id', userId)
        .eq('is_active', true)
        .lte('start_date', today)
        .gte('end_date', today)
        .limit(1)
        .maybeSingle()
    if (data) return { user_id: data.delegate_id, delegated_from: userId }
    return { user_id: userId, delegated_from: null }
}

async function notify(
    sb: ReturnType<typeof createServiceRoleClient>,
    userId: string,
    title: string,
    body: string,
    link: string,
    category: string,
    metadata?: Record<string, unknown>,
) {
    await sb.from('notifications').insert({
        user_id: userId,
        type: 'APPROVAL',
        category,
        title,
        body,
        link,
        metadata: (metadata ?? null) as Json | null,
    })
}

export const submitApproval = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'approval.submit' },
    async (
        input: {
            target_type: string
            target_id: string
            title: string
            summary?: string | null
            amount?: number | null
            currency?: string | null
            steps: StepInput[]
            metadata?: Record<string, unknown>
        },
        ctx,
    ) => {
        if (!input.steps || input.steps.length === 0) {
            throw new Error('At least one step required')
        }
        const hasApprove = input.steps.some((s) => s.step_type === 'APPROVE')
        if (!hasApprove) throw new Error('At least one APPROVE step required')

        const sb = createServiceRoleClient()

        const { data: existing } = await sb
            .from('approval_requests')
            .select('request_id, status')
            .eq('target_type', input.target_type)
            .eq('target_id', input.target_id)
            .maybeSingle()
        if (existing && existing.status === 'PENDING') {
            throw new Error('Approval already in progress for this target')
        }
        if (existing && existing.status === 'APPROVED') {
            throw new Error('This target was already approved')
        }
        if (existing) {
            await sb.from('approval_requests').delete().eq('request_id', existing.request_id)
        }

        const { data: req, error: e1 } = await sb
            .from('approval_requests')
            .insert({
                target_type: input.target_type,
                target_id: input.target_id,
                title: input.title,
                summary: input.summary ?? null,
                amount: input.amount ?? null,
                currency: input.currency ?? null,
                initiator_id: ctx.userId,
                current_step_no: 1,
                status: 'PENDING',
                metadata: (input.metadata ?? null) as Json | null,
            })
            .select()
            .single()
        if (e1) throw e1

        const stepRows = await Promise.all(
            input.steps.map(async (s, idx) => {
                const r = await resolveDelegate(sb, s.approver_user_id)
                return {
                    request_id: req.request_id,
                    step_no: idx + 1,
                    step_type: s.step_type,
                    approver_id: r.user_id,
                    delegated_from: r.delegated_from,
                    status: 'PENDING',
                }
            }),
        )

        const { error: e2 } = await sb.from('approval_steps').insert(stepRows)
        if (e2) {
            await sb.from('approval_requests').delete().eq('request_id', req.request_id)
            throw e2
        }

        const firstStep = stepRows[0]
        if (firstStep) {
            await notify(
                sb,
                firstStep.approver_id,
                `결재 요청: ${input.title}`,
                input.summary ?? '',
                `/approvals?request_id=${req.request_id}`,
                'approval_pending',
                { request_id: req.request_id, target_type: input.target_type },
            )
        }

        revalidatePath('/approvals')
        return req
    },
)

export const decideStep = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'approval.decide' },
    async (
        input: { step_id: number; decision: 'APPROVE' | 'REJECT'; comment?: string | null },
        ctx,
    ) => {
        const sb = createServiceRoleClient()

        const { data: step, error: e1 } = await sb
            .from('approval_steps')
            .select('*, approval_requests:request_id(*)')
            .eq('step_id', input.step_id)
            .single()
        if (e1) throw e1
        if (step.approver_id !== ctx.userId) throw new Error('Not your step')
        if (step.status !== 'PENDING') throw new Error('Step is not pending')

        const request = step.approval_requests as {
            request_id: number
            target_type: string
            target_id: string
            title: string
            initiator_id: string
            status: string
        }
        if (request.status !== 'PENDING') throw new Error('Request is not pending')

        const { data: sig } = await sb
            .from('user_signatures')
            .select('storage_path')
            .eq('user_id', ctx.userId)
            .eq('is_active', true)
            .maybeSingle()

        const decidedAt = new Date().toISOString()

        if (input.decision === 'REJECT') {
            await sb
                .from('approval_steps')
                .update({
                    status: 'REJECTED',
                    decided_at: decidedAt,
                    signature_path: sig?.storage_path ?? null,
                    comment: input.comment ?? null,
                })
                .eq('step_id', input.step_id)

            await sb
                .from('approval_steps')
                .update({ status: 'SKIPPED' })
                .eq('request_id', request.request_id)
                .eq('status', 'PENDING')

            await sb
                .from('approval_requests')
                .update({ status: 'REJECTED', finalized_at: decidedAt })
                .eq('request_id', request.request_id)

            await notify(
                sb,
                request.initiator_id,
                `결재 반려: ${request.title}`,
                input.comment ?? '',
                detailLinkFor(request.target_type, request.target_id),
                'approval_rejected',
                { request_id: request.request_id },
            )
            revalidatePath('/approvals')
            return { request_status: 'REJECTED' as const }
        }

        await sb
            .from('approval_steps')
            .update({
                status: 'APPROVED',
                decided_at: decidedAt,
                signature_path: sig?.storage_path ?? null,
                comment: input.comment ?? null,
            })
            .eq('step_id', input.step_id)

        const { data: allSteps } = await sb
            .from('approval_steps')
            .select('*')
            .eq('request_id', request.request_id)
            .order('step_no', { ascending: true })

        const remaining = (allSteps ?? []).filter(
            (s) => s.status === 'PENDING' && s.step_id !== input.step_id,
        )

        if (remaining.length === 0) {
            await sb
                .from('approval_requests')
                .update({ status: 'APPROVED', finalized_at: decidedAt })
                .eq('request_id', request.request_id)

            const result = await runApprovalEffect(request.target_type, {
                request_id: request.request_id,
                target_type: request.target_type as never,
                target_id: request.target_id,
                initiator_id: request.initiator_id,
            })
            if (!result.ok) {
                console.error('approval effect failed', request, result.reason)
            }

            await notify(
                sb,
                request.initiator_id,
                `결재 완료: ${request.title}`,
                '',
                detailLinkFor(request.target_type, request.target_id),
                'approval_completed',
                { request_id: request.request_id },
            )
            revalidatePath('/approvals')
            revalidatePath(detailLinkFor(request.target_type, request.target_id))
            return { request_status: 'APPROVED' as const }
        }

        const nextApprove = (allSteps ?? []).find(
            (s) => s.step_no > step.step_no && s.status === 'PENDING' && s.step_type !== 'REFERENCE',
        )
        if (nextApprove) {
            await sb
                .from('approval_requests')
                .update({ current_step_no: nextApprove.step_no })
                .eq('request_id', request.request_id)

            await notify(
                sb,
                nextApprove.approver_id,
                `결재 요청: ${request.title}`,
                '',
                `/approvals?request_id=${request.request_id}`,
                'approval_pending',
                { request_id: request.request_id, target_type: request.target_type },
            )
        }

        revalidatePath('/approvals')
        return { request_status: 'PENDING' as const }
    },
)

export const withdrawApproval = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'approval.withdraw' },
    async (input: { request_id: number }, ctx) => {
        const sb = createServiceRoleClient()
        const { data: req, error: e1 } = await sb
            .from('approval_requests')
            .select('*')
            .eq('request_id', input.request_id)
            .single()
        if (e1) throw e1
        if (req.initiator_id !== ctx.userId) throw new Error('Not your request')
        if (req.status !== 'PENDING') throw new Error('Only pending requests can be withdrawn')

        await sb
            .from('approval_steps')
            .update({ status: 'SKIPPED' })
            .eq('request_id', input.request_id)
            .eq('status', 'PENDING')

        const { data, error } = await sb
            .from('approval_requests')
            .update({ status: 'WITHDRAWN', finalized_at: new Date().toISOString() })
            .eq('request_id', input.request_id)
            .select()
            .single()
        if (error) throw error

        revalidatePath('/approvals')
        return data
    },
)

export const getMyPendingApprovals = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (input: { step_type?: 'APPROVE' | 'CONSULT' | 'REFERENCE' } = {}, ctx) => {
        const sb = await createServerSupabaseClient()
        let q = sb
            .from('approval_steps')
            .select(
                `*,
                 approval_requests!inner(
                   request_id, target_type, target_id, title, summary, amount, currency,
                   status, submitted_at,
                   initiator:initiator_id(id, display_name, email)
                 )`,
            )
            .eq('approver_id', ctx.userId)
            .eq('status', 'PENDING')
            .eq('approval_requests.status', 'PENDING')
            .order('step_id', { ascending: false })

        if (input.step_type) q = q.eq('step_type', input.step_type)

        const { data, error } = await q
        if (error) throw error

        const filtered = (data ?? []).filter(async (s: { request_id: number; step_no: number }) => {
            const { data: prev } = await sb
                .from('approval_steps')
                .select('status')
                .eq('request_id', s.request_id)
                .lt('step_no', s.step_no)
                .neq('step_type', 'REFERENCE')
            return (prev ?? []).every((p) => p.status === 'APPROVED' || p.status === 'SKIPPED')
        })
        return filtered
    },
)

export const getMyInitiatedApprovals = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (input: { status?: string } = {}, ctx) => {
        const sb = await createServerSupabaseClient()
        let q = sb
            .from('approval_requests')
            .select('*')
            .eq('initiator_id', ctx.userId)
            .order('submitted_at', { ascending: false })
            .limit(200)
        if (input.status) q = q.eq('status', input.status)
        const { data, error } = await q
        if (error) throw error
        return data ?? []
    },
)

export const getApprovalRequest = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (input: { request_id: number } | { target_type: string; target_id: string }, ctx) => {
        const sb = createServiceRoleClient()
        let q = sb
            .from('approval_requests')
            .select(
                `*,
                 initiator:user_profiles!approval_requests_initiator_id_fkey(id, display_name, email, avatar_url)`,
            )
        if ('request_id' in input) q = q.eq('request_id', input.request_id)
        else q = q.eq('target_type', input.target_type).eq('target_id', input.target_id)

        const { data: req, error: e1 } = await q.maybeSingle()
        if (e1) throw e1
        if (!req) return null

        const { data: steps } = await sb
            .from('approval_steps')
            .select(
                `*,
                 approver:user_profiles!approval_steps_approver_id_fkey(id, display_name, email, avatar_url, job_title)`,
            )
            .eq('request_id', req.request_id)
            .order('step_no', { ascending: true })

        const isInitiator = req.initiator_id === ctx.userId
        const isApprover = (steps ?? []).some((s) => s.approver_id === ctx.userId)
        const isAdmin = ctx.role === 'admin' || ctx.role === 'executive'
        if (!isInitiator && !isApprover && !isAdmin) return null

        return { request: req, steps: steps ?? [] }
    },
)
