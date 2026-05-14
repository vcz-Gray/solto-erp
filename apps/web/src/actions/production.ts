'use server'

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { revalidatePath } from 'next/cache'

const READ_ROLES = ['admin', 'executive', 'mk_order', 'coach_order', 'vn_pdt_mk', 'vn_sales', 'shipping']
const WRITE_ROLES = ['admin', 'mk_order', 'coach_order']

export const getProductionOrders = createAction(
  { requiredRoles: READ_ROLES },
  async (input: {
    status?: string
    factory_id?: string
    item_id?: string
    q?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('production_orders')
      .select(
        `*,
         items:item_id(item_id, common_name, thickness_mm, backing_type, full_width_cm),
         color_variants:color_id(color_id, color_name_en),
         business_partners:factory_id(bp_id, legal_name, kr_display_name)`
      )
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (input.status) query = query.eq('status', input.status)
    if (input.factory_id) query = query.eq('factory_id', input.factory_id)
    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.q) query = query.ilike('po_id', `%${input.q}%`)

    const { data, error } = await query.limit(500)
    if (error) throw error
    return data ?? []
  }
)

export const getProductionOrderDetail = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { po_id: string }) => {
    const supabase = await createServerSupabaseClient()

    const { data: order, error: e1 } = await supabase
      .from('production_orders')
      .select(
        `*,
         items:item_id(item_id, common_name, thickness_mm, backing_type, full_width_cm, cutable_width_cm),
         color_variants:color_id(color_id, color_name_en),
         business_partners:factory_id(bp_id, legal_name, kr_display_name, country)`
      )
      .eq('po_id', input.po_id)
      .is('deleted_at', null)
      .maybeSingle()
    if (e1) throw e1
    if (!order) throw new Error('STPO not found')

    const { data: lots } = await supabase
      .from('production_lots')
      .select('*')
      .eq('production_order_id', input.po_id)
      .order('lot_id', { ascending: true })

    const { data: lines } = await supabase
      .from('production_order_lines')
      .select(
        `*,
         items:item_id(item_id, common_name, thickness_mm, full_width_cm, cutable_width_cm, backing_type, hs_code),
         color_variants:color_id(color_id, color_name_en)`,
      )
      .eq('po_id', input.po_id)
      .order('group_no', { ascending: true })
      .order('line_no', { ascending: true })

    const { data: remarks } = await supabase
      .from('production_order_remarks')
      .select('*')
      .eq('po_id', input.po_id)
      .order('seq', { ascending: true })

    let originalOrder = null
    if (order.order_id) {
      const { data: so } = await supabase
        .from('sales_orders')
        .select('order_id, po_number, sp_id, brand, season, order_qty_m, confirmed_xmill')
        .eq('order_id', order.order_id)
        .maybeSingle()
      originalOrder = so
    }

    return { order, lines: lines ?? [], remarks: remarks ?? [], lots: lots ?? [], originalOrder }
  }
)

export const getItemRemarksDefaults = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { item_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('items')
      .select('common_name, thickness_mm, full_width_cm, cutable_width_cm, backing_type, composition')
      .eq('item_id', input.item_id)
      .maybeSingle()
    if (error) throw error
    if (!data) return []
    const remarks: Array<{ seq: number; text: string; is_warning: boolean }> = []
    if (data.cutable_width_cm || data.full_width_cm) {
      remarks.push({
        seq: 1,
        text: `Cuttable / Full width : ${data.cutable_width_cm ?? '-'}cm / ${data.full_width_cm ?? '-'}cm`,
        is_warning: false,
      })
    }
    if (data.thickness_mm) {
      remarks.push({ seq: 2, text: `Thickness : ${data.thickness_mm}mm`, is_warning: false })
    }
    if (data.backing_type) {
      remarks.push({
        seq: 4,
        text: `Backing : ${data.backing_type}${data.composition ? ` (${data.composition})` : ''}`,
        is_warning: false,
      })
    }
    return remarks
  },
)

