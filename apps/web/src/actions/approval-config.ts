'use server'

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { revalidatePath } from 'next/cache'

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

export const searchOrgUsers = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (input: { q?: string; department_id?: string | null } = {}) => {
        const sb = await createServerSupabaseClient()
        let q = sb
            .from('user_profiles')
            .select(
                `id, email, display_name, avatar_url, job_title, department_id, role, location,
                 departments:department_id(id, name, name_en, location)`,
            )
            .eq('is_active', true)
            .order('display_name', { ascending: true })
            .limit(200)

        if (input.q) {
            const term = `%${input.q}%`
            q = q.or(`display_name.ilike.${term},email.ilike.${term},job_title.ilike.${term}`)
        }
        if (input.department_id) q = q.eq('department_id', input.department_id)

        const { data, error } = await q
        if (error) throw error
        return data ?? []
    },
)

export const listDepartments = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async () => {
        const sb = await createServerSupabaseClient()
        const { data, error } = await sb
            .from('departments')
            .select('id, name, name_en, parent_id, location, sort_order')
            .eq('is_active', true)
            .order('sort_order', { ascending: true })
        if (error) throw error
        return data ?? []
    },
)

interface LineStepInput {
    step_no: number
    step_type: 'APPROVE' | 'CONSULT' | 'REFERENCE'
    approver_user_id: string
}

export const listMyApprovalLines = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (input: { target_type?: string } = {}, ctx) => {
        const sb = await createServerSupabaseClient()
        let q = sb
            .from('approval_lines')
            .select(
                `line_id, name, target_type, scope, owner_id, created_at,
                 steps:approval_line_steps(step_no, step_type, approver_user_id)`,
            )
            .is('deleted_at', null)
            .or(`scope.eq.GLOBAL,owner_id.eq.${ctx.userId}`)
            .order('scope', { ascending: false })
            .order('created_at', { ascending: false })

        if (input.target_type) {
            q = q.or(`target_type.is.null,target_type.eq.${input.target_type}`)
        }

        const { data, error } = await q
        if (error) throw error
        return data ?? []
    },
)

export const savePersonalApprovalLine = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'approval_line.save' },
    async (
        input: {
            line_id?: number
            name: string
            target_type?: string | null
            steps: LineStepInput[]
        },
        ctx,
    ) => {
        if (!input.steps?.length) throw new Error('At least one step required')
        const sb = createServiceRoleClient()

        let lineId: number
        if (input.line_id) {
            const { data: existing, error: e1 } = await sb
                .from('approval_lines')
                .select('owner_id')
                .eq('line_id', input.line_id)
                .single()
            if (e1) throw e1
            if (existing.owner_id !== ctx.userId) throw new Error('Not your line')

            await sb
                .from('approval_lines')
                .update({ name: input.name, target_type: input.target_type ?? null })
                .eq('line_id', input.line_id)
            await sb.from('approval_line_steps').delete().eq('line_id', input.line_id)
            lineId = input.line_id
        } else {
            const { data, error } = await sb
                .from('approval_lines')
                .insert({
                    name: input.name,
                    target_type: input.target_type ?? null,
                    scope: 'PERSONAL',
                    owner_id: ctx.userId,
                })
                .select('line_id')
                .single()
            if (error) throw error
            lineId = data.line_id
        }

        const { error: e2 } = await sb.from('approval_line_steps').insert(
            input.steps.map((s) => ({
                line_id: lineId,
                step_no: s.step_no,
                step_type: s.step_type,
                approver_user_id: s.approver_user_id,
            })),
        )
        if (e2) throw e2

        revalidatePath('/profile')
        return { line_id: lineId }
    },
)

export const deletePersonalApprovalLine = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'approval_line.delete' },
    async (input: { line_id: number }, ctx) => {
        const sb = createServiceRoleClient()
        const { data: existing, error: e1 } = await sb
            .from('approval_lines')
            .select('owner_id')
            .eq('line_id', input.line_id)
            .single()
        if (e1) throw e1
        if (existing.owner_id !== ctx.userId) throw new Error('Not your line')

        await sb
            .from('approval_lines')
            .update({ deleted_at: new Date().toISOString() })
            .eq('line_id', input.line_id)
        revalidatePath('/profile')
        return { ok: true }
    },
)

