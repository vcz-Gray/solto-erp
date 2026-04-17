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
  { requiredRoles: ['admin', 'executive', 'development', 'vn_design'] },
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

/** 가격 목록 조회 */
export const getPriceListItems = createAction(
  { requiredRoles: ['admin', 'executive', 'accounting'] },
  async (input: { item_id?: string; sp_id?: string; status?: string }) => {
    const supabase = getSupabase()
    let query = supabase
      .from('price_list_items')
      .select('*, price_lists(sp_id, brand), items(common_name)')
      .order('effective_from', { ascending: false })

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.status === 'ACTIVE') query = query.gte('effective_to', new Date().toISOString()).or('effective_to.is.null')
    // TODO: sp_id 필터 — price_lists.sp_id 조인 필터

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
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
