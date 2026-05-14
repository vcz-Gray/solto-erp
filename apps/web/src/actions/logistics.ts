'use server'

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { revalidatePath } from 'next/cache'

const READ_ROLES = [
  'admin',
  'executive',
  'shipping',
  'vn_sales',
  'vn_pdt_mk',
  'mk_order',
  'coach_order',
  'accounting',
]
const WRITE_ROLES = ['admin', 'shipping', 'vn_sales']

const SHIP_KANBAN_STAGES = [
  'BOOKING_REQUESTED',
  'BOOKED',
  'PACKED',
  'SHIPPED',
  'IN_TRANSIT',
  'DELIVERED',
] as const

export const getShipments = createAction(
  { requiredRoles: READ_ROLES },
  async (input: {
    status?: string
    brand?: string
    sp_id?: string
    ship_mode?: string
    etd_from?: string
    etd_to?: string
    q?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('shipments')
      .select(
        `*,
         shipment_lines(line_id, item_id, color_id, qty_m, rolls, unit_price, total_amount),
         sp:business_partners!shipments_sp_id_fkey(bp_id, kr_display_name, legal_name, country),
         forwarder:business_partners!shipments_forwarder_id_fkey(bp_id, kr_display_name, legal_name),
         entity:solto_entities!shipments_entity_id_fkey(entity_id, legal_name)`,
      )
      .is('deleted_at', null)
      .order('etd', { ascending: true, nullsFirst: false })

    if (input.status) query = query.eq('status', input.status)
    if (input.brand) query = query.eq('brand', input.brand)
    if (input.sp_id) query = query.eq('sp_id', input.sp_id)
    if (input.ship_mode) query = query.eq('ship_mode', input.ship_mode)
    if (input.etd_from) query = query.gte('etd', input.etd_from)
    if (input.etd_to) query = query.lte('etd', input.etd_to)
    if (input.q) query = query.ilike('shipment_id', `%${input.q}%`)

    const { data, error } = await query.limit(500)
    if (error) throw error
    return data ?? []
  },
)

export const getShipmentDetail = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { shipment_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data: shipment, error: e1 } = await supabase
      .from('shipments')
      .select(
        `*,
         sp:business_partners!shipments_sp_id_fkey(bp_id, kr_display_name, legal_name, country),
         account_bp:business_partners!shipments_account_bp_id_fkey(bp_id, kr_display_name, legal_name, country),
         forwarder:business_partners!shipments_forwarder_id_fkey(bp_id, kr_display_name, legal_name),
         entity:solto_entities!shipments_entity_id_fkey(entity_id, legal_name)`,
      )
      .eq('shipment_id', input.shipment_id)
      .is('deleted_at', null)
      .maybeSingle()
    if (e1) throw e1
    if (!shipment) throw new Error('Shipment not found')

    const { data: lines } = await supabase
      .from('shipment_lines')
      .select(
        `*,
         items:item_id(item_id, common_name, thickness_mm),
         color_variants:color_id(color_id, color_name_en),
         sales_orders:order_id(order_id, po_number, brand, season)`,
      )
      .eq('shipment_id', input.shipment_id)
      .order('line_id', { ascending: true })

    return { shipment, lines: lines ?? [] }
  },
)

export const getShippableSalesOrders = createAction(
  { requiredRoles: WRITE_ROLES },
  async (input: { sp_id?: string; brand?: string }) => {
    const supabase = createServiceRoleClient()

    const { data: shipped } = await supabase
      .from('shipment_lines')
      .select('order_id, qty_m')
    const shippedByOrder = new Map<string, number>()
    for (const r of shipped ?? []) {
      shippedByOrder.set(
        r.order_id,
        (shippedByOrder.get(r.order_id) ?? 0) + Number(r.qty_m ?? 0),
      )
    }

    let query = supabase
      .from('sales_orders')
      .select(
        `order_id, po_number, brand, season, sp_id, item_id, color_id,
         order_qty_m, ship_mode, ship_to_country, ship_to_destination,
         confirmed_xmill, status,
         items:item_id(item_id, common_name, thickness_mm, m_per_roll, kg_per_roll),
         color_variants:color_id(color_id, color_name_en),
         sp:sp_id(bp_id, kr_display_name, country)`,
      )
      .is('deleted_at', null)
      .limit(500)

    if (input.sp_id) query = query.eq('sp_id', input.sp_id)
    if (input.brand) query = query.eq('brand', input.brand)

    const { data, error } = await query
    if (error) throw error
    return (data ?? [])
      .map((r) => {
        const total = Number(r.order_qty_m ?? 0)
        const used = shippedByOrder.get(r.order_id) ?? 0
        return { ...r, remaining_qty_m: Math.max(0, total - used) }
      })
      .filter((r) => r.remaining_qty_m > 0)
  },
)

export const getShippingScheduleFor = createAction(
  { requiredRoles: READ_ROLES },
  async (input: { bp_id: string; destination?: string; ship_mode?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('shipping_schedules')
      .select(
        `*,
         forwarder:forwarder_id(bp_id, kr_display_name, legal_name)`,
      )
      .eq('bp_id', input.bp_id)
    if (input.destination) query = query.eq('destination', input.destination)
    if (input.ship_mode) query = query.eq('ship_mode', input.ship_mode)
    const { data, error } = await query
    if (error) throw error
    return data ?? []
  },
)

export const getForwardersForSelect = createAction(
  { requiredRoles: READ_ROLES },
  async (_input: Record<string, never> = {}) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('business_partners')
      .select('bp_id, legal_name, kr_display_name, country')
      .eq('bp_type', 'FORWARDER')
      .is('deleted_at', null)
      .order('kr_display_name')
    if (error) throw error
    return data ?? []
  },
)

export const getEntitiesForSelect = createAction(
  { requiredRoles: READ_ROLES },
  async (_input: Record<string, never> = {}) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('solto_entities')
      .select('entity_id, legal_name, country')
      .order('legal_name')
    if (error) throw error
    return data ?? []
  },
)

const DAY_NAME_TO_INDEX: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
}