export const getOrdersAvailableForStpo = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { factory_id?: string; brand?: string; q?: string }) => {
    const supabase = createServiceRoleClient()

    const { data: existingPos } = await supabase
      .from('production_orders')
      .select('order_id')
      .is('deleted_at', null)
      .not('order_id', 'is', null)
    const usedOrderIds = new Set(
      (existingPos ?? []).map((r) => r.order_id).filter((id): id is string => !!id),
    )

    let query = supabase
      .from('sales_orders')
      .select(
        `order_id, po_number, brand, season, item_id, color_id, factory_id, sp_id,
         order_qty_m, buying_price, buying_currency, confirmed_xmill,
         items:item_id(item_id, common_name, thickness_mm),
         color_variants:color_id(color_id, color_name_en),
         business_partners:factory_id(bp_id, kr_display_name)`,
      )
      .is('deleted_at', null)
      .not('factory_id', 'is', null)
      .order('confirmed_xmill', { ascending: true, nullsFirst: false })
      .limit(500)

    if (input.factory_id) query = query.eq('factory_id', input.factory_id)
    if (input.brand) query = query.eq('brand', input.brand)
    if (input.q) query = query.or(`po_number.ilike.%${input.q}%,order_id.ilike.%${input.q}%`)

    const { data, error } = await query
    if (error) throw error
    return (data ?? []).filter((r) => !usedOrderIds.has(r.order_id))
  },
)

export const getMlForItemColor = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { item_id: string; color_id: string; factory_id?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('ml_inventory')
      .select('*')
      .eq('item_id', input.item_id)
      .eq('color_id', input.color_id)
      .eq('status', 'ACTIVE')
      .gt('remaining_qty_m', 0)
    if (input.factory_id) query = query.eq('factory_id', input.factory_id)
    const { data, error } = await query
    if (error) throw error
    const totalAvailable = (data ?? []).reduce(
      (s, r) => s + Number(r.remaining_qty_m ?? 0),
      0,
    )
    return { rows: data ?? [], totalAvailable }
  },
)

export interface StpoLineInput {
  color_id: string
  qty_m: number
  stock_qty_m?: number
  /** 발주 소스 sales_order — D02 워크플로 상태 전이용 (NULL 가능) */
  order_id?: string | null
}

export interface StpoGroupInput {
  description_category?: string | null
  item_id: string
  unit_price?: number | null
  unit_price_term_code?: string | null
  currency?: string | null
  lines: StpoLineInput[]
}

export interface StpoRemarkInput {
  seq: number
  text: string
  is_warning?: boolean
}

export interface CreateStpoInput {
  factory_id: string
  attn_override?: string | null
  season?: string | null
  delivery_to?: string | null
  payment_terms_code?: string | null
  packing_note?: string | null
  color_std_note?: string | null
  non_phthalate?: boolean
  groups: StpoGroupInput[]
  remarks?: StpoRemarkInput[]
  source_order_ids?: string[] | null
}

export const createProductionOrder = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'stpo.create' },
  async (input: CreateStpoInput, ctx) => {
    if (!input.groups || input.groups.length === 0) throw new Error('At least one group required')
    const supabase = createServiceRoleClient()

    const { data: stpoRpc, error: rpcErr } = await supabase.rpc('generate_stpo_number')
    if (rpcErr) throw rpcErr
    const po_id = stpoRpc as unknown as string

    const { error: e1 } = await supabase.from('production_orders').insert({
      po_id,
      factory_id: input.factory_id,
      attn_override: input.attn_override ?? null,
      season: input.season ?? null,
      delivery_to: input.delivery_to ?? null,
      payment_terms_code: input.payment_terms_code ?? null,
      packing_note: input.packing_note ?? null,
      color_std_note: input.color_std_note ?? null,
      non_phthalate: input.non_phthalate ?? true,
      status: 'DRAFT',
      issued_by: ctx.userId === 'anonymous' ? null : ctx.userId,
    })
    if (e1) throw e1

    const linesPayload: Array<{
      po_id: string
      group_no: number
      description_category: string | null
      item_id: string
      color_id: string
      qty_m: number
      stock_qty_m: number
      unit_price: number | null
      unit_price_term_code: string
      currency: string
      line_no: number
      order_id?: string
    }> = []

    input.groups.forEach((g, gIdx) => {
      g.lines.forEach((l, lIdx) => {
        linesPayload.push({
          po_id,
          group_no: gIdx + 1,
          description_category: g.description_category ?? null,
          item_id: g.item_id,
          color_id: l.color_id,
          qty_m: l.qty_m,
          stock_qty_m: l.stock_qty_m ?? 0,
          unit_price: g.unit_price ?? null,
          unit_price_term_code: g.unit_price_term_code ?? 'FOB',
          currency: g.currency ?? 'USD',
          line_no: lIdx + 1,
          // D02 워크플로 상태 전이용 sales_order 링크
          ...(l.order_id ? { order_id: l.order_id } : {}),
        })
      })
    })

    const { error: e2 } = await supabase.from('production_order_lines').insert(linesPayload)
    if (e2) {
      await supabase.from('production_orders').delete().eq('po_id', po_id)
      throw e2
    }

    if (input.remarks?.length) {
      const { error: e3 } = await supabase.from('production_order_remarks').insert(
        input.remarks.map((r) => ({
          po_id,
          seq: r.seq,
          text: r.text,
          is_warning: r.is_warning ?? false,
        })),
      )
      if (e3) {
        await supabase.from('production_order_lines').delete().eq('po_id', po_id)
        await supabase.from('production_orders').delete().eq('po_id', po_id)
        throw e3
      }
    }

    revalidatePath('/production/stpo')
    return { po_id }
  },
)