export const saveGlobalApprovalLine = createAction(
    { requiredRoles: ['admin'], auditAction: 'approval_line.save_global' },
    async (input: {
        line_id?: number
        name: string
        target_type?: string | null
        steps: LineStepInput[]
    }) => {
        if (!input.steps?.length) throw new Error('At least one step required')
        const sb = createServiceRoleClient()

        let lineId: number
        if (input.line_id) {
            await sb
                .from('approval_lines')
                .update({ name: input.name, target_type: input.target_type ?? null })
                .eq('line_id', input.line_id)
                .eq('scope', 'GLOBAL')
            await sb.from('approval_line_steps').delete().eq('line_id', input.line_id)
            lineId = input.line_id
        } else {
            const { data, error } = await sb
                .from('approval_lines')
                .insert({
                    name: input.name,
                    target_type: input.target_type ?? null,
                    scope: 'GLOBAL',
                    owner_id: null,
                })
                .select('line_id')
                .single()
            if (error) throw error
            lineId = data.line_id
        }

        const { error: e2 } = await sb.from('approval_line_steps').insert(
            input.steps.map((s) => ({
                line_id: lineId,
                step_no: s.step_no,
                step_type: s.step_type,
                approver_user_id: s.approver_user_id,
            })),
        )
        if (e2) throw e2

        revalidatePath('/admin/approval-lines')
        return { line_id: lineId }
    },
)

export const uploadUserSignature = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'signature.upload' },
    async (input: { storage_path: string }, ctx) => {
        const sb = createServiceRoleClient()
        await sb
            .from('user_signatures')
            .update({ is_active: false })
            .eq('user_id', ctx.userId)
            .eq('is_active', true)
        const { data, error } = await sb
            .from('user_signatures')
            .insert({ user_id: ctx.userId, storage_path: input.storage_path, is_active: true })
            .select()
            .single()
        if (error) throw error
        revalidatePath('/profile')
        return data
    },
)

export const getMySignature = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (_input: Record<string, never> = {}, ctx) => {
        const sb = await createServerSupabaseClient()
        const { data, error } = await sb
            .from('user_signatures')
            .select('*')
            .eq('user_id', ctx.userId)
            .eq('is_active', true)
            .maybeSingle()
        if (error) throw error
        if (!data) return null
        const { data: signed } = await sb.storage
            .from('signatures')
            .createSignedUrl(data.storage_path, 3600)
        return { ...data, signed_url: signed?.signedUrl ?? null }
    },
)

export const getSignatureSignedUrl = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (input: { storage_path: string }) => {
        const sb = await createServerSupabaseClient()
        const { data, error } = await sb.storage
            .from('signatures')
            .createSignedUrl(input.storage_path, 3600)
        if (error) throw error
        return { url: data.signedUrl }
    },
)

export const listMyDelegations = createAction(
    { requiredRoles: ALL_AUTHENTICATED },
    async (_input: Record<string, never> = {}, ctx) => {
        const sb = await createServerSupabaseClient()
        const { data, error } = await sb
            .from('approval_delegations')
            .select(
                '*, delegate:user_profiles!approval_delegations_delegate_id_fkey(id, display_name, email, job_title)',
            )
            .eq('delegator_id', ctx.userId)
            .order('start_date', { ascending: false })
        if (error) throw error
        return data ?? []
    },
)

export const setDelegation = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'delegation.set' },
    async (
        input: {
            delegation_id?: number
            delegate_id: string
            start_date: string
            end_date: string
            reason?: string | null
        },
        ctx,
    ) => {
        if (input.delegate_id === ctx.userId) {
            throw new Error('Cannot delegate to yourself')
        }
        const sb = createServiceRoleClient()
        if (input.delegation_id) {
            const { data, error } = await sb
                .from('approval_delegations')
                .update({
                    delegate_id: input.delegate_id,
                    start_date: input.start_date,
                    end_date: input.end_date,
                    reason: input.reason ?? null,
                    is_active: true,
                })
                .eq('delegation_id', input.delegation_id)
                .eq('delegator_id', ctx.userId)
                .select()
                .single()
            if (error) throw error
            return data
        }
        const { data, error } = await sb
            .from('approval_delegations')
            .insert({
                delegator_id: ctx.userId,
                delegate_id: input.delegate_id,
                start_date: input.start_date,
                end_date: input.end_date,
                reason: input.reason ?? null,
                is_active: true,
            })
            .select()
            .single()
        if (error) throw error
        revalidatePath('/profile')
        return data
    },
)

export const cancelDelegation = createAction(
    { requiredRoles: ALL_AUTHENTICATED, auditAction: 'delegation.cancel' },
    async (input: { delegation_id: number }, ctx) => {
        const sb = createServiceRoleClient()
        const { error } = await sb
            .from('approval_delegations')
            .update({ is_active: false })
            .eq('delegation_id', input.delegation_id)
            .eq('delegator_id', ctx.userId)
        if (error) throw error
        revalidatePath('/profile')
        return { ok: true }
    },
)