function nextWeekdayIso(dayCode: string, fromDate = new Date()): string | null {
  const target = DAY_NAME_TO_INDEX[dayCode.toUpperCase()]
  if (target === undefined) return null
  const d = new Date(fromDate)
  const diff = (target - d.getUTCDay() + 7) % 7 || 7
  d.setUTCDate(d.getUTCDate() + diff)
  return d.toISOString().slice(0, 10)
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export interface AutoBookingProposal {
  key: string
  sp_id: string
  sp_name: string
  destination: string | null
  ship_mode: string
  cutoff_day: string | null
  cutoff_time: string | null
  cutoff_iso: string | null
  etd_iso: string | null
  eta_iso: string | null
  forwarder_id: string | null
  forwarder_name: string | null
  brand: string | null
  total_qty_m: number
  total_rolls: number
  gross_weight_kg: number
  volume_cbm: number
  orders: Array<{
    order_id: string
    po_number: string
    item_id: string
    item_name: string
    color_id: string
    color_name: string
    qty_m: number
  }>
  warnings: string[]
}

export const proposeAutoBookings = createAction(
  { requiredRoles: WRITE_ROLES },
  async (_input: { brand?: string } = {}) => {
    const supabase = createServiceRoleClient()

    const { data: shipped } = await supabase
      .from('shipment_lines')
      .select('order_id, qty_m')
    const shippedByOrder = new Map<string, number>()
    for (const r of shipped ?? []) {
      shippedByOrder.set(
        r.order_id,
        (shippedByOrder.get(r.order_id) ?? 0) + Number(r.qty_m ?? 0),
      )
    }

    const { data: orders, error } = await supabase
      .from('sales_orders')
      .select(
        `order_id, po_number, brand, sp_id, item_id, color_id,
         order_qty_m, ship_mode, ship_to_country, ship_to_destination,
         items:item_id(item_id, common_name, m_per_roll, kg_per_roll),
         color_variants:color_id(color_id, color_name_en),
         sp:sp_id(bp_id, kr_display_name, country)`,
      )
      .is('deleted_at', null)
      .not('factory_id', 'is', null)
      .limit(1000)
    if (error) throw error

    type Group = AutoBookingProposal
    const groups = new Map<string, Group>()

    for (const o of orders ?? []) {
      const total = Number(o.order_qty_m ?? 0)
      const used = shippedByOrder.get(o.order_id) ?? 0
      const remaining = total - used
      if (remaining <= 0) continue

      const dest =
        (o.ship_to_destination as string | null) ??
        (o.ship_to_country as string | null) ??
        ''
      const mode = (o.ship_mode as string | null) ?? 'SEA'
      const key = `${o.sp_id}|${dest}|${mode}`

      let g = groups.get(key)
      if (!g) {
        g = {
          key,
          sp_id: o.sp_id,
          sp_name:
            (o.sp as { kr_display_name?: string | null } | null)?.kr_display_name ??
            o.sp_id,
          destination: dest || null,
          ship_mode: mode,
          cutoff_day: null,
          cutoff_time: null,
          cutoff_iso: null,
          etd_iso: null,
          eta_iso: null,
          forwarder_id: null,
          forwarder_name: null,
          brand: o.brand,
          total_qty_m: 0,
          total_rolls: 0,
          gross_weight_kg: 0,
          volume_cbm: 0,
          orders: [],
          warnings: [],
        }
        groups.set(key, g)
      }

      const item = o.items as
        | { common_name?: string | null; m_per_roll?: number | null; kg_per_roll?: number | null }
        | null
      const color = o.color_variants as { color_name_en?: string | null } | null

      const qty = remaining
      const mPerRoll = Number(item?.m_per_roll ?? 0)
      const kgPerRoll = Number(item?.kg_per_roll ?? 0)
      const rolls = mPerRoll > 0 ? Math.ceil(qty / mPerRoll) : 0
      const gw = mPerRoll > 0 ? (qty / mPerRoll) * kgPerRoll : 0

      g.total_qty_m += qty
      g.total_rolls += rolls
      g.gross_weight_kg += gw
      g.orders.push({
        order_id: o.order_id,
        po_number: o.po_number,
        item_id: o.item_id,
        item_name: item?.common_name ?? o.item_id,
        color_id: o.color_id,
        color_name: color?.color_name_en ?? o.color_id,
        qty_m: qty,
      })
    }

    for (const g of groups.values()) {
      const { data: schedule } = await supabase
        .from('shipping_schedules')
        .select(
          `*, forwarder:forwarder_id(bp_id, kr_display_name, legal_name)`,
        )
        .eq('bp_id', g.sp_id)
        .eq('ship_mode', g.ship_mode)
        .maybeSingle()

      if (!schedule) {
        g.warnings.push('No shipping schedule for this SP / mode')
        continue
      }

      const fwd = schedule.forwarder as
        | { bp_id?: string; kr_display_name?: string | null; legal_name?: string | null }
        | null

      g.cutoff_day = schedule.cutoff_day
      g.cutoff_time = schedule.cutoff_time
      g.forwarder_id = schedule.forwarder_id
      g.forwarder_name = fwd?.kr_display_name ?? fwd?.legal_name ?? null

      g.cutoff_iso = nextWeekdayIso(schedule.cutoff_day)
      g.etd_iso = nextWeekdayIso(schedule.etd_day)
      if (g.etd_iso) {
        const tt = schedule.transit_days_min ?? 0
        g.eta_iso = addDaysIso(g.etd_iso, tt)
      }

      g.volume_cbm = Number((g.total_rolls * 0.06).toFixed(4))
    }

    return Array.from(groups.values())
  },
)

export const createShipmentsFromProposals = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'shipment.auto_create' },
  async (input: { proposal_keys: string[] }) => {
    const proposals = await proposeAutoBookings({})
    if (!proposals.success) throw new Error(proposals.error.message)
    const selected = (proposals.data as AutoBookingProposal[]).filter((p) =>
      input.proposal_keys.includes(p.key),
    )
    const supabase = createServiceRoleClient()
    const created: string[] = []

    for (const p of selected) {
      const shipment_id = `SH-${Date.now()}-${Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, '0')}`

      const entityId = await pickDefaultEntity(supabase)
      if (!entityId) throw new Error('No solto_entity configured')

      const shipType =
        p.ship_mode === 'COURIER'
          ? 'KR_EXPORT'
          : p.destination === 'KR'
            ? 'KR_DOMESTIC'
            : 'VN_EXPORT'

      const { error: e1 } = await supabase.from('shipments').insert({
        shipment_id,
        shipment_type: shipType,
        entity_id: entityId,
        sp_id: p.sp_id,
        brand: p.brand,
        ship_mode: p.ship_mode,
        forwarder_id: p.forwarder_id,
        etd: p.etd_iso,
        eta: p.eta_iso,
        total_qty_m: p.total_qty_m,
        total_rolls: p.total_rolls,
        gross_weight_kg: p.gross_weight_kg,
        volume_cbm: p.volume_cbm,
        status: 'BOOKING_REQUESTED',
      })
      if (e1) throw e1

      for (const o of p.orders) {
        const { error: e2 } = await supabase.from('shipment_lines').insert({
          shipment_id,
          order_id: o.order_id,
          item_id: o.item_id,
          color_id: o.color_id,
          qty_m: o.qty_m,
        })
        if (e2) throw e2
      }
      created.push(shipment_id)

      // D02 E11 BOOKING — 연결된 sales_orders: IN_PRODUCTION → READY_TO_SHIP
      const orderIds = Array.from(new Set(p.orders.map((o) => o.order_id).filter(Boolean)))
      if (orderIds.length > 0) {
        await supabase
          .from('sales_orders')
          .update({ status: 'READY_TO_SHIP', updated_at: new Date().toISOString() })
          .in('order_id', orderIds)
          .in('status', ['CONFIRMED', 'IN_PRODUCTION'])
      }
    }

    revalidatePath('/shipment')
    revalidatePath('/weekly')
    return { created }
  },
)