export const issueProductionOrder = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'stpo.issue' },
  async (input: { po_id: string }, ctx) => {
    const supabase = await createServerSupabaseClient()
    const today = new Date().toISOString().slice(0, 10)
    const { data, error } = await supabase
      .from('production_orders')
      .update({
        status: 'ISSUED',
        issued_date: today,
        issued_by: ctx.userId === 'anonymous' ? null : ctx.userId,
      })
      .eq('po_id', input.po_id)
      .select()
      .single()
    if (error) throw error

    // D02 E06 STPO_ISSUED — 연결된 sales_orders: CONFIRMED → IN_PRODUCTION
    const { data: lines } = await supabase
      .from('production_order_lines')
      .select('order_id')
      .eq('po_id', input.po_id)
    const orderIds = Array.from(
      new Set(
        ((lines ?? []) as Array<{ order_id?: string | null }>)
          .map((l) => l.order_id)
          .filter((id): id is string => !!id),
      ),
    )
    if (orderIds.length > 0) {
      await supabase
        .from('sales_orders')
        .update({ status: 'IN_PRODUCTION', updated_at: new Date().toISOString() })
        .in('order_id', orderIds)
        .eq('status', 'CONFIRMED')
    }

    revalidatePath(`/production/stpo/${input.po_id}`)
    revalidatePath('/production/stpo')
    revalidatePath('/weekly')
    return data
  },
)

export const updateProductionOrderStatus = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'stpo.status' },
  async (input: {
    po_id: string
    status: 'IN_PRODUCTION' | 'COMPLETED' | 'CANCELLED'
  }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('production_orders')
      .update({ status: input.status })
      .eq('po_id', input.po_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/production/stpo/${input.po_id}`)
    revalidatePath('/production/stpo')
    return data
  },
)

export const updateProductionOrder = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'stpo.update' },
  async (input: {
    po_id: string
    total_qty_m?: number
    stock_qty_m?: number
    remarks?: string | null
    approval_chain?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const { data: existing, error: e1 } = await supabase
      .from('production_orders')
      .select('status')
      .eq('po_id', input.po_id)
      .single()
    if (e1) throw e1
    if (existing.status !== 'DRAFT') {
      throw new Error('Only DRAFT STPO can be edited')
    }

    const patch: Record<string, unknown> = {}
    if (input.total_qty_m != null) patch.total_qty_m = input.total_qty_m
    if (input.stock_qty_m != null) patch.stock_qty_m = input.stock_qty_m
    if (input.remarks !== undefined) patch.remarks = input.remarks
    if (input.approval_chain !== undefined) patch.approval_chain = input.approval_chain

    const { data, error } = await supabase
      .from('production_orders')
      .update(patch)
      .eq('po_id', input.po_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/production/stpo/${input.po_id}`)
    return data
  },
)

