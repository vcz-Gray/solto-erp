import 'server-only'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { ApprovalTargetType } from '@/lib/approval-constants'

type Supabase = ReturnType<typeof createServiceRoleClient>

interface EffectContext {
    request_id: number
    target_type: ApprovalTargetType
    target_id: string
    initiator_id: string
}

type EffectResult = { ok: true } | { ok: false; reason: string }

const HANDLERS: Partial<Record<ApprovalTargetType, (sb: Supabase, ctx: EffectContext) => Promise<EffectResult>>> = {
    STPO: async (sb, ctx) => {
        const today = new Date().toISOString().slice(0, 10)
        const { error } = await sb
            .from('production_orders')
            .update({ status: 'ISSUED', issued_date: today })
            .eq('po_id', ctx.target_id)
        return error ? { ok: false, reason: error.message } : { ok: true }
    },

    COMMERCIAL_INVOICE: async (sb, ctx) => {
        const { data: inv, error: e1 } = await sb
            .from('invoices')
            .update({ status: 'ISSUED' })
            .eq('invoice_id', ctx.target_id)
            .select('shipment_id, invoice_number')
            .single()
        if (e1) return { ok: false, reason: e1.message }

        if (inv?.shipment_id) {
            const { data: ship } = await sb
                .from('shipments')
                .select('actual_ship_date')
                .eq('shipment_id', inv.shipment_id)
                .single()
            const actual = ship?.actual_ship_date ?? new Date().toISOString().slice(0, 10)

            const { data: lines } = await sb
                .from('shipment_lines')
                .select('order_id')
                .eq('shipment_id', inv.shipment_id)
            const orderIds = Array.from(new Set((lines ?? []).map((r) => r.order_id)))
            if (orderIds.length > 0) {
                await sb
                    .from('sales_orders')
                    .update({
                        actual_ship_date: actual,
                        invoice_number: inv.invoice_number,
                    })
                    .in('order_id', orderIds)
            }
        }
        return { ok: true }
    },

    BS: async (sb, ctx) => {
        const today = new Date().toISOString().slice(0, 10)
        const { error } = await sb
            .from('buying_selling')
            .update({
                approval_status: 'APPROVED',
                approved_by: ctx.initiator_id,
                approved_date: today,
            })
            .eq('bs_id', Number(ctx.target_id))
        return error ? { ok: false, reason: error.message } : { ok: true }
    },

    BOOKING: async (sb, ctx) => {
        const { error } = await sb
            .from('shipments')
            .update({ status: 'BOOKED' })
            .eq('shipment_id', ctx.target_id)
        return error ? { ok: false, reason: error.message } : { ok: true }
    },

    DEBIT_NOTE: async (sb, ctx) => {
        const { error } = await sb
            .from('debit_notes')
            .update({ status: 'APPROVED' })
            .eq('debit_note_id', Number(ctx.target_id))
        return error ? { ok: false, reason: error.message } : { ok: true }
    },
}

export async function runApprovalEffect(
    targetType: string,
    ctx: EffectContext,
): Promise<EffectResult> {
    const handler = HANDLERS[targetType as ApprovalTargetType]
    if (!handler) return { ok: true }
    const sb = createServiceRoleClient()
    return await handler(sb, ctx)
}