async function pickDefaultEntity(
  supabase: ReturnType<typeof createServiceRoleClient>,
): Promise<string | null> {
  const { data } = await supabase
    .from('solto_entities')
    .select('entity_id')
    .order('entity_id')
    .limit(1)
  return data?.[0]?.entity_id ?? null
}

export const updateShipmentStatus = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'shipment.status' },
  async (input: {
    shipment_id: string
    status: (typeof SHIP_KANBAN_STAGES)[number] | 'CANCELLED'
    actual_ship_date?: string | null
    bl_number?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, unknown> = { status: input.status }
    if (input.actual_ship_date !== undefined) patch.actual_ship_date = input.actual_ship_date
    if (input.bl_number !== undefined) patch.bl_number = input.bl_number

    const { data, error } = await supabase
      .from('shipments')
      .update(patch)
      .eq('shipment_id', input.shipment_id)
      .select()
      .single()
    if (error) throw error

    // D02 E13 SHIPPED — shipment 가 SHIPPED 면 연결된 sales_orders 캐스케이드
    if (input.status === 'SHIPPED') {
      const { data: lines } = await supabase
        .from('shipment_lines')
        .select('order_id, qty_m')
        .eq('shipment_id', input.shipment_id)
      const ids = Array.from(
        new Set(
          ((lines ?? []) as Array<{ order_id?: string | null }>)
            .map((l) => l.order_id)
            .filter((id): id is string => !!id),
        ),
      )
      if (ids.length > 0) {
        // 인보이스 발행이 partial/full 결정의 진실의 원천 (logistics.ts:899-928 createInvoice 처리)
        // 여기서는 일단 READY_TO_SHIP → PARTIALLY_SHIPPED 로만 끌어올림 (인보이스 발행 시 SHIPPED 로 최종 확정).
        await supabase
          .from('sales_orders')
          .update({ status: 'PARTIALLY_SHIPPED', updated_at: new Date().toISOString() })
          .in('order_id', ids)
          .in('status', ['CONFIRMED', 'IN_PRODUCTION', 'READY_TO_SHIP'])
      }
      revalidatePath('/weekly')
    }

    revalidatePath(`/shipment/${input.shipment_id}`)
    revalidatePath('/shipment')
    return data
  },
)

