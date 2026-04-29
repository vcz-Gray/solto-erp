'use server'

/**
 * 마스터 데이터 Server Actions — D09 Screen M1
 * 참조: D04 §1 items/item_aliases/color_variants/business_partners/price_lists
 *
 * 패턴:
 *   export const actionName = createAction({ ...options }, async (input, ctx) => { ... })
 *   - input: zod로 검증 (TODO: 스키마 추가)
 *   - ctx: UserContext (자동 인증/권한)
 *   - return: 비즈니스 데이터 (createAction이 ActionResult<T>로 감쌈)
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import { createServiceRoleClient } from '@solto/supabase/admin'
import type { Database } from '@solto/supabase'
import { logAudit } from '@/lib/audit'

// 개발 중: service role 사용 (RLS 우회). 인증 구현 후 createServerSupabaseClient로 전환
const getSupabase = () => createServiceRoleClient()

// Insert/Update 타입 alias — DB 타입과 1:1
type ItemInsert = Database['public']['Tables']['items']['Insert']
type ItemUpdate = Database['public']['Tables']['items']['Update']
type AliasInsert = Database['public']['Tables']['item_aliases']['Insert']
type BPInsert = Database['public']['Tables']['business_partners']['Insert']

// ============================================================
// 아이템
// ============================================================

/** 아이템 목록 조회 (필터/검색/페이지네이션) */
// TODO: 인증 구현 후 public: false + requiredRoles 복원
export const getItems = createAction(
  { public: true },
  async (input: { search?: string; material_type?: string; status?: string; page?: number; pageSize?: number }) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 50
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let query = supabase
      .from('items')
      .select('*', { count: 'exact' })
      .order('common_name')
      .range(from, to)

    if (input.material_type) query = query.eq('material_type', input.material_type)
    if (input.status) query = query.eq('status', input.status)
    if (input.search) query = query.or(`common_name.ilike.%${input.search}%,item_id.ilike.%${input.search}%`)

    const { data, count, error } = await query
    if (error) throw error
    return { items: data ?? [], total: count ?? 0, page, pageSize }
  }
)

/** 아이템 상세 조회 (+ aliases + colors) */
// TODO: 인증 구현 후 public: false + requiredRoles 복원
export const getItemDetail = createAction(
  { public: true },
  async (input: { item_id: string }) => {
    const supabase = getSupabase()

    const [itemRes, aliasRes, colorRes] = await Promise.all([
      supabase.from('items').select('*').eq('item_id', input.item_id).single(),
      supabase.from('item_aliases').select('*').eq('item_id', input.item_id).order('context_type'),
      supabase.from('color_variants').select('*').eq('item_id', input.item_id).order('color_name_en'),
    ])

    if (itemRes.error) throw itemRes.error
    return {
      item: itemRes.data,
      aliases: aliasRes.data ?? [],
      colors: colorRes.data ?? [],
    }
  }
)

/** 아이템 생성 — D04 §1.1 items 전체 필드 */
export const createItem = createAction(
  { requiredRoles: ['admin'], auditAction: 'item.create' },
  async (input: {
    item_id: string
    common_name: string
    material_type: string
    thickness_mm?: number | null
    weight_gsm?: number | null
    full_width_cm?: number | null
    cutable_width_cm?: number | null
    composition?: string | null
    backing_type?: string | null
    backing_code?: string | null
    film_code?: string | null
    pattern_scale?: string | null
    has_script?: string | null
    hs_code: string
    country_of_origin: string
    old_cm_number?: string | null
    new_cm_number?: string | null
    m_per_roll?: number | null
    kg_per_roll?: number | null
    kg_per_m?: number | null
    pdt_leadtime_weeks?: number | null
  }, ctx) => {
    const supabase = getSupabase()
    // NOTE: nullable 필드는 undefined 전달 시 DB default(null) 적용
    // supabase gen types 재생성 후 as 단언 제거 가능
    const { data, error } = await supabase.from('items').insert({
      ...input,
      created_by: ctx.userId,
      updated_by: ctx.userId,
    }).select().single()
    if (error) throw error
    return data
  }
)

