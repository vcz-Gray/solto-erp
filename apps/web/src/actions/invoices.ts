'use server'

/**
 * PI/Invoice Server Actions — D09 Screen 04
 * - 미발행 오더 조회 / PI 생성 (TX) / PDF 렌더 + 업로드 / 이메일 발송 / 발행 PI 조회
 */

import { createAction } from '@/lib/action-wrapper'
import { createServiceRoleClient } from '@solto/supabase/admin'
import { logAudit, logOrderEvent } from '@/lib/audit'
import { getActivePrice } from '@/actions/master-data'
import { revalidatePath } from 'next/cache'

const PI_ROLES = ['admin', 'executive', 'mk_order', 'coach_order', 'accounting']
const getSupabase = () => createServiceRoleClient()

const PI_BUCKET = 'pi-pdfs'

// ─────────────────────────────────────────────────
// 미발행 오더 조회 — PI 생성 Step 1
// ─────────────────────────────────────────────────

export const getUnissuedOrders = createAction(
  { requiredRoles: PI_ROLES },
  async (input: { brand?: string; sp_id?: string }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('sales_orders')
      .select(
        `order_id, brand, sp_id, item_id, color_id, po_number, division,
         order_qty_m, selling_price, selling_currency, confirmed_xmill,
         development_status, status, created_at,
         business_partners:sp_id ( kr_display_name, legal_name, contact_name, contact_email, payment_terms ),
         items:item_id ( common_name ),
         color_variants:color_id ( color_name_en )`,
      )
      .eq('pi_issued', false)
      .neq('status', 'CANCELLED')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500)

    if (input.brand) q = q.eq('brand', input.brand)
    if (input.sp_id) q = q.eq('sp_id', input.sp_id)

    const { data, error } = await q
    if (error) throw error

    type Row = NonNullable<typeof data>[number]
    return (data ?? []).map((r: Row) => {
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string; contact_name?: string; contact_email?: string; payment_terms?: string } | null
      const item = r.items as { common_name?: string } | null
      const cv = r.color_variants as { color_name_en?: string } | null
      const isPending = r.development_status === 'PENDING' || r.development_status === 'STD'
      const daysSinceCreated = r.created_at
        ? Math.floor((Date.now() - new Date(r.created_at).getTime()) / 86400_000)
        : 0
      return {
        ...r,
        sp_name: bp?.kr_display_name ?? bp?.legal_name ?? null,
        contact_name: bp?.contact_name ?? null,
        contact_email: bp?.contact_email ?? null,
        payment_terms: bp?.payment_terms ?? null,
        item_name: item?.common_name ?? null,
        color_name: cv?.color_name_en ?? null,
        warning_pending: isPending,
        days_since_created: daysSinceCreated,
      }
    })
  },
)

export const getIssuedPis = createAction(
  { requiredRoles: PI_ROLES },
  async (input: { sp_id?: string; date_from?: string; date_to?: string; limit?: number }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('invoices')
      .select(
        `invoice_id, invoice_number, invoice_type, sp_id, entity_id, invoice_date,
         currency, total_amount, status, email_sent_at, pdf_storage_path,
         business_partners:sp_id ( kr_display_name, legal_name )`,
        { count: 'exact' },
      )
      .eq('invoice_type', 'PI')
      .order('invoice_date', { ascending: false })
      .limit(input.limit ?? 200)

    if (input.sp_id) q = q.eq('sp_id', input.sp_id)
    if (input.date_from) q = q.gte('invoice_date', input.date_from)
    if (input.date_to) q = q.lte('invoice_date', input.date_to)

    const { data, error, count } = await q
    if (error) throw error

    type Row = NonNullable<typeof data>[number]
    const items = (data ?? []).map((r: Row) => {
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string } | null
      return { ...r, sp_name: bp?.kr_display_name ?? bp?.legal_name ?? null }
    })
    return { items, total: count ?? items.length }
  },
)

export const getPi = createAction(
  { requiredRoles: PI_ROLES },
  async (input: { invoice_id: string }) => {
    const supabase = getSupabase()
    const { data: pi, error } = await supabase
      .from('invoices')
      .select(
        `*,
         business_partners:sp_id ( kr_display_name, legal_name, contact_name, contact_email, address, payment_terms ),
         solto_entities:entity_id ( legal_name, address, tax_id, bank_account )`,
      )
      .eq('invoice_id', input.invoice_id)
      .single()
    if (error) throw error

    const { data: lines, error: lErr } = await supabase
      .from('invoice_lines')
      .select(`*, items:item_id ( common_name ), color_variants:color_id ( color_name_en )`)
      .eq('invoice_id', input.invoice_id)
      .order('line_id')
    if (lErr) throw lErr

    return { pi, lines: lines ?? [] }
  },
)