export const updateShipment = createAction(
  { requiredRoles: WRITE_ROLES, auditAction: 'shipment.update' },
  async (input: {
    shipment_id: string
    etd?: string | null
    eta?: string | null
    forwarder_id?: string | null
    bl_type?: string | null
    bl_number?: string | null
    on_behalf_of?: string | null
    freight_terms?: string | null
    description_of_goods?: string | null
    account_bp_id?: string | null
    total_rolls?: number | null
    gross_weight_kg?: number | null
    volume_cbm?: number | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(input)) {
      if (k === 'shipment_id') continue
      if (v !== undefined) patch[k] = v
    }
    const { data, error } = await supabase
      .from('shipments')
      .update(patch)
      .eq('shipment_id', input.shipment_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/shipment/${input.shipment_id}`)
    return data
  },
)

const INVOICE_READ_ROLES = ['admin', 'shipping', 'accounting', 'vn_sales', 'vn_finance', 'executive']
const INVOICE_WRITE_ROLES = ['admin', 'shipping', 'vn_sales', 'accounting']

const COMMERCIAL_TYPES = ['K', 'V', 'G', '0', 'ZERO']

export const getCommercialInvoices = createAction(
  { requiredRoles: INVOICE_READ_ROLES },
  async (input: {
    invoice_type?: string
    status?: string
    sp_id?: string
    date_from?: string
    date_to?: string
    overdue_only?: boolean
    q?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('invoices')
      .select(
        `*,
         sp:business_partners!invoices_sp_id_fkey(bp_id, kr_display_name, legal_name, country),
         entity:solto_entities!invoices_entity_id_fkey(entity_id, legal_name)`,
      )
      .is('deleted_at', null)
      .in('invoice_type', COMMERCIAL_TYPES)
      .order('invoice_date', { ascending: false })
      .limit(500)

    if (input.invoice_type) query = query.eq('invoice_type', input.invoice_type)
    if (input.status) query = query.eq('status', input.status)
    if (input.sp_id) query = query.eq('sp_id', input.sp_id)
    if (input.date_from) query = query.gte('invoice_date', input.date_from)
    if (input.date_to) query = query.lte('invoice_date', input.date_to)
    if (input.q) query = query.ilike('invoice_number', `%${input.q}%`)

    const { data, error } = await query
    if (error) throw error
    let rows = data ?? []
    if (input.overdue_only) {
      const today = new Date().toISOString().slice(0, 10)
      rows = rows.filter(
        (r) =>
          r.payment_due_date != null &&
          r.payment_due_date < today &&
          r.status !== 'PAID' &&
          r.status !== 'CANCELLED',
      )
    }
    return rows
  },
)

export const getCommercialInvoiceDetail = createAction(
  { requiredRoles: INVOICE_READ_ROLES },
  async (input: { invoice_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data: invoice, error: e1 } = await supabase
      .from('invoices')
      .select(
        `*,
         sp:business_partners!invoices_sp_id_fkey(bp_id, kr_display_name, legal_name, country, address, contact_name, contact_email, payment_terms),
         entity:solto_entities!invoices_entity_id_fkey(entity_id, legal_name, address, tax_id, bank_account, functional_currency)`,
      )
      .eq('invoice_id', input.invoice_id)
      .is('deleted_at', null)
      .maybeSingle()
    if (e1) throw e1
    if (!invoice) throw new Error('Invoice not found')

    const { data: lines } = await supabase
      .from('invoice_lines')
      .select(
        `*,
         items:item_id(item_id, common_name, thickness_mm, hs_code),
         color_variants:color_id(color_id, color_name_en)`,
      )
      .eq('invoice_id', input.invoice_id)
      .order('line_id', { ascending: true })

    let shipment = null
    if (invoice.shipment_id) {
      const { data: ship } = await supabase
        .from('shipments')
        .select('shipment_id, etd, eta, actual_ship_date, ship_mode, bl_number, total_qty_m, total_rolls, gross_weight_kg, volume_cbm')
        .eq('shipment_id', invoice.shipment_id)
        .maybeSingle()
      shipment = ship
    }

    return { invoice, lines: lines ?? [], shipment }
  },
)

function pickInvoiceType(shipmentType: string, shipToCountry: string | null | undefined): 'K' | 'V' | 'G' | '0' {
  if (shipmentType === 'FILM') return '0'
  if (shipmentType === 'KR_DOMESTIC') return 'G'
  if (shipmentType === 'VN_EXPORT' || shipmentType === 'VN_SAMPLE') return 'V'
  if (shipToCountry === 'KR') return 'G'
  return 'K'
}

function deriveLoadingPort(shipmentType: string): string {
  if (shipmentType === 'KR_EXPORT' || shipmentType === 'KR_DOMESTIC') return 'SEOUL/KOREA'
  if (shipmentType === 'VN_EXPORT' || shipmentType === 'VN_SAMPLE') return 'HCM/VIETNAM'
  return 'SEOUL/KOREA'
}

export const generateInvoiceFromShipment = createAction(
  { requiredRoles: INVOICE_WRITE_ROLES, auditAction: 'invoice.generate' },
  async (
    input: {
      shipment_id: string
      account_bp_id?: string | null
      remark?: string | null
      payment_terms?: string | null
    },
    ctx,
  ) => {
    const supabase = createServiceRoleClient()

    const { data: shipment, error: e1 } = await supabase
      .from('shipments')
      .select(
        `*,
         forwarder:business_partners!shipments_forwarder_id_fkey(bp_id, kr_display_name, legal_name),
         sp:business_partners!shipments_sp_id_fkey(bp_id, default_invoice_label, country, payment_terms)`,
      )
      .eq('shipment_id', input.shipment_id)
      .is('deleted_at', null)
      .single()
    if (e1) throw e1
    if (!shipment) throw new Error('Shipment not found')

    const { data: existing } = await supabase
      .from('invoices')
      .select('invoice_id, invoice_number')
      .eq('shipment_id', input.shipment_id)
      .in('invoice_type', COMMERCIAL_TYPES)
      .is('deleted_at', null)
      .maybeSingle()
    if (existing) {
      throw new Error(`Invoice ${existing.invoice_number} already exists for this shipment`)
    }

    const { data: lines } = await supabase
      .from('shipment_lines')
      .select(
        `*,
         sales_orders:order_id(po_number, ship_to_country, ship_to_destination, selling_price, selling_currency, payment_terms),
         items:item_id(item_id, common_name, hs_code)`,
      )
      .eq('shipment_id', input.shipment_id)
      .order('item_id', { ascending: true })
    if (!lines || lines.length === 0) {
      throw new Error('Shipment has no lines')
    }

    const firstOrder = (lines[0]?.sales_orders ?? null) as
      | { ship_to_country?: string | null; ship_to_destination?: string | null; selling_currency?: string | null; payment_terms?: string | null }
      | null
    const shipToCountry = firstOrder?.ship_to_country ?? null
    const inferredCurrency = firstOrder?.selling_currency ?? 'USD'
    const inferredTerms = firstOrder?.payment_terms ?? null

    const invoiceType = pickInvoiceType(shipment.shipment_type, shipToCountry)
    const rpcType = invoiceType === '0' ? '0' : invoiceType
    const { data: numData, error: numErr } = await supabase.rpc('generate_invoice_number', {
      inv_type: rpcType,
    })
    if (numErr) throw numErr
    const invoiceNumber = numData as unknown as string

    // Group by (po_number, item_id) — invoice 양식의 그룹 단위
    type GroupKey = string
    const groupOrder: GroupKey[] = []
    const groupMap: Record<GroupKey, {
      po_number: string | null
      item_id: string
      lines: typeof lines
    }> = {}
    for (const l of lines) {
      const so = l.sales_orders as { po_number?: string } | null
      const key: GroupKey = `${so?.po_number ?? ''}|${l.item_id}`
      if (!groupMap[key]) {
        groupMap[key] = { po_number: so?.po_number ?? null, item_id: l.item_id, lines: [] }
        groupOrder.push(key)
      }
      groupMap[key]!.lines.push(l)
    }

    let totalAmount = 0
    const inserts: Array<{
      item_id: string
      color_id: string
      po_number: string | null
      qty_m: number
      unit_price: number
      total_amount: number
      group_no: number
      group_label: string | null
      line_no: number
    }> = []
    groupOrder.forEach((key, gIdx) => {
      const grp = groupMap[key]!
      grp.lines.forEach((l, lIdx) => {
        const so = l.sales_orders as { selling_price?: number | null } | null
        const qty = Number(l.qty_m ?? 0)
        const price = Number(l.unit_price ?? so?.selling_price ?? 0)
        const lineTotal = Number((qty * price).toFixed(2))
        totalAmount += lineTotal
        inserts.push({
          item_id: l.item_id,
          color_id: l.color_id,
          po_number: grp.po_number,
          qty_m: qty,
          unit_price: price,
          total_amount: lineTotal,
          group_no: gIdx + 1,
          group_label: grp.po_number,
          line_no: lIdx + 1,
        })
      })
    })

    const today = new Date().toISOString().slice(0, 10)
    const paymentTerms = input.payment_terms ?? inferredTerms

    let dueDate: string | null = null
    if (paymentTerms) {
      const m = paymentTerms.match(/(\d+)/)
      if (m) {
        const days = Number(m[1])
        const d = new Date(today)
        d.setUTCDate(d.getUTCDate() + days)
        dueDate = d.toISOString().slice(0, 10)
      }
    }

    // 16박스 자동 채움
    const sp = shipment.sp as { default_invoice_label?: string | null; country?: string | null; payment_terms?: string | null } | null
    const fwd = shipment.forwarder as { kr_display_name?: string | null; legal_name?: string | null } | null
    const billToLabel = sp?.default_invoice_label ?? 'For account&Risk messrs'
    const portLoading = deriveLoadingPort(shipment.shipment_type)
    const finalDest =
      (firstOrder?.ship_to_destination as string | null) ?? (firstOrder?.ship_to_country as string | null) ?? null
    const carrier = fwd?.kr_display_name ?? fwd?.legal_name ?? null
    const isSample =
      shipment.shipment_type === 'VN_SAMPLE' ||
      (shipment.shipment_type === 'KR_EXPORT' && (shipment.total_qty_m ?? 0) <= 100)
    const hsCode = (lines[0]?.items as { hs_code?: string } | null)?.hs_code ?? null

    const invoiceId = `${invoiceNumber}`
    const { data: inv, error: e2 } = await supabase
      .from('invoices')
      .insert({
        invoice_id: invoiceId,
        invoice_number: invoiceNumber,
        invoice_type: invoiceType,
        shipment_id: input.shipment_id,
        entity_id: shipment.entity_id,
        sp_id: shipment.sp_id,
        account_bp_id: input.account_bp_id ?? null,
        invoice_date: today,
        currency: inferredCurrency,
        total_amount: totalAmount,
        description_of_goods: shipment.description_of_goods ?? 'WOVEN FABRIC',
        remark: input.remark ?? null,
        payment_terms: paymentTerms,
        payment_due_date: dueDate,
        status: 'DRAFT',
        created_by: ctx.userId === 'anonymous' ? null : ctx.userId,
        // 16박스 자동 채움
        bill_to_label: billToLabel,
        port_of_loading: portLoading,
        final_destination: finalDest,
        carrier,
        sailing_date: shipment.etd ?? null,
        lc_no_date: paymentTerms?.toUpperCase().includes('T/T') ? 'T/T' : null,
        show_sample_label: isSample,
        show_fob_label: false,
        hs_code: hsCode,
        notify_party_text: 'SAME AS ABOVE',
      })
      .select()
      .single()
    if (e2) throw e2

    const { error: e3 } = await supabase
      .from('invoice_lines')
      .insert(inserts.map((r) => ({ ...r, invoice_id: invoiceId })))
    if (e3) {
      await supabase.from('invoices').delete().eq('invoice_id', invoiceId)
      throw e3
    }

    revalidatePath('/shipment/invoice')
    revalidatePath(`/shipment/${input.shipment_id}`)
    return inv
  },
)

export const updateCommercialInvoice = createAction(
  { requiredRoles: INVOICE_WRITE_ROLES, auditAction: 'invoice.update' },
  async (input: {
    invoice_id: string
    remark?: string | null
    payment_terms?: string | null
    payment_due_date?: string | null
    description_of_goods?: string | null
    currency?: string | null
    // 16박스 컬럼들
    bill_to_label?: string | null
    account_bp_id?: string | null
    notify_party_text?: string | null
    port_of_loading?: string | null
    final_destination?: string | null
    carrier?: string | null
    sailing_date?: string | null
    lc_no_date?: string | null
    lc_issuing_bank?: string | null
    remarks_text?: string | null
    shipping_marks?: Record<string, unknown> | null
    show_compensation_col?: boolean
    show_sample_label?: boolean
    show_fob_label?: boolean
    hs_code?: string | null
    freight_account_no?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(input)) {
      if (k === 'invoice_id') continue
      if (v !== undefined) patch[k] = v
    }
    const { data, error } = await supabase
      .from('invoices')
      .update(patch)
      .eq('invoice_id', input.invoice_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/shipment/invoice/${input.invoice_id}`)
    return data
  },
)

