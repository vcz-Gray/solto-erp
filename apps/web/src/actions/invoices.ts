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
// PI 번호 → invoice_id 변환 (위클리 PI 셀 클릭 시 라우팅용)
// ─────────────────────────────────────────────────

export const lookupInvoiceIdByNumber = createAction(
  { public: true },
  async (input: { pi_number: string }) => {
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('invoices')
      .select('invoice_id')
      .eq('invoice_number', input.pi_number)
      .maybeSingle()
    if (error) throw error
    return data?.invoice_id ?? null
  },
)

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
      .eq('is_split', false)  // INT-010: 분할된 부모 라인 제외 (자식 sub-line 만 발행 대상)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500)

    if (input.brand) q = q.eq('brand', input.brand)
    if (input.sp_id) q = q.eq('sp_id', input.sp_id)

    const { data, error } = await q
    if (error) throw error

    type Row = NonNullable<typeof data>[number]
    const rows = (data ?? []) as Row[]

    // P4 (2026-05-13): PENDING/STD 차트 실제 검증 (INT-005 #39)
    // sales_orders.development_status 문자열에만 의존하던 것을
    // color_standards 테이블에서 (item_id × color_id × status='APPROVED' × not too-old) 실제 조회로 전환.
    const pairs = Array.from(
      new Set(
        rows
          .filter((r) => r.item_id && r.color_id)
          .map((r) => `${r.item_id}::${r.color_id}`),
      ),
    ).map((k) => {
      const [item_id, color_id] = k.split('::')
      return { item_id, color_id }
    })

    const fourYearsAgo = new Date()
    fourYearsAgo.setFullYear(fourYearsAgo.getFullYear() - 4)
    const fourYearsAgoStr = fourYearsAgo.toISOString().slice(0, 10)

    type StdRow = { item_id: string; color_id: string; status: string; approval_date: string | null }
    const stdMap = new Map<string, StdRow>()
    if (pairs.length > 0) {
      const itemIds = Array.from(new Set(pairs.map((p) => p.item_id).filter((v): v is string => !!v)))
      const colorIds = Array.from(new Set(pairs.map((p) => p.color_id).filter((v): v is string => !!v)))
      const { data: stds } = await supabase
        .from('color_standards')
        .select('item_id, color_id, status, approval_date')
        .in('item_id', itemIds)
        .in('color_id', colorIds)
        .is('deleted_at', null)
        .order('approval_date', { ascending: false, nullsFirst: false })
      for (const s of (stds ?? []) as unknown as StdRow[]) {
        const key = `${s.item_id}::${s.color_id}`
        if (!stdMap.has(key)) stdMap.set(key, s) // 최신 1건만
      }
    }

    return rows.map((r) => {
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string; contact_name?: string; contact_email?: string; payment_terms?: string } | null
      const item = r.items as { common_name?: string } | null
      const cv = r.color_variants as { color_name_en?: string } | null

      const std = r.item_id && r.color_id ? stdMap.get(`${r.item_id}::${r.color_id}`) : undefined
      const stdApproved = std?.status === 'APPROVED'
      const stdExpired =
        stdApproved && std?.approval_date != null && std.approval_date < fourYearsAgoStr
      const warningPending = !stdApproved
      const warningExpired = stdExpired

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
        warning_pending: warningPending,
        warning_expired: warningExpired,
        std_status: std?.status ?? null,
        std_approval_date: std?.approval_date ?? null,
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
        { count: 'estimated' },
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
         solto_entities:entity_id ( legal_name, address, tax_id, bank_account, bank_name, bank_branch, bank_address, bank_account_no, director_name, director_title )`,
      )
      .eq('invoice_id', input.invoice_id)
      .single()
    if (error) throw error

    // INT-011 §7.7 — Coach 일부 거래선 PI 에 surcharge 분리 표기. pi_surcharge_display 플래그 별도 조회 (스키마 컬럼 없을 수 있음, fail-soft)
    let piSurchargeDisplay = false
    if ((pi as { sp_id?: string }).sp_id) {
      const { data: bpFlag } = await supabase
        .from('business_partners')
        .select('pi_surcharge_display')
        .eq('bp_id', (pi as { sp_id: string }).sp_id)
        .maybeSingle()
      if (bpFlag && (bpFlag as { pi_surcharge_display?: boolean }).pi_surcharge_display) {
        piSurchargeDisplay = true
      }
    }

    const { data: lines, error: lErr } = await supabase
      .from('invoice_lines')
      .select(
        `*, items:item_id ( common_name ),
            color_variants:color_id ( color_name_en ),
            sales_orders:order_id ( po_number, confirmed_xmill, brand, base_price, surcharge )`,
      )
      .eq('invoice_id', input.invoice_id)
      .order('line_id')
    if (lErr) throw lErr

    return { pi, lines: lines ?? [], pi_surcharge_display: piSurchargeDisplay }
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
      /** INT-005 §2: PENDING/STD 만료 오더는 기본 차단. true 시 우회 (CEO/관리자 override). */
      allow_pending?: boolean
    },
    ctx,
  ) => {
    if (input.order_ids.length === 0) throw new Error('NO_ORDERS')
    const supabase = getSupabase()

    // 오더 조회 (factory 국가까지 join — 라인별 location 결정용)
    const { data: orders, error: oErr } = await supabase
      .from('sales_orders')
      .select(
        `*,
         items:item_id ( common_name ),
         color_variants:color_id ( color_name_en ),
         business_partners:sp_id ( kr_display_name, legal_name, contact_name, contact_email, address, payment_terms, country ),
         factory:factory_id ( country )`,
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

    // INT-010 §1.3/§4.5: 분할된 부모 라인은 PI 에 포함 불가 (자식 라인 단위로 발행)
    const splitParents = orders.filter(
      (o) => (o as { is_split?: boolean }).is_split === true && (o as { parent_order_id?: string | null }).parent_order_id == null,
    )
    if (splitParents.length > 0) {
      const ids = splitParents.map((o) => o.order_id).join(', ')
      throw new Error(
        `SPLIT_PARENT_NOT_ALLOWED: 분할된 부모 라인은 PI 에 포함할 수 없습니다 (자식 sub-line 을 선택하세요): ${ids}`,
      )
    }

    // INT-005 §2: PENDING / STD 만료 오더 차단 (allow_pending 우회 시 통과)
    if (!input.allow_pending) {
      const pairs = orders
        .filter((o) => o.item_id && o.color_id)
        .map((o) => ({ item_id: o.item_id as string, color_id: o.color_id as string, order_id: o.order_id as string }))
      const fourYearsAgo = new Date()
      fourYearsAgo.setFullYear(fourYearsAgo.getFullYear() - 4)
      const fyaStr = fourYearsAgo.toISOString().slice(0, 10)
      if (pairs.length > 0) {
        const { data: stds } = await supabase
          .from('color_standards')
          .select('item_id, color_id, status, approval_date')
          .in('item_id', Array.from(new Set(pairs.map((p) => p.item_id))))
          .in('color_id', Array.from(new Set(pairs.map((p) => p.color_id))))
          .is('deleted_at', null)
        const stdMap = new Map<string, { status: string; approval_date: string | null }>()
        for (const s of (stds ?? []) as { item_id: string; color_id: string; status: string; approval_date: string | null }[]) {
          stdMap.set(`${s.item_id}::${s.color_id}`, { status: s.status, approval_date: s.approval_date })
        }
        const blocked: string[] = []
        for (const p of pairs) {
          const s = stdMap.get(`${p.item_id}::${p.color_id}`)
          const approved = s?.status === 'APPROVED'
          const expired = approved && s?.approval_date != null && s.approval_date < fyaStr
          if (!approved) blocked.push(`${p.order_id} (PENDING STD)`)
          else if (expired) blocked.push(`${p.order_id} (STD expired)`)
        }
        if (blocked.length > 0) {
          throw new Error(`STD_NOT_APPROVED: ${blocked.join(', ')}`)
        }
      }
    }

    const bp = orders[0]?.business_partners as { country?: string } | null
    const entityCh = entityCode(null, bp?.country ?? null)

    // entity_id 결정 (필수)
    // entity_type 매핑: K (KR export) → CORPORATION, V (VN) → VN_DTP, G (KR domestic) → PERSONAL
    let entityId = input.entity_id ?? null
    if (!entityId) {
      const typeMap: Record<'K' | 'V' | 'G', string> = {
        K: 'CORPORATION',
        V: 'VN_DTP',
        G: 'PERSONAL',
      }
      const { data: ent } = await supabase
        .from('solto_entities')
        .select('entity_id')
        .eq('entity_type', typeMap[entityCh])
        .limit(1)
        .maybeSingle()
      if (ent) entityId = ent.entity_id as string
    }
    if (!entityId) {
      throw new Error(`NO_ENTITY: solto_entities — entity_type missing for ${entityCh} code`)
    }

    // 채번
    const piNumber = await fetchNextPiNumber(supabase, entityCh)

    // 합계
    let totalAmount = 0
    let totalQty = 0
    const lines: {
      order_id: string
      item_id: string
      color_id: string
      po_number: string | null
      qty_m: number
      unit_price: number
      total_amount: number
      location: string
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
      // 라인별 location — 공장 국가 기준. 공장 미배정 시 SP 법인 entity 추정값.
      const factoryCountry = ((o as unknown as { factory?: { country?: string } | null }).factory)?.country
      const lineLocation =
        factoryCountry === 'VN' ? 'Vietnam' : factoryCountry === 'KR' ? 'Korea' : entityCh === 'V' ? 'Vietnam' : 'Korea'
      lines.push({
        order_id: o.order_id as string,
        item_id: o.item_id as string,
        color_id: o.color_id as string,
        po_number: (o.po_number as string) ?? null,
        qty_m: qty,
        unit_price: price,
        total_amount: lineAmt,
        location: lineLocation,
      })
    }

    // invoices INSERT
    // invoice_id VARCHAR(30) — invoice_number를 그대로 PK로 사용 (UUID 36자 초과 회피).
    const today = new Date().toISOString().slice(0, 10)
    const invoiceId = piNumber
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
        status: 'ISSUED',
        pi_status: input.pi_status ?? 'FIRM',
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

    // sales_orders 갱신 — pi 메타 일괄 + D02 E04 status DRAFT → CONFIRMED 전이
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
    if (!uErr) {
      // DRAFT 인 행만 CONFIRMED 로 전이 (IN_PRODUCTION 이상 상태는 보존)
      await supabase
        .from('sales_orders')
        .update({ status: 'CONFIRMED', updated_at: new Date().toISOString() })
        .in('order_id', input.order_ids)
        .eq('status', 'DRAFT')
    }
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
    const { pi, lines, pi_surcharge_display } = r.data
    const ent = pi.solto_entities as {
      legal_name?: string
      address?: string
      tax_id?: string
      bank_account?: string
      bank_name?: string
      bank_branch?: string
      bank_address?: string
      bank_account_no?: string
      director_name?: string
      director_title?: string
    } | null
    const bp = pi.business_partners as { legal_name?: string; address?: string; contact_name?: string; contact_email?: string; payment_terms?: string } | null
    // 다라인 Bank Info — INT-008 양식 그대로 (5라인)
    const bankLines: string[] = []
    if (ent?.bank_name) bankLines.push(`BANK NAME: ${ent.bank_name}`)
    if (ent?.bank_branch) bankLines.push(`             (${ent.bank_branch})`)
    if (ent?.bank_address) bankLines.push(`ADD: ${ent.bank_address}`)
    if (ent?.bank_account_no) bankLines.push(`A/C NO: ${ent.bank_account_no}`)
    if (ent?.legal_name) bankLines.push(`             ${ent.legal_name}`)
    const bankBlock = bankLines.length > 0 ? bankLines.join('\n') : ent?.bank_account

    // dynamic import — node 환경 전용
    // 라인 location + X-MILL 추출 (sales_orders 조인)
    type LineExt = (typeof lines)[number] & {
      location?: string | null
      sales_orders?: { confirmed_xmill?: string | null; brand?: string | null } | null
    }
    const linesExt = lines as unknown as LineExt[]

    // X-MILL 최소/최대 → "Time of Shipment" 자동
    const xmillDates = linesExt
      .map((l) => l.sales_orders?.confirmed_xmill)
      .filter((d): d is string => !!d)
      .sort()
    const timeOfShipment =
      xmillDates.length > 0
        ? xmillDates.length === 1
          ? xmillDates[0]
          : `${xmillDates[0]} ~ ${xmillDates[xmillDates.length - 1]}`
        : undefined

    // 브랜드 분기 — MK 60일 / Coach·KS 90일 (BP 설정 우선)
    const brand =
      (linesExt.find((l) => l.sales_orders?.brand)?.sales_orders?.brand as string | undefined) ??
      (pi as { brand?: string }).brand
    const defaultPaymentTerms =
      brand === 'COACH' || brand === 'KS'
        ? 'T/T AFTER SHIPMENT within 90 days'
        : 'T/T AFTER SHIPMENT within 60 days'
    // BP.payment_terms가 코드("TT_60"/"TT_90")인 경우 풀텍스트로 변환
    const bpPaymentRaw = bp?.payment_terms ?? null
    const bpPaymentText =
      bpPaymentRaw && /^TT_\d+$/.test(bpPaymentRaw)
        ? `T/T AFTER SHIPMENT within ${bpPaymentRaw.slice(3)} days`
        : bpPaymentRaw

    // Location 분기 — 라인별 저장된 location 사용. fallback: entity 코드.
    const entityCode = (pi.solto_entities as { code?: string } | null)?.code as
      | 'K'
      | 'V'
      | 'G'
      | undefined
    const fallbackLocation =
      entityCode === 'V' ? 'Vietnam' : entityCode === 'G' ? 'Korea (Domestic)' : 'Korea'
    // 헤더 terms 영역엔 가장 흔한 location 표시 (혼합 시 'Korea/Vietnam')
    const uniqLocations = Array.from(
      new Set(linesExt.map((l) => l.location ?? fallbackLocation).filter(Boolean)),
    )
    const headerLocation = uniqLocations.length > 1 ? uniqLocations.join('/') : uniqLocations[0] ?? fallbackLocation

    const { renderPiPdf } = await import('@/lib/pdf/render')
    const buffer = await renderPiPdf({
      pi_number: pi.invoice_number,
      issue_date: pi.invoice_date as string,
      entity: {
        name: ent?.legal_name ?? 'SOLTO INDUSTRIES CO., LTD.',
        address: ent?.address ?? '4/5 Floor, KAIMA BLDG, 14, Teheran-ro 81-gil, Gangnam-gu, Seoul, Republic of Korea, 06168',
        tel: '(822) 2658-2042',
        fax: '(822) 2658-3717',
        business_no: ent?.tax_id ?? undefined,
        bank_info: bankBlock ?? undefined,
      },
      to: {
        legal_name: bp?.legal_name ?? '',
        address: bp?.address ?? undefined,
        attention: bp?.contact_name ?? undefined,
        contact_email: bp?.contact_email ?? undefined,
        po_numbers: Array.from(
          new Set(linesExt.map((l) => l.po_number).filter((p): p is string => !!p)),
        ),
      },
      pi_status: ((pi as unknown as { pi_status?: 'FIRM' | 'TENTATIVE' }).pi_status) ?? 'FIRM',
      lines: linesExt.map((l, i) => {
        const item = l.items as { common_name?: string } | null
        const cv = l.color_variants as { color_name_en?: string } | null
        const so = l.sales_orders as { confirmed_xmill?: string | null; brand?: string | null; base_price?: number | null; surcharge?: number | null } | null
        const finalPrice = Number(l.unit_price ?? 0)
        const basePrice = so?.base_price != null ? Number(so.base_price) : undefined
        const surcharge = so?.surcharge != null ? Number(so.surcharge) : undefined
        return {
          no: i + 1,
          location: l.location ?? fallbackLocation,
          description: item?.common_name ?? (l.item_id as string),
          color: cv?.color_name_en ?? (l.color_id as string) ?? undefined,
          qty: Number(l.qty_m ?? 0),
          unit: 'm',
          unit_price: finalPrice,
          amount: Number(l.total_amount ?? 0),
          x_mill_date: so?.confirmed_xmill ?? undefined,
          // INT-011 §7.7 — Coach 일부 거래선 surcharge 분리 표기
          show_surcharge_breakdown: pi_surcharge_display && basePrice != null && surcharge != null && surcharge !== 0,
          base_price: basePrice,
          surcharge,
        }
      }),
      total: {
        qty: linesExt.reduce((s, l) => s + Number(l.qty_m ?? 0), 0),
        amount: Number(pi.total_amount ?? 0),
        currency: pi.currency ?? 'USD',
      },
      // INT-008 #66~68 — 9개 조건 자동 채움 (실제 양식 매칭)
      // payment_terms BP 마스터 코드(TT_60 등) → 풀텍스트 변환
      terms: {
        location: headerLocation,
        price_term: 'FOB',
        time_of_shipment: timeOfShipment,
        payment_terms: bpPaymentText ?? defaultPaymentTerms,
        validity: `Good until THE END OF ${new Date().getFullYear()}`,
        inspection: '',
        packing: 'Standard export packing (Loose packing)',
        manufacturer: '',
        additional_conditions: 'Shipment tolerance for quantity & amount is +3% acceptable',
        bank: bankBlock ?? undefined,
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
// Excel 다운로드 — PI 라인 (INT-005 MK오더팀 #2)
// ─────────────────────────────────────────────────

export const exportPiExcel = createAction(
  { requiredRoles: PI_ROLES },
  async (input: { invoice_id: string }) => {
    const r = await getPi({ invoice_id: input.invoice_id })
    if (!r.success) throw new Error(r.error.message)
    const { pi, lines } = r.data
    const XLSX = await import('xlsx')

    const ent = pi.solto_entities as { legal_name?: string; address?: string; bank_account?: string } | null
    const bp = pi.business_partners as { legal_name?: string; contact_name?: string; payment_terms?: string } | null
    type LineExt = (typeof lines)[number] & {
      sales_orders?: { confirmed_xmill?: string | null; po_number?: string | null; brand?: string | null } | null
    }
    const linesExt = lines as unknown as LineExt[]

    const brand = (linesExt.find((l) => l.sales_orders?.brand)?.sales_orders?.brand as string | undefined) ?? 'MK'
    const defaultPaymentTerms =
      brand === 'COACH' || brand === 'KS'
        ? 'T/T AFTER SHIPMENT within 90 days'
        : 'T/T AFTER SHIPMENT within 60 days'

    const headerRows: (string | number)[][] = [
      ['SOLTO INDUSTRIES CO., LTD.'],
      [ent?.legal_name ?? ''],
      [],
      ['PROFORMA INVOICE'],
      ['PI #', pi.invoice_number, 'Date', String(pi.invoice_date ?? '')],
      ['TO', bp?.legal_name ?? '', 'ATTN', bp?.contact_name ?? ''],
      [],
      ['No', 'Location', 'PO #', 'Description', 'Color', 'Qty (m)', 'Unit', 'U/Price', 'Amount', 'X-MILL Date'],
    ]
    const dataRows = linesExt.map((l, i) => {
      const item = l.items as { common_name?: string } | null
      const cv = l.color_variants as { color_name_en?: string } | null
      return [
        i + 1,
        'Korea',
        l.sales_orders?.po_number ?? '',
        item?.common_name ?? '',
        cv?.color_name_en ?? '',
        Number(l.qty_m ?? 0),
        'm',
        Number(l.unit_price ?? 0),
        Number(l.total_amount ?? 0),
        l.sales_orders?.confirmed_xmill ?? '',
      ]
    })
    const totalRow = [
      '', '', '', 'TOTAL', '',
      linesExt.reduce((s, l) => s + Number(l.qty_m ?? 0), 0),
      'm', '',
      Number(pi.total_amount ?? 0),
      pi.currency ?? 'USD',
    ]
    const termsRows: (string | number)[][] = [
      [],
      ['TERMS & CONDITIONS'],
      ['1. Price term', 'FOB'],
      ['2. Time of Shipment', linesExt.map((l) => l.sales_orders?.confirmed_xmill).filter(Boolean).sort().join(' ~ ')],
      ['3. Terms of Payment', bp?.payment_terms ?? defaultPaymentTerms],
      ['4. Terms of validity', `Good until THE END OF ${new Date().getFullYear()}`],
      ['5. Inspection', 'In factory before shipment by buyer'],
      ['6. Packing', 'Standard export packing (Loose packing)'],
      ['7. Manufacturer', ent?.legal_name ?? 'SOLTO INDUSTRIES CO., LTD.'],
      ['9. Additional Conditions', 'Shipment tolerance for quantity & amount is +2% acceptable'],
      [],
      ['Bank Info', ent?.bank_account ?? ''],
    ]

    const ws = XLSX.utils.aoa_to_sheet([...headerRows, ...dataRows, totalRow, ...termsRows])
    ws['!cols'] = [
      { wch: 5 }, { wch: 10 }, { wch: 18 }, { wch: 36 }, { wch: 18 },
      { wch: 10 }, { wch: 5 }, { wch: 10 }, { wch: 14 }, { wch: 14 },
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'PI')
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    return {
      filename: `${pi.invoice_number}.xlsx`,
      base64: Buffer.from(new Uint8Array(buf)).toString('base64'),
      mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }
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

    // sales_orders 롤백 — CONFIRMED 였던 행만 DRAFT 로 되돌리고 pi 메타 클리어
    await supabase
      .from('sales_orders')
      .update({ status: 'DRAFT', updated_at: new Date().toISOString() })
      .eq('pi_number', pi.invoice_number ?? '')
      .eq('status', 'CONFIRMED')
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