/** 아이템 수정 */
export const updateItem = createAction(
  { requiredRoles: ['admin'], auditAction: 'item.update' },
  async (input: {
    item_id: string
    common_name?: string
    material_type?: string
    thickness_mm?: number | null
    full_width_cm?: number | null
    status?: string
    // 나머지 필드도 동일 패턴으로 추가 가능
  }, ctx) => {
    const { item_id, ...updates } = input
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('items')
      .update({ ...updates, updated_by: ctx.userId })
      .eq('item_id', item_id)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 아이템 Alias
// ============================================================

/** Alias 추가 — PO 파싱 시 자동 매칭의 핵심 */
export const createItemAlias = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order'], auditAction: 'alias.create' },
  async (input: { item_id: string; alias_name: string; context_type: string; context_id: string; alias_type?: string }) => {
    const supabase = getSupabase()
    const { data, error } = await supabase.from('item_aliases').insert({
      item_id: input.item_id,
      alias_name: input.alias_name,
      context_type: input.context_type,
      context_id: input.context_id,
      alias_code: null,
      alias_type: input.alias_type ?? 'COMMON_NAME',
    }).select().single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 거래선 (Business Partners / SP)
// ============================================================

/** 거래선 목록 조회 */
export const getBusinessPartners = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'shipping', 'accounting'] },
  async (input: { search?: string; bp_type?: string; country?: string; page?: number; pageSize?: number }) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 50
    const from = (page - 1) * pageSize

    let query = supabase
      .from('business_partners')
      .select('*', { count: 'exact' })
      .order('kr_display_name')
      .range(from, from + pageSize - 1)

    if (input.bp_type) query = query.eq('bp_type', input.bp_type)
    if (input.country) query = query.eq('country', input.country)
    if (input.search) query = query.or(`legal_name.ilike.%${input.search}%,kr_display_name.ilike.%${input.search}%`)

    const { data, count, error } = await query
    if (error) throw error
    return { partners: data ?? [], total: count ?? 0, page, pageSize }
  }
)

/** 거래선 생성 */
export const createBusinessPartner = createAction(
  { requiredRoles: ['admin'], auditAction: 'bp.create' },
  async (input: {
    bp_id: string
    bp_type: string
    legal_name: string
    kr_display_name: string
    country: string
    // TODO: vn_display_name, parent_bp_id, payment_terms 등 D04 §1.4 참조
  }) => {
    const supabase = getSupabase()
    const { data, error } = await supabase.from('business_partners').insert({
      ...input,
      bp_level: 'ENTITY',
    }).select().single()
    if (error) throw error
    return data
  }
)

// ============================================================
// 컬러 Variant
// ============================================================