export const addProductionLot = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'lot.add' },
  async (input: {
    production_order_id: string
    lot_number: string
    qty_m: number
  }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('production_lots')
      .insert({
        production_order_id: input.production_order_id,
        lot_number: input.lot_number,
        qty_m: input.qty_m,
        status: 'PLANNED',
      })
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/production/stpo/${input.production_order_id}`)
    return data
  },
)

export const updateProductionLot = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'lot.update' },
  async (input: {
    lot_id: number
    status?: string
    process_status?: string | null
    post_processing_date?: string | null
    completed_date?: string | null
    qty_m?: number
  }) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, unknown> = {}
    if (input.status) patch.status = input.status
    if (input.process_status !== undefined) patch.process_status = input.process_status
    if (input.post_processing_date !== undefined)
      patch.post_processing_date = input.post_processing_date
    if (input.completed_date !== undefined) patch.completed_date = input.completed_date
    if (input.qty_m != null) patch.qty_m = input.qty_m

    const { data, error } = await supabase
      .from('production_lots')
      .update(patch)
      .eq('lot_id', input.lot_id)
      .select()
      .single()
    if (error) throw error
    return data
  },
)

export const getFactoriesForSelect = createAction(
  { requiredRoles: READ_ROLES },
  async (_input: Record<string, never> = {}) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('business_partners')
      .select('bp_id, legal_name, kr_display_name, country')
      .eq('bp_type', 'FACTORY')
      .is('deleted_at', null)
      .order('kr_display_name')
    if (error) throw error
    return data ?? []
  },
)

const STPO_BUCKET = 'stpo-pdfs'
const LEGAL_REMARK_TEMPLATE =
  'QUALITY OF THE GOODS MUST BE OF USUAL STANDARD AND SIZE AND SAME AS SAMPLE SUBMITTED OR CONFIRMED. IF NOT, BUYERS HAVE THE OPTION TO CANCEL ABOVE PURCHASING ITEM(S).'

export const renderStpoPdfAction = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'stpo.render_pdf' },
  async (input: { po_id: string }) => {
    const supabase = createServiceRoleClient()

    const { data: order, error: e1 } = await supabase
      .from('production_orders')
      .select(
        `*,
         factory:business_partners!production_orders_factory_id_fkey(legal_name, kr_display_name, contact_name)`,
      )
      .eq('po_id', input.po_id)
      .single()
    if (e1) throw e1

    const { data: lines } = await supabase
      .from('production_order_lines')
      .select(
        `*,
         items:item_id(common_name, full_width_cm, cutable_width_cm, thickness_mm),
         color_variants:color_id(color_name_en)`,
      )
      .eq('po_id', input.po_id)
      .order('group_no')
      .order('line_no')

    const { data: remarks } = await supabase
      .from('production_order_remarks')
      .select('*')
      .eq('po_id', input.po_id)
      .order('seq')

    const { data: entity } = await supabase
      .from('solto_entities')
      .select('*')
      .eq('entity_type', 'KR_LEGAL')
      .limit(1)
      .maybeSingle()

    const { data: approvalReq } = await supabase
      .from('approval_requests')
      .select('request_id, status')
      .eq('target_type', 'STPO')
      .eq('target_id', input.po_id)
      .maybeSingle()

    type StepWithUser = {
      step_no: number
      status: string
      decided_at: string | null
      signature_path: string | null
      approver: { display_name: string | null; email: string } | null
    }
    let steps: StepWithUser[] = []
    if (approvalReq) {
      const { data: stepRows } = await supabase
        .from('approval_steps')
        .select(
          `step_no, status, decided_at, signature_path,
           approver:approver_id(display_name, email)`,
        )
        .eq('request_id', approvalReq.request_id)
        .order('step_no')
      steps = (stepRows ?? []) as unknown as StepWithUser[]
    }

    const approvalCells = await Promise.all(
      ['담당', '과장', '이사', '이사'].map(async (label, idx) => {
        const step = steps[idx]
        let signatureUrl: string | null = null
        if (step?.signature_path) {
          const { data: signed } = await supabase.storage
            .from('signatures')
            .createSignedUrl(step.signature_path, 3600)
          signatureUrl = signed?.signedUrl ?? null
        }
        return {
          label,
          name: step?.approver?.display_name ?? null,
          decided_at: step?.decided_at ?? null,
          signature_url: signatureUrl,
        }
      }),
    )

    const groupMap: Record<number, typeof lines> = {}
    for (const ln of lines ?? []) {
      ;(groupMap[ln.group_no] ||= []).push(ln)
    }

    const groups = Object.entries(groupMap).map(([_gNo, gLines]) => {
      const first = gLines![0]!
      const itemMeta = first.items as
        | { common_name?: string; full_width_cm?: number | null; cutable_width_cm?: number | null; thickness_mm?: number | null }
        | null
      const widthThickness = itemMeta?.thickness_mm
        ? `${itemMeta.full_width_cm ?? ''}cm / ${itemMeta.thickness_mm}mm`
        : null
      return {
        description_category: first.description_category ?? '',
        item_name: itemMeta?.common_name ?? first.item_id,
        embossing_season: order.season,
        width_thickness: widthThickness,
        unit_price_term: first.unit_price_term_code ?? 'FOB',
        currency: first.currency ?? 'USD',
        lines: gLines!.map((l) => ({
          color: (l.color_variants as { color_name_en?: string } | null)?.color_name_en ?? l.color_id,
          qty_m: Number(l.qty_m),
          unit_price: Number(l.unit_price ?? 0),
          line_amount: Number(l.line_amount ?? Number(l.qty_m) * Number(l.unit_price ?? 0)),
        })),
      }
    })

    const totalQty = (lines ?? []).reduce((s, l) => s + Number(l.qty_m), 0)
    const totalAmount = (lines ?? []).reduce(
      (s, l) => s + Number(l.line_amount ?? Number(l.qty_m) * Number(l.unit_price ?? 0)),
      0,
    )
    const currency = lines?.[0]?.currency ?? 'USD'

    let issuerSignatureUrl: string | null = null
    if (entity?.signature_image_path) {
      const { data: signed } = await supabase.storage
        .from('signatures')
        .createSignedUrl(entity.signature_image_path, 3600)
      issuerSignatureUrl = signed?.signedUrl ?? null
    }

    const factory = order.factory as { legal_name?: string; kr_display_name?: string | null; contact_name?: string | null } | null

    const { renderStpoPdf } = await import('@/lib/pdf/render')
    const buffer = await renderStpoPdf({
      po_no: order.po_id,
      date: order.issued_date ?? order.created_at?.slice(0, 10) ?? '',
      entity: {
        name: entity?.legal_name ?? 'SOLTO INDUSTRIES CO., LTD.',
        address: entity?.address ?? '',
        tel: '82-2-2658-2042',
        fax: '02-2658-3717',
        email: 'michael@solto.biz',
      },
      to: {
        legal_name: factory?.legal_name ?? factory?.kr_display_name ?? order.factory_id,
        attn: order.attn_override ?? factory?.contact_name ?? '',
      },
      approvals: approvalCells,
      groups,
      total_qty_m: totalQty,
      total_amount: totalAmount,
      currency,
      delivery_to: order.delivery_to ?? '',
      packing: order.packing_note || 'STANDARD EXPORT PACKING',
      payment_terms: order.payment_terms_code ?? 'T/T',
      remarks: (remarks ?? []).map((r) => ({
        seq: r.seq,
        text: r.text,
        is_warning: !!r.is_warning,
      })),
      color_std_note: order.color_std_note,
      non_phthalate: !!order.non_phthalate,
      legal_remark: LEGAL_REMARK_TEMPLATE,
      issuer_signature_url: issuerSignatureUrl,
    })

    const path = `${order.po_id}.pdf`
    const { error: upErr } = await supabase.storage
      .from(STPO_BUCKET)
      .upload(path, buffer, { contentType: 'application/pdf', upsert: true })
    if (upErr) throw new Error(`PDF upload failed: ${upErr.message}`)

    await supabase
      .from('production_orders')
      .update({ pdf_storage_path: path })
      .eq('po_id', input.po_id)

    return { storage_path: path }
  },
)

export const getStpoPdfUrl = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { po_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data: order } = await supabase
      .from('production_orders')
      .select('pdf_storage_path')
      .eq('po_id', input.po_id)
      .single()
    if (!order?.pdf_storage_path) throw new Error('PDF not yet generated')
    const { data, error } = await supabase.storage
      .from(STPO_BUCKET)
      .createSignedUrl(order.pdf_storage_path, 3600)
    if (error) throw error
    return { url: data.signedUrl }
  },
)