export const issueCommercialInvoice = createAction(
  { requiredRoles: INVOICE_WRITE_ROLES, auditAction: 'invoice.issue' },
  async (input: { invoice_id: string }) => {
    const supabase = createServiceRoleClient()
    const { data: inv, error: e1 } = await supabase
      .from('invoices')
      .update({ status: 'ISSUED' })
      .eq('invoice_id', input.invoice_id)
      .select('*, shipment_id')
      .single()
    if (e1) throw e1

    if (inv.shipment_id) {
      const { data: ship } = await supabase
        .from('shipments')
        .select('actual_ship_date')
        .eq('shipment_id', inv.shipment_id)
        .single()
      const actual = ship?.actual_ship_date ?? new Date().toISOString().slice(0, 10)

      const { data: sl } = await supabase
        .from('shipment_lines')
        .select('order_id, qty_m')
        .eq('shipment_id', inv.shipment_id)
      const shippedByOrder = new Map<string, number>()
      for (const line of sl ?? []) {
        shippedByOrder.set(
          line.order_id,
          (shippedByOrder.get(line.order_id) ?? 0) + Number(line.qty_m ?? 0),
        )
      }
      const orderIds = Array.from(shippedByOrder.keys())
      if (orderIds.length > 0) {
        const { data: orders, error: orderError } = await supabase
          .from('sales_orders')
          .select('order_id, order_qty_m, shipped_qty_m')
          .in('order_id', orderIds)
        if (orderError) throw orderError

        for (const order of orders ?? []) {
          const previousShipped = Number(order.shipped_qty_m ?? 0)
          const newShipped = previousShipped + (shippedByOrder.get(order.order_id) ?? 0)
          const totalQty = Number(order.order_qty_m ?? 0)
          const status = totalQty > 0 && newShipped >= totalQty ? 'SHIPPED' : 'PARTIALLY_SHIPPED'

          const { error: updateError } = await supabase
            .from('sales_orders')
            .update({
              actual_ship_date: actual,
              invoice_number: inv.invoice_number,
              shipped_qty_m: newShipped,
              status,
              updated_at: new Date().toISOString(),
            })
            .eq('order_id', order.order_id)
          if (updateError) throw updateError

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any).from('order_events').insert({
            order_id: order.order_id,
            event_type: status,
            delta_detail: `${previousShipped}->${newShipped}`,
            notes: `Invoice ${inv.invoice_number}`,
          })
        }
      }
    }

    revalidatePath(`/shipment/invoice/${input.invoice_id}`)
    revalidatePath('/shipment/invoice')
    revalidatePath('/weekly')
    return inv
  },
)