// ─────────────────────────────────────────────────
// PI 채번 (DB 함수 호출 — advisory lock)
// ─────────────────────────────────────────────────

function entityCode(entityType: string | null | undefined, country: string | null | undefined): 'K' | 'V' | 'G' {
  if (entityType === 'KR_LEGAL') return 'K'
  if (entityType === 'VN_LEGAL') return 'V'
  // 국내 개인 (G)
  if (country === 'KR') return 'G'
  return 'K' // 디폴트
}

async function fetchNextPiNumber(
  supabase: ReturnType<typeof getSupabase>,
  entityCodeChar: 'K' | 'V' | 'G',
): Promise<string> {
  const now = new Date()
  const yymm = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`
  const { data, error } = await supabase.rpc('next_pi_number', {
    p_entity_code: entityCodeChar,
    p_yymm: yymm,
  })
  if (error || !data) throw new Error(`PI 채번 실패: ${error?.message}`)
  return data as string
}

// ─────────────────────────────────────────────────
// PI 생성 (TX) — D09 §4.5 POST /api/pi/create
// ─────────────────────────────────────────────────

export const createPi = createAction(
  { requiredRoles: PI_ROLES },
  async (
    input: {
      sp_id: string
      brand: string
      order_ids: string[]
      entity_id?: string  // 미지정 시 SP 국가로 자동 결정
      pi_status?: 'FIRM' | 'TENTATIVE'
    },
    ctx,
  ) => {
    if (input.order_ids.length === 0) throw new Error('NO_ORDERS')
    const supabase = getSupabase()

    // 오더 조회
    const { data: orders, error: oErr } = await supabase
      .from('sales_orders')
      .select(
        `*,
         items:item_id ( common_name ),
         color_variants:color_id ( color_name_en ),
         business_partners:sp_id ( kr_display_name, legal_name, contact_name, contact_email, address, payment_terms, country )`,
      )
      .in('order_id', input.order_ids)
    if (oErr) throw oErr
    if (!orders || orders.length === 0) throw new Error('ORDERS_NOT_FOUND')

    // 검증: 단일 SP, 단일 브랜드
    const sps = new Set(orders.map((o) => o.sp_id))
    const brands = new Set(orders.map((o) => o.brand))
    if (sps.size > 1) throw new Error('MIXED_SP')
    if (brands.size > 1) throw new Error('MIXED_BRAND')
    const issued = orders.filter((o) => o.pi_issued)
    if (issued.length > 0) throw new Error(`ALREADY_ISSUED: ${issued.length}`)

    const bp = orders[0]?.business_partners as { country?: string } | null
    const entityCh = entityCode(null, bp?.country ?? null)

    // entity_id 결정 (필수)
    let entityId = input.entity_id ?? null
    if (!entityId) {
      const { data: ent } = await supabase
        .from('solto_entities')
        .select('entity_id')
        .eq('entity_type', entityCh === 'K' ? 'KR_LEGAL' : entityCh === 'V' ? 'VN_LEGAL' : 'KR_INDIVIDUAL')
        .limit(1)
        .maybeSingle()
      if (ent) entityId = ent.entity_id as string
    }
    if (!entityId) {
      throw new Error(`NO_ENTITY: solto_entities에 ${entityCh} 코드 entity가 없습니다.`)
    }

    // 채번
    const piNumber = await fetchNextPiNumber(supabase, entityCh)

    // 합계
    let totalAmount = 0
    let totalQty = 0
    const lines: {
      item_id: string
      color_id: string
      po_number: string | null
      qty_m: number
      unit_price: number
      total_amount: number
    }[] = []
    let currency = 'USD'
    for (const o of orders) {
      let price = Number(o.selling_price ?? 0)
      currency = o.selling_currency ?? currency
      if (!price) {
        const pr = await getActivePrice({
          item_id: o.item_id as string,
          bp_id: o.sp_id as string | null,
          qty_m: Number(o.order_qty_m ?? 0),
        })
        if (pr.success && pr.data) {
          price = pr.data.price
          currency = pr.data.currency
        }
      }
      const qty = Number(o.order_qty_m ?? 0)
      const lineAmt = price * qty
      totalAmount += lineAmt
      totalQty += qty
      lines.push({
        item_id: o.item_id as string,
        color_id: o.color_id as string,
        po_number: (o.po_number as string) ?? null,
        qty_m: qty,
        unit_price: price,
        total_amount: lineAmt,
      })
    }

    // invoices INSERT
    const today = new Date().toISOString().slice(0, 10)
    const invoiceId = crypto.randomUUID()
    const { data: pi, error: piErr } = await supabase
      .from('invoices')
      .insert({
        invoice_id: invoiceId,
        invoice_number: piNumber,
        invoice_type: 'PI',
        sp_id: input.sp_id,
        entity_id: entityId,
        invoice_date: today,
        currency,
        total_amount: totalAmount,
        payment_terms: (orders[0]?.business_partners as { payment_terms?: string } | null)?.payment_terms ?? null,
        status: input.pi_status ?? 'FIRM',
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (piErr || !pi) throw new Error(`PI insert failed: ${piErr?.message}`)

    // invoice_lines INSERT
    const linesPayload = lines.map((l) => ({ ...l, invoice_id: pi.invoice_id }))
    const { error: lErr } = await supabase.from('invoice_lines').insert(linesPayload)
    if (lErr) {
      // rollback
      await supabase.from('invoices').delete().eq('invoice_id', pi.invoice_id)
      throw new Error(`invoice_lines insert failed: ${lErr.message}`)
    }

    // sales_orders 갱신
    const { error: uErr } = await supabase
      .from('sales_orders')
      .update({
        pi_issued: true,
        pi_issued_date: today,
        pi_number: piNumber,
        invoice_number: piNumber,  // 인보이스 번호와 동일하게 시작
        updated_at: new Date().toISOString(),
        updated_by: ctx.userId ?? null,
      })
      .in('order_id', input.order_ids)
    if (uErr) {
      // rollback
      await supabase.from('invoice_lines').delete().eq('invoice_id', pi.invoice_id)
      await supabase.from('invoices').delete().eq('invoice_id', pi.invoice_id)
      throw new Error(`sales_orders update failed: ${uErr.message}`)
    }

    // events
    for (const oid of input.order_ids) {
      await logOrderEvent({
        order_id: oid,
        event_type: 'PI_ISSUED',
        user_id: ctx.userId ?? null,
        notes: `PI ${piNumber}`,
        metadata: { pi_id: pi.invoice_id, pi_number: piNumber },
      })
    }
    await logAudit({
      table_name: 'invoices',
      record_id: pi.invoice_id,
      action: 'INSERT',
      user_id: ctx.userId ?? null,
      after: pi,
      comment: `PI ${piNumber} (${input.order_ids.length} orders, ${currency} ${totalAmount.toFixed(2)})`,
    })

    revalidatePath('/pi')
    revalidatePath('/weekly')

    return {
      invoice_id: pi.invoice_id,
      invoice_number: piNumber,
      total_qty: totalQty,
      total_amount: totalAmount,
      currency,
      line_count: lines.length,
    }
  },
)

// ─────────────────────────────────────────────────
// PDF 생성 + Storage 업로드
// ─────────────────────────────────────────────────

export const renderPiPdfAndUpload = createAction(
  { requiredRoles: PI_ROLES },
  async (input: { invoice_id: string }) => {
    const supabase = getSupabase()
    const r = await getPi({ invoice_id: input.invoice_id })
    if (!r.success) throw new Error(r.error.message)
    const { pi, lines } = r.data
    const ent = pi.solto_entities as { legal_name?: string; address?: string; tax_id?: string; bank_account?: string } | null
    const bp = pi.business_partners as { legal_name?: string; address?: string; contact_name?: string; contact_email?: string; payment_terms?: string } | null

    // dynamic import — node 환경 전용
    const { renderPiPdf } = await import('@/lib/pdf/render')
    const buffer = await renderPiPdf({
      pi_number: pi.invoice_number,
      issue_date: pi.invoice_date as string,
      entity: {
        name: ent?.legal_name ?? 'SOLTO INDUSTRIES',
        address: ent?.address ?? '',
        tel: '',
        business_no: ent?.tax_id ?? undefined,
        bank_info: ent?.bank_account ?? undefined,
      },
      to: {
        legal_name: bp?.legal_name ?? '',
        address: bp?.address ?? undefined,
        attention: bp?.contact_name ?? undefined,
        contact_email: bp?.contact_email ?? undefined,
      },
      lines: lines.map((l, i) => {
        const item = l.items as { common_name?: string } | null
        const cv = l.color_variants as { color_name_en?: string } | null
        return {
          no: i + 1,
          description: item?.common_name ?? (l.item_id as string),
          color: cv?.color_name_en ?? (l.color_id as string) ?? undefined,
          qty: Number(l.qty_m ?? 0),
          unit: 'm',
          unit_price: Number(l.unit_price ?? 0),
          amount: Number(l.total_amount ?? 0),
        }
      }),
      total: {
        qty: lines.reduce((s, l) => s + Number(l.qty_m ?? 0), 0),
        amount: Number(pi.total_amount ?? 0),
        currency: pi.currency ?? 'USD',
      },
      terms: {
        payment_terms: bp?.payment_terms ?? undefined,
      },
    })

    const path = `${pi.invoice_number}.pdf`
    const { error: upErr } = await supabase.storage
      .from(PI_BUCKET)
      .upload(path, buffer, { contentType: 'application/pdf', upsert: true })
    if (upErr) throw new Error(`PDF upload failed: ${upErr.message}`)

    await supabase.from('invoices').update({ pdf_storage_path: path }).eq('invoice_id', input.invoice_id)
    return { storage_path: path }
  },
)

export const getPiPdfUrl = createAction(
  { requiredRoles: PI_ROLES },
  async (input: { invoice_id: string }) => {
    const supabase = getSupabase()
    const { data: pi } = await supabase
      .from('invoices')
      .select('pdf_storage_path')
      .eq('invoice_id', input.invoice_id)
      .single()
    if (!pi?.pdf_storage_path) throw new Error('PDF_NOT_GENERATED')
    const { data, error } = await supabase.storage
      .from(PI_BUCKET)
      .createSignedUrl(pi.pdf_storage_path, 3600)
    if (error) throw error
    return { url: data.signedUrl }
  },
)

// ─────────────────────────────────────────────────
// 이메일 발송 — pi-email-sender Edge Function 호출
// ─────────────────────────────────────────────────

export const sendPiEmail = createAction(
  { requiredRoles: PI_ROLES },
  async (
    input: {
      invoice_id: string
      to: string[]
      cc?: string[]
      subject: string
      body: string
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    // PDF가 없으면 먼저 생성
    const { data: pi } = await supabase
      .from('invoices')
      .select('pdf_storage_path, invoice_number')
      .eq('invoice_id', input.invoice_id)
      .single()
    if (!pi?.pdf_storage_path) {
      const r = await renderPiPdfAndUpload({ invoice_id: input.invoice_id })
      if (!r.success) throw new Error(r.error.message)
    }

    // Edge Function 호출
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/pi-email-sender`
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        invoice_id: input.invoice_id,
        to: input.to,
        cc: input.cc ?? [],
        subject: input.subject,
        body_html: input.body,
        sender_user_id: ctx.userId,
      }),
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Email send failed: ${text.slice(0, 300)}`)
    }
    const result = (await res.json()) as { gmail_message_id?: string }

    await supabase
      .from('invoices')
      .update({
        email_sent_at: new Date().toISOString(),
        gmail_message_id: result.gmail_message_id ?? null,
        email_to: input.to,
        email_cc: input.cc ?? [],
      })
      .eq('invoice_id', input.invoice_id)

    // order_events
    const { data: lines } = await supabase
      .from('invoice_lines')
      .select('po_number')
      .eq('invoice_id', input.invoice_id)
    const orderIds = await supabase
      .from('sales_orders')
      .select('order_id')
      .eq('pi_number', pi?.invoice_number ?? '')
    for (const o of orderIds.data ?? []) {
      await logOrderEvent({
        order_id: o.order_id,
        event_type: 'PI_EMAIL_SENT',
        user_id: ctx.userId ?? null,
        notes: `Email sent to ${input.to.join(', ')}`,
      })
    }

    return { sent: true, gmail_message_id: result.gmail_message_id ?? null }
  },
)

// ─────────────────────────────────────────────────
// PI 취소 — 발송 전만 가능
// ─────────────────────────────────────────────────

export const cancelPi = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'] },
  async (input: { invoice_id: string; reason?: string }, ctx) => {
    const supabase = getSupabase()
    const { data: pi } = await supabase
      .from('invoices')
      .select('invoice_number, email_sent_at')
      .eq('invoice_id', input.invoice_id)
      .single()
    if (!pi) throw new Error('PI_NOT_FOUND')
    if (pi.email_sent_at) throw new Error('ALREADY_SENT: cannot cancel after email sent')

    // sales_orders 롤백
    await supabase
      .from('sales_orders')
      .update({ pi_issued: false, pi_issued_date: null, pi_number: null, invoice_number: null })
      .eq('pi_number', pi.invoice_number ?? '')

    // PDF 삭제
    await supabase.storage.from(PI_BUCKET).remove([`${pi.invoice_number}.pdf`])

    // invoice_lines + invoices 삭제
    await supabase.from('invoice_lines').delete().eq('invoice_id', input.invoice_id)
    await supabase.from('invoices').delete().eq('invoice_id', input.invoice_id)

    await logAudit({
      table_name: 'invoices',
      record_id: input.invoice_id,
      action: 'DELETE',
      user_id: ctx.userId ?? null,
      comment: `PI ${pi.invoice_number} cancelled: ${input.reason ?? ''}`,
    })

    revalidatePath('/pi')
    revalidatePath('/weekly')
    return { ok: true }
  },
)