/** 컬러 목록 조회 (아이템별 필터) */
export const getColorVariants = createAction(
  {
    requiredRoles: [
      'admin',
      'executive',
      'development',
      'vn_design',
      'mk_order',
      'coach_order',
      'vn_pdt_mk',
      'vn_sales',
      'shipping',
      'accounting',
    ],
  },
  async (input: { item_id?: string; search?: string }) => {
    const supabase = getSupabase()
    let query = supabase.from('color_variants').select('*, items(common_name)').order('color_name_en')

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.search) query = query.or(`color_name_en.ilike.%${input.search}%,coach_p_code.ilike.%${input.search}%`)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// ============================================================
// 가격 (Price Lists)
// ============================================================

// ============================================================
// 가격 (price_lists + price_list_items) — D09 §M1.4 + §3435
// 다차원: item × bp(SP) × destination_country × incoterm × price_source × min_qty
// 유효기간은 price_lists 헤더(valid_from / valid_to)에서 관리
// ============================================================

export interface PriceListItemRow {
  pli_id: number
  price_list_id: string
  item_id: string
  bp_id: string | null
  destination_country: string | null
  incoterm: string | null
  price: number
  min_qty: number | null
  price_source: string
  // join 필드
  item_name: string | null
  sp_name: string | null
  price_list_type: string | null
  currency: string | null
  valid_from: string | null
  valid_to: string | null
  is_active: boolean
}

/** 가격 목록 조회 (인덱스 화면) */
export const getPriceListItems = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting'] },
  async (input: {
    search?: string
    item_id?: string
    bp_id?: string
    price_list_type?: string  // SELLING / BUYING / FACTORY / FOB / CNF_SEA / ...
    price_source?: string      // NEW / ML / CARRY_OVER / SURCHARGE
    status?: 'all' | 'active' | 'expired'
    page?: number
    pageSize?: number
  }) => {
    const supabase = getSupabase()
    const page = input.page ?? 1
    const pageSize = input.pageSize ?? 100
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    let q = supabase
      .from('price_list_items')
      .select(
        `
        pli_id, price_list_id, item_id, bp_id, destination_country, incoterm,
        price, min_qty, price_source,
        items:item_id ( common_name ),
        business_partners:bp_id ( kr_display_name, legal_name ),
        price_lists!inner (
          price_list_id, price_list_type, currency, valid_from, valid_to, description
        )
      `,
        { count: 'exact' },
      )
      .range(from, to)

    if (input.item_id) q = q.eq('item_id', input.item_id)
    if (input.bp_id) q = q.eq('bp_id', input.bp_id)
    if (input.price_source) q = q.eq('price_source', input.price_source)
    if (input.price_list_type) q = q.eq('price_lists.price_list_type', input.price_list_type)

    const today = new Date().toISOString().slice(0, 10)
    if (input.status === 'active') {
      q = q.lte('price_lists.valid_from', today).or(`valid_to.is.null,valid_to.gte.${today}`, { foreignTable: 'price_lists' })
    } else if (input.status === 'expired') {
      q = q.lt('price_lists.valid_to', today)
    }

    const { data, error, count } = await q
    if (error) throw error

    type Row = NonNullable<typeof data>[number]
    const today2 = new Date().toISOString().slice(0, 10)
    const rows: PriceListItemRow[] = (data ?? []).map((r: Row) => {
      const items = r.items as { common_name?: string } | null
      const bp = r.business_partners as { kr_display_name?: string; legal_name?: string } | null
      const pl = r.price_lists as { valid_from?: string; valid_to?: string | null; price_list_type?: string; currency?: string } | null
      const valid_from = pl?.valid_from ?? null
      const valid_to = pl?.valid_to ?? null
      const is_active =
        (!valid_from || valid_from <= today2) && (!valid_to || valid_to >= today2)
      return {
        pli_id: r.pli_id,
        price_list_id: r.price_list_id,
        item_id: r.item_id,
        bp_id: r.bp_id,
        destination_country: r.destination_country,
        incoterm: r.incoterm,
        price: Number(r.price),
        min_qty: r.min_qty,
        price_source: r.price_source ?? 'NEW',
        item_name: items?.common_name ?? null,
        sp_name: bp?.kr_display_name ?? bp?.legal_name ?? null,
        price_list_type: pl?.price_list_type ?? null,
        currency: pl?.currency ?? null,
        valid_from,
        valid_to,
        is_active,
      }
    })

    // text search (item_name 또는 sp_name)
    const filtered = input.search
      ? rows.filter((r) => {
          const s = input.search!.toLowerCase()
          return (
            r.item_name?.toLowerCase().includes(s) ||
            r.item_id.toLowerCase().includes(s) ||
            r.sp_name?.toLowerCase().includes(s) ||
            r.bp_id?.toLowerCase().includes(s)
          )
        })
      : rows

    return { items: filtered, total: count ?? filtered.length, page, pageSize }
  },
)