export const markInvoiceSent = createAction(
  { requiredRoles: INVOICE_WRITE_ROLES, auditAction: 'invoice.send' },
  async (input: { invoice_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('invoices')
      .update({ status: 'SENT', email_sent_at: new Date().toISOString() })
      .eq('invoice_id', input.invoice_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/shipment/invoice/${input.invoice_id}`)
    return data
  },
)

export const cancelCommercialInvoice = createAction(
  { requiredRoles: INVOICE_WRITE_ROLES, auditAction: 'invoice.cancel' },
  async (input: { invoice_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data: existing } = await supabase
      .from('invoices')
      .select('status')
      .eq('invoice_id', input.invoice_id)
      .single()
    if (existing && existing.status === 'SENT') {
      throw new Error('Cannot cancel an invoice that has already been sent')
    }
    const { data, error } = await supabase
      .from('invoices')
      .update({ status: 'CANCELLED' })
      .eq('invoice_id', input.invoice_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath(`/shipment/invoice/${input.invoice_id}`)
    revalidatePath('/shipment/invoice')
    return data
  },
)

export const getInvoices = getCommercialInvoices

const INVOICE_BUCKET = 'invoice-pdfs'

export const renderInvoicePdfAction = createAction(
  { requiredRoles: INVOICE_WRITE_ROLES, auditAction: 'invoice.render_pdf' },
  async (input: { invoice_id: string }) => {
    const supabase = createServiceRoleClient()

    const { data: invoice, error: e1 } = await supabase
      .from('invoices')
      .select(
        `*,
         entity:solto_entities!invoices_entity_id_fkey(*),
         sp:business_partners!invoices_sp_id_fkey(legal_name, kr_display_name, address, contact_name, contact_email, contact_phone),
         account_bp:business_partners!invoices_account_bp_id_fkey(legal_name, address, contact_name, contact_email, contact_phone)`,
      )
      .eq('invoice_id', input.invoice_id)
      .single()
    if (e1) throw e1

    const { data: lines } = await supabase
      .from('invoice_lines')
      .select(
        `*,
         items:item_id(common_name, hs_code),
         color_variants:color_id(color_name_en)`,
      )
      .eq('invoice_id', input.invoice_id)
      .order('group_no', { ascending: true })
      .order('line_no', { ascending: true })

    const { data: approvalReq } = await supabase
      .from('approval_requests')
      .select('request_id')
      .eq('target_type', 'COMMERCIAL_INVOICE')
      .eq('target_id', input.invoice_id)
      .maybeSingle()

    let issuerSignatureUrl: string | null = null
    if (approvalReq) {
      const { data: lastStep } = await supabase
        .from('approval_steps')
        .select('signature_path')
        .eq('request_id', approvalReq.request_id)
        .eq('status', 'APPROVED')
        .order('step_no', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (lastStep?.signature_path) {
        const { data: signed } = await supabase.storage
          .from('signatures')
          .createSignedUrl(lastStep.signature_path, 3600)
        issuerSignatureUrl = signed?.signedUrl ?? null
      }
    }
    const entity = invoice.entity as
      | {
          legal_name: string
          address: string | null
          tax_id: string | null
          bank_account: string | null
          bank_name: string | null
          bank_branch: string | null
          bank_address: string | null
          bank_account_no: string | null
          swift_code: string | null
          signature_image_path: string | null
        }
      | null

    if (!issuerSignatureUrl && entity?.signature_image_path) {
      const { data: signed } = await supabase.storage
        .from('signatures')
        .createSignedUrl(entity.signature_image_path, 3600)
      issuerSignatureUrl = signed?.signedUrl ?? null
    }

    const accountBp = invoice.account_bp as
      | { legal_name?: string; address?: string | null; contact_name?: string | null; contact_email?: string | null; contact_phone?: string | null }
      | null
    const sp = invoice.sp as
      | { legal_name?: string; kr_display_name?: string | null; address?: string | null; contact_name?: string | null; contact_email?: string | null; contact_phone?: string | null }
      | null
    const billTo = accountBp ?? sp

    type Line = NonNullable<typeof lines>[number]
    const groupMap: Record<number, Line[]> = {}
    for (const ln of lines ?? []) {
      const g = ln.group_no ?? 1
      ;(groupMap[g] ||= []).push(ln)
    }
    const groups = Object.values(groupMap).map((gLines) => {
      const first = gLines[0]!
      const itemMeta = first.items as { common_name?: string } | null
      return {
        group_label: first.group_label ?? first.po_number ?? '',
        item_description: first.item_description_override ?? itemMeta?.common_name ?? first.item_id,
        lines: gLines.map((l) => ({
          color: (l.color_variants as { color_name_en?: string } | null)?.color_name_en ?? l.color_id ?? '',
          color_pantone: l.color_pantone,
          qty_m: Number(l.qty_m),
          compensation_qty_m: l.compensation_qty_m != null ? Number(l.compensation_qty_m) : null,
          unit_price: Number(l.unit_price),
          amount: Number(l.total_amount),
        })),
      }
    })

    const totalQty = (lines ?? []).reduce((s, l) => s + Number(l.qty_m), 0)

    const paymentBlock = entity
      ? [
          '<PAYMENT ACCOUNT>',
          entity.bank_name ? `BANK NAME: ${entity.bank_name}` : null,
          entity.bank_branch ? `       (${entity.bank_branch})` : null,
          entity.bank_address ? `ADD: ${entity.bank_address}` : null,
          entity.bank_account_no
            ? `A/C NO: ${entity.bank_account_no}`
            : entity.bank_account
              ? `A/C NO: ${entity.bank_account}`
              : null,
          `       ${entity.legal_name}`,
          entity.swift_code ? `Swift Code: ${entity.swift_code}` : null,
        ]
          .filter(Boolean)
          .join('\n')
      : null

    const { renderInvoicePdf } = await import('@/lib/pdf/render')
    const buffer = await renderInvoicePdf({
      invoice_number: invoice.invoice_number,
      invoice_date: invoice.invoice_date,
      entity: {
        name: entity?.legal_name ?? 'SOLTO INDUSTRIES CO., LTD.',
        address: entity?.address ?? '',
        tel: '82-2-2658-2042',
        fax: '02-2658-3717',
      },
      bill_to_label: invoice.bill_to_label ?? 'For account&Risk messrs',
      bill_to: {
        name: billTo?.legal_name ?? '',
        address: billTo?.address ?? '',
        tel: billTo?.contact_phone ?? undefined,
        attn: billTo?.contact_name ?? undefined,
      },
      notify_party_text: invoice.notify_party_text,
      port_of_loading: invoice.port_of_loading,
      final_destination: invoice.final_destination,
      carrier: invoice.carrier,
      sailing_date: invoice.sailing_date,
      lc_no_date: invoice.lc_no_date,
      lc_issuing_bank: invoice.lc_issuing_bank ?? entity?.bank_account ?? null,
      remarks_text: invoice.remarks_text,
      shipping_marks: invoice.shipping_marks as InvoicePdfShippingMarks | null,
      show_compensation_col: !!invoice.show_compensation_col,
      show_sample_label: !!invoice.show_sample_label,
      show_fob_label: !!invoice.show_fob_label,
      hs_code: invoice.hs_code,
      description_of_goods: invoice.description_of_goods ?? 'PVC LEATHER',
      groups,
      total_qty_m: totalQty,
      total_amount: Number(invoice.total_amount),
      currency: invoice.currency,
      payment_account_block: paymentBlock,
      issuer_signature_url: issuerSignatureUrl,
    })

    const path = `${invoice.invoice_number}.pdf`
    const { error: upErr } = await supabase.storage
      .from(INVOICE_BUCKET)
      .upload(path, buffer, { contentType: 'application/pdf', upsert: true })
    if (upErr) throw new Error(`PDF upload failed: ${upErr.message}`)

    await supabase
      .from('invoices')
      .update({ pdf_storage_path: path })
      .eq('invoice_id', input.invoice_id)

    return { storage_path: path }
  },
)

type InvoicePdfShippingMarks = {
  brand: string | null
  po: string | null
  item: string | null
  qty: string | null
  carton_no: string | null
  original_country: string | null
} | null

export const getInvoicePdfUrl = createAction(
  { requiredRoles: INVOICE_READ_ROLES },
  async (input: { invoice_id: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data: inv } = await supabase
      .from('invoices')
      .select('pdf_storage_path')
      .eq('invoice_id', input.invoice_id)
      .single()
    if (!inv?.pdf_storage_path) throw new Error('PDF not yet generated')
    const { data, error } = await supabase.storage
      .from(INVOICE_BUCKET)
      .createSignedUrl(inv.pdf_storage_path, 3600)
    if (error) throw error
    return { url: data.signedUrl }
  },
)

// ============================================================
// Vessel Schedule — D04e §3.2
// 카톡 OCR + 수동 입력 항해 일정 관리
// ============================================================

const VS_READ = ['admin', 'executive', 'mk_order', 'coach_order', 'vn_sales', 'shipping', 'accounting']
const VS_WRITE = ['admin', 'vn_sales', 'shipping']

export const getVesselSchedule = createAction(
  { requiredRoles: VS_READ },
  async (input: {
    destination_code?: string
    tet_phase?: string
    from?: string
    to?: string
    forwarder_id?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let q = supabase
      .from('vessel_schedule')
      .select(`*,
               business_partners:forwarder_id ( bp_id, kr_display_name, legal_name )`)
      .is('deleted_at', null)
      .order('etd_pol', { ascending: true })
    if (input.destination_code) q = q.eq('destination_code', input.destination_code)
    if (input.tet_phase) q = q.eq('tet_phase', input.tet_phase)
    if (input.forwarder_id) q = q.eq('forwarder_id', input.forwarder_id)
    if (input.from) q = q.gte('etd_pol', input.from)
    if (input.to) q = q.lte('etd_pol', input.to)
    const { data, error } = await q.limit(500)
    if (error) throw error
    return data ?? []
  },
)

export const createVesselSchedule = createAction(
  { requiredRoles: VS_WRITE },
  async (
    input: {
      destination_code?: string | null
      vessel_name?: string | null
      voyage_no?: string | null
      direct_flag?: boolean
      pol_code?: string | null
      etd_pol?: string | null
      eta_pod?: string | null
      cfs_cutoff_at?: string | null
      cy_cutoff_at?: string | null
      si_vgm_cutoff_at?: string | null
      forwarder_id?: string | null
      tet_phase?: string | null
      holiday_note?: string | null
      local_note?: string | null
      source?: string | null
      source_image_url?: string | null
    },
    ctx,
  ) => {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('vessel_schedule')
      .insert({
        destination_code: input.destination_code ?? null,
        vessel_name: input.vessel_name ?? null,
        voyage_no: input.voyage_no ?? null,
        direct_flag: input.direct_flag ?? true,
        pol_code: input.pol_code ?? null,
        etd_pol: input.etd_pol ?? null,
        eta_pod: input.eta_pod ?? null,
        cfs_cutoff_at: input.cfs_cutoff_at ?? null,
        cy_cutoff_at: input.cy_cutoff_at ?? null,
        si_vgm_cutoff_at: input.si_vgm_cutoff_at ?? null,
        forwarder_id: input.forwarder_id ?? null,
        tet_phase: input.tet_phase ?? null,
        holiday_note: input.holiday_note ?? null,
        local_note: input.local_note ?? null,
        source: input.source ?? 'MANUAL',
        source_image_url: input.source_image_url ?? null,
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error
    revalidatePath('/shipment')
    return data
  },
)

export const updateVesselSchedule = createAction(
  { requiredRoles: VS_WRITE },
  async (input: { vessel_schedule_id: number; patch: Record<string, unknown> }) => {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('vessel_schedule')
      .update({ ...input.patch, updated_at: new Date().toISOString() })
      .eq('vessel_schedule_id', input.vessel_schedule_id)
      .select()
      .single()
    if (error) throw error
    revalidatePath('/shipment')
    return data
  },
)

export const deleteVesselSchedule = createAction(
  { requiredRoles: VS_WRITE },
  async (input: { vessel_schedule_id: number }) => {
    const supabase = createServiceRoleClient()
    const { error } = await supabase
      .from('vessel_schedule')
      .update({ deleted_at: new Date().toISOString() })
      .eq('vessel_schedule_id', input.vessel_schedule_id)
    if (error) throw error
    revalidatePath('/shipment')
    return { ok: true }
  },
)

// ============================================================
// 카톡 메시지 파싱 — vessel_schedule_inbox
// ============================================================

/** 카톡 텍스트에서 5필드 블록 추출 (Vessel/ETD/ETA/Cutoff/POL) */
function parseVesselText(raw: string): Array<Partial<{
  vessel_name: string
  voyage_no: string
  etd_pol: string
  eta_pod: string
  cfs_cutoff_at: string
  pol_code: string
  destination_code: string
}>> {
  const blocks = raw.split(/\n\s*\n/).filter((b) => /vessel/i.test(b))
  return blocks.map((b) => {
    const out: Record<string, string> = {}
    const vm = b.match(/Vessel(?:\s*name)?:\s*([A-Z0-9 ]+?)(?:\s*\(|$|\n)/i)
    if (vm?.[1]) {
      const parts = vm[1].trim().split(/\s+/)
      const last = parts[parts.length - 1] ?? ''
      if (/^[A-Z]?\d{2,4}[NS]?$/.test(last)) {
        out.voyage_no = last
        out.vessel_name = parts.slice(0, -1).join(' ').trim()
      } else {
        out.vessel_name = vm[1].trim()
      }
    }
    const etd = b.match(/ETD\s*(?:HCM)?:\s*([0-9]{1,2}\s*[A-Z]{3,4}\s*[0-9]{2,4})/i)
    const etdParsed = etd?.[1] ? parseDateLike(etd[1]) : null
    if (etdParsed) out.etd_pol = etdParsed
    const eta = b.match(/ETA\s*(?:[A-Z]{3,4})?:\s*([0-9]{1,2}\s*[A-Z]{3,4}\s*[0-9]{2,4})/i)
    const etaParsed = eta?.[1] ? parseDateLike(eta[1]) : null
    if (etaParsed) out.eta_pod = etaParsed
    const cut = b.match(/(?:CFS\s*CUT\s*OFF|Max\s*cut\s*off)[^:]*:\s*([0-9]{1,2}:?\d{0,2}\s*[AP]?M?\s+[0-9]{1,2}\s*[A-Z]{3,4})/i)
    const cutParsed = cut?.[1] ? parseDateTimeLike(cut[1]) : null
    if (cutParsed) out.cfs_cutoff_at = cutParsed
    const pol = b.match(/POL:\s*([^\n]+)/i)
    if (pol?.[1]) out.pol_code = pol[1].trim()
    return out as Partial<{ vessel_name: string; voyage_no: string; etd_pol: string; eta_pod: string; cfs_cutoff_at: string; pol_code: string; destination_code: string }>
  })
}

const MONTHS: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 }

function parseDateLike(s: string): string | null {
  const m = s.match(/(\d{1,2})\s*([A-Z]{3,4})\s*(\d{2,4})/i)
  if (!m) return null
  const day = m[1] ? Number(m[1]) : NaN
  const monPart = m[2] ?? ''
  const yrRaw = m[3] ?? ''
  const mon = MONTHS[monPart.toUpperCase().slice(0, 3)]
  if (!mon || !day) return null
  let yr = Number(yrRaw)
  if (yr < 100) yr += 2000
  return `${yr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseDateTimeLike(s: string): string | null {
  const m = s.match(/(\d{1,2})(?::?(\d{2}))?\s*([AP]M?)?\s+(\d{1,2})\s*([A-Z]{3,4})/i)
  if (!m) return null
  let hour = m[1] ? Number(m[1]) : NaN
  const min = m[2] ? Number(m[2]) : 0
  const ampm = (m[3] ?? '').toUpperCase()
  if (ampm.startsWith('P') && hour < 12) hour += 12
  if (ampm.startsWith('A') && hour === 12) hour = 0
  const day = m[4] ? Number(m[4]) : NaN
  const monPart = m[5] ?? ''
  const mon = MONTHS[monPart.toUpperCase().slice(0, 3)]
  if (!mon || !day || isNaN(hour)) return null
  const yr = new Date().getFullYear()
  return `${yr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00+07:00`
}

export const submitVesselInbox = createAction(
  { requiredRoles: VS_WRITE },
  async (input: { raw_text?: string; raw_image_url?: string }, ctx) => {
    if (!input.raw_text && !input.raw_image_url) {
      throw new Error('TEXT_OR_IMAGE_REQUIRED')
    }
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from('vessel_schedule_inbox')
      .insert({
        raw_text: input.raw_text ?? null,
        raw_image_url: input.raw_image_url ?? null,
        status: 'PENDING_PARSE',
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error

    // Sync parse for text input (image OCR은 향후 Edge Function)
    if (input.raw_text) {
      const blocks = parseVesselText(input.raw_text)
      let inserted = 0
      const errors: string[] = []
      for (const blk of blocks) {
        if (!blk.vessel_name) continue
        const { error: e2 } = await supabase.from('vessel_schedule').insert({
          destination_code: blk.destination_code ?? null,
          vessel_name: blk.vessel_name,
          voyage_no: blk.voyage_no ?? null,
          pol_code: blk.pol_code ?? null,
          etd_pol: blk.etd_pol ?? null,
          eta_pod: blk.eta_pod ?? null,
          cfs_cutoff_at: blk.cfs_cutoff_at ?? null,
          source: 'KAKAOTALK_TEXT',
          created_by: ctx.userId ?? null,
        })
        if (e2) errors.push(e2.message)
        else inserted += 1
      }
      await supabase
        .from('vessel_schedule_inbox')
        .update({
          status: errors.length === 0 && inserted > 0 ? 'PARSED' : 'MANUAL_REVIEW',
          parsed_count: inserted,
          parse_errors: errors.length > 0 ? errors : null,
          parsed_at: new Date().toISOString(),
        })
        .eq('inbox_id', data.inbox_id)
      revalidatePath('/shipment')
      return { inbox_id: data.inbox_id, parsed_count: inserted, errors }
    }

    return { inbox_id: data.inbox_id, parsed_count: 0, errors: [] }
  },
)