/** 가격 헤더(price_list) 신규 생성 — 다차원 단가 그룹 */
export const createPriceList = createAction(
  { requiredRoles: ['admin', 'accounting'] },
  async (
    input: {
      price_list_id: string
      price_list_type: string
      currency: string
      valid_from: string
      valid_to?: string | null
      description?: string
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('price_lists')
      .insert({
        price_list_id: input.price_list_id,
        price_list_type: input.price_list_type,
        currency: input.currency,
        valid_from: input.valid_from,
        valid_to: input.valid_to ?? null,
        description: input.description ?? null,
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error
    return data
  },
)

/** 가격 라인 추가/수정 (upsert by UNIQUE 키) — audit_log 자동 기록 */
export const upsertPriceListItem = createAction(
  { requiredRoles: ['admin', 'accounting'] },
  async (
    input: {
      pli_id?: number
      price_list_id: string
      item_id: string
      bp_id?: string | null
      destination_country?: string | null
      incoterm?: string | null
      price: number
      min_qty?: number | null
      price_source: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE'
    },
    ctx,
  ) => {
    const supabase = getSupabase()
    const payload = {
      price_list_id: input.price_list_id,
      item_id: input.item_id,
      bp_id: input.bp_id ?? null,
      destination_country: input.destination_country ?? null,
      incoterm: input.incoterm ?? null,
      price: input.price,
      min_qty: input.min_qty ?? null,
      price_source: input.price_source,
    }
    if (input.pli_id != null) {
      // 변경 전 값 조회 (감사용)
      const { data: before } = await supabase
        .from('price_list_items')
        .select('*')
        .eq('pli_id', input.pli_id)
        .single()
      const { data, error } = await supabase
        .from('price_list_items')
        .update(payload)
        .eq('pli_id', input.pli_id)
        .select()
        .single()
      if (error) throw error
      await logAudit({
        table_name: 'price_list_items',
        record_id: String(input.pli_id),
        action: 'UPDATE',
        user_id: ctx.userId ?? null,
        before: before ?? undefined,
        after: data ?? undefined,
      })
      return data
    } else {
      const { data, error } = await supabase
        .from('price_list_items')
        .insert(payload)
        .select()
        .single()
      if (error) throw error
      if (data) {
        await logAudit({
          table_name: 'price_list_items',
          record_id: String(data.pli_id),
          action: 'INSERT',
          user_id: ctx.userId ?? null,
          after: data,
        })
      }
      return data
    }
  },
)

/** 가격 항목 삭제 — audit_log 자동 기록 (운영은 헤더의 valid_to 만료가 권장) */
export const deletePriceListItem = createAction(
  { requiredRoles: ['admin'] },
  async (input: { pli_id: number }, ctx) => {
    const supabase = getSupabase()
    const { data: before } = await supabase
      .from('price_list_items')
      .select('*')
      .eq('pli_id', input.pli_id)
      .single()
    const { error } = await supabase.from('price_list_items').delete().eq('pli_id', input.pli_id)
    if (error) throw error
    if (before) {
      await logAudit({
        table_name: 'price_list_items',
        record_id: String(input.pli_id),
        action: 'DELETE',
        user_id: ctx.userId ?? null,
        before,
      })
    }
    return { ok: true }
  },
)

/** price_list 헤더 만료 (valid_to 설정) — 한 번에 그 헤더에 속한 모든 라인 만료 */
export const expirePriceList = createAction(
  { requiredRoles: ['admin', 'accounting'] },
  async (input: { price_list_id: string; expire_on?: string }) => {
    const supabase = getSupabase()
    const expireOn = input.expire_on ?? new Date().toISOString().slice(0, 10)
    const { data, error } = await supabase
      .from('price_lists')
      .update({ valid_to: expireOn })
      .eq('price_list_id', input.price_list_id)
      .select()
      .single()
    if (error) throw error
    return data
  },
)

/**
 * 활성 단가 자동 조회 — PI / 위클리에서 호출
 *
 * 우선순위 (가장 구체적 → 일반):
 *   1. SURCHARGE (있으면 가산용)
 *   2. NEW + (item, bp 정확 매치 + qty 충족 + incoterm 매치 + destination 매치)
 *   3. CARRY_OVER (이월)
 *   4. NEW + (bp 무관, brand 디폴트 가격)
 *
 * 반환: 1개 항목 (없으면 null)
 */
export const getActivePrice = createAction(
  { public: true },  // 내부 헬퍼 — PI 발행/위클리에서 호출
  async (input: {
    item_id: string
    bp_id?: string | null
    qty_m?: number
    destination_country?: string | null
    incoterm?: string | null
    price_list_type?: string  // 기본: SELLING (PI/위클리), BUYING(매입), FACTORY 등
  }): Promise<{
    pli_id: number
    price: number
    currency: string
    price_source: string
    price_list_id: string
  } | null> => {
    const supabase = getSupabase()
    const today = new Date().toISOString().slice(0, 10)
    const desiredType = input.price_list_type ?? 'SELLING'

    // 후보 라인 조회
    let q = supabase
      .from('price_list_items')
      .select(
        `pli_id, price, price_source, price_list_id, bp_id, min_qty, destination_country, incoterm,
         price_lists!inner ( price_list_type, currency, valid_from, valid_to )`,
      )
      .eq('item_id', input.item_id)
      .eq('price_lists.price_list_type', desiredType)
      .lte('price_lists.valid_from', today)

    const { data, error } = await q
    if (error) throw error

    type Cand = NonNullable<typeof data>[number]
    const today2 = today
    const valid = (data ?? []).filter((r: Cand) => {
      const pl = r.price_lists as { valid_to?: string | null; currency?: string }
      return !pl?.valid_to || pl.valid_to >= today2
    })

    // 가장 구체적인 매치 점수
    function score(r: Cand): number {
      let s = 0
      if (input.bp_id && r.bp_id === input.bp_id) s += 100
      else if (!r.bp_id) s += 10  // 디폴트 가격
      else return -1  // bp 미스매치 (다른 SP 전용가) → 제외
      if (input.destination_country && r.destination_country === input.destination_country) s += 50
      else if (!r.destination_country) s += 5
      else return -1
      if (input.incoterm && r.incoterm === input.incoterm) s += 25
      else if (!r.incoterm) s += 2
      else return -1
      if (input.qty_m != null && r.min_qty != null) {
        if (input.qty_m >= r.min_qty) s += r.min_qty
        else return -1  // 최소수량 미달
      }
      // 우선순위: SURCHARGE > NEW > CARRY_OVER > ML
      const sourcePri: Record<string, number> = { SURCHARGE: 4, NEW: 3, CARRY_OVER: 2, ML: 1 }
      s += (sourcePri[r.price_source ?? 'NEW'] ?? 0) * 1000
      return s
    }

    const ranked = valid
      .map((r: Cand) => ({ r, s: score(r) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)

    if (ranked.length === 0) return null
    const top = ranked[0]!.r
    const pl = top.price_lists as { currency?: string }
    return {
      pli_id: top.pli_id,
      price: Number(top.price),
      currency: pl?.currency ?? 'USD',
      price_source: top.price_source ?? 'NEW',
      price_list_id: top.price_list_id,
    }
  },
)

/** 가격 변경 이력 (audit_log 기반) */
export const getPriceHistory = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting'] },
  async (input: { item_id?: string; bp_id?: string; pli_id?: number; limit?: number }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('audit_log')
      .select('*')
      .eq('table_name', 'price_list_items')
      .order('created_at', { ascending: false })
      .limit(input.limit ?? 100)

    if (input.pli_id != null) q = q.eq('record_id', String(input.pli_id))
    // item_id / bp_id 필터는 metadata 검색 — JSONB 검사
    const { data, error } = await q
    if (error) throw error
    let rows = data ?? []
    if (input.item_id || input.bp_id) {
      rows = rows.filter((r) => {
        const cf = (r.changed_fields ?? {}) as { before?: Record<string, unknown>; after?: Record<string, unknown> }
        const after = cf.after ?? {}
        const before = cf.before ?? {}
        if (input.item_id && after.item_id !== input.item_id && before.item_id !== input.item_id) return false
        if (input.bp_id && after.bp_id !== input.bp_id && before.bp_id !== input.bp_id) return false
        return true
      })
    }
    return rows
  },
)

/** SP 옵션 조회 (드롭다운용) — bp_type 필터 */
export const getSuppliersForSelect = createAction(
  { public: true },
  async (input: { bp_type?: string; limit?: number }) => {
    const supabase = getSupabase()
    let q = supabase
      .from('business_partners')
      .select('bp_id, kr_display_name, legal_name, bp_type, country')
      .order('kr_display_name')
      .limit(input.limit ?? 200)
    if (input.bp_type) q = q.eq('bp_type', input.bp_type)
    const { data, error } = await q
    if (error) throw error
    return data ?? []
  },
)

// ============================================================
// 코드 마스터 (룩업)
// ============================================================

/** 코드 마스터 카테고리별 조회 — 전 화면에서 사용 */
export const getCodeMaster = createAction(
  { public: true }, // 코드 마스터는 인증 없이 조회 가능
  async (input: { category?: string }) => {
    const supabase = getSupabase()
    let query = supabase
      .from('code_master')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')

    if (input.category) query = query.eq('category', input.category)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)
