'use server'

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

// ============================================================
// 컬러 트라이얼 — D04e §5 / D09e §5
// ============================================================

const TRIALS_READ = ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_pdt_mk', 'vn_dev']
const TRIALS_WRITE = ['admin', 'mk_order', 'coach_order', 'development']

export const getColorTrials = createAction(
  { requiredRoles: TRIALS_READ },
  async (input: {
    brand?: string
    status?: string
    season?: string
    division?: string
    status_color?: string
    dev_stage?: string
    approver?: string
    item_id?: string
    color_id?: string
  }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('color_trials')
      .select(`*,
               items:item_id ( common_name ),
               color_variants:color_id ( color_name_en, pantone_code, base_color )`)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (input.brand) query = query.eq('brand', input.brand)
    if (input.status) query = query.eq('status', input.status)
    if (input.season) query = query.eq('season', input.season)
    if (input.division) query = query.eq('division', input.division)
    if (input.status_color) query = query.eq('status_color', input.status_color)
    if (input.dev_stage) query = query.eq('dev_stage', input.dev_stage)
    if (input.approver) query = query.ilike('approver', `%${input.approver}%`)
    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.color_id) query = query.eq('color_id', input.color_id)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

// 시즌별 4단계 × 4사업부 KPI
export const getTrialKpi = createAction(
  { requiredRoles: TRIALS_READ },
  async (input: { season: string; brand?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('color_trials')
      .select('status_color, division, dev_stage, trial_number, approver')
      .eq('season', input.season)
      .is('deleted_at', null)
    if (input.brand) query = query.eq('brand', input.brand)
    const { data, error } = await query
    if (error) throw error

    const byStatus = { DROP_HOLD: 0, PENDING_TRIAL: 0, SENT_OUT: 0, APPROVED: 0 } as Record<string, number>
    const byDivision = { OUTLET: 0, MAINLINE: 0, AW: 0, CDLOD: 0 } as Record<string, number>
    const byDevStage = { PROTO: 0, LINE_OPENING: 0, DP2: 0, MW: 0 } as Record<string, number>
    const byLabDipRound = { 1: 0, 2: 0, 3: 0, 4: 0 } as Record<number, number>
    const byApprover: Record<string, number> = {}
    let total = 0
    for (const r of data ?? []) {
      const s = (r.status_color ?? '').toUpperCase()
      if (s in byStatus) byStatus[s] = (byStatus[s] ?? 0) + 1
      const d = (r.division ?? '').toUpperCase()
      if (d in byDivision) byDivision[d] = (byDivision[d] ?? 0) + 1
      const ds = (r.dev_stage ?? '').toUpperCase()
      if (ds in byDevStage) byDevStage[ds] = (byDevStage[ds] ?? 0) + 1
      const tn = r.trial_number ?? 0
      if (tn >= 1 && tn <= 4) byLabDipRound[tn] = (byLabDipRound[tn] ?? 0) + 1
      const ap = (r.approver ?? '').trim()
      if (ap) byApprover[ap] = (byApprover[ap] ?? 0) + 1
      total += 1
    }
    return { byStatus, byDivision, byDevStage, byLabDipRound, byApprover, total }
  }
)

// 트라이얼 events 타임라인
export const getTrialEvents = createAction(
  { requiredRoles: TRIALS_READ },
  async (input: { trial_id: number }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('color_trial_events')
      .select(`*, user_profiles:created_by ( display_name )`)
      .eq('trial_id', input.trial_id)
      .order('event_date', { ascending: true })
    if (error) throw error
    return data ?? []
  }
)

export const addTrialEvent = createAction(
  { requiredRoles: TRIALS_WRITE },
  async (
    input: {
      trial_id: number
      event_date: string
      event_type: string
      trial_no?: number | null
      options?: string | null
      destination?: string | null
      notes_en?: string | null
      notes_ko?: string | null
    },
    ctx,
  ) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('color_trial_events')
      .insert({
        trial_id: input.trial_id,
        event_date: input.event_date,
        event_type: input.event_type,
        trial_no: input.trial_no ?? null,
        options: input.options ?? null,
        destination: input.destination ?? null,
        notes_en: input.notes_en ?? null,
        notes_ko: input.notes_ko ?? null,
        created_by: ctx.userId ?? null,
      })
      .select()
      .single()
    if (error) throw error
    return data
  }
)

// 트라이얼 코멘트 스레드
export const getTrialComments = createAction(
  { requiredRoles: TRIALS_READ },
  async (input: { trial_id: number }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('color_trial_comments')
      .select(`*, user_profiles:author_id ( display_name, avatar_url )`)
      .eq('trial_id', input.trial_id)
      .order('created_at', { ascending: true })
    if (error) throw error
    return data ?? []
  }
)

export const addTrialComment = createAction(
  { requiredRoles: TRIALS_WRITE },
  async (
    input: { trial_id: number; parent_id?: number | null; body: string },
    ctx,
  ) => {
    if (!input.body?.trim()) throw new Error('BODY_REQUIRED')
    if (!ctx.userId) throw new Error('AUTH_REQUIRED')
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('color_trial_comments')
      .insert({
        trial_id: input.trial_id,
        parent_id: input.parent_id ?? null,
        author_id: ctx.userId,
        body: input.body.trim(),
      })
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const toggleCommentReaction = createAction(
  { requiredRoles: TRIALS_READ },
  async (input: { comment_id: number; emoji: 'like' | 'celebrate' }, ctx) => {
    if (!ctx.userId) throw new Error('AUTH_REQUIRED')
    const supabase = await createServerSupabaseClient()
    const { data: cur, error: e1 } = await supabase
      .from('color_trial_comments')
      .select('reactions')
      .eq('comment_id', input.comment_id)
      .single()
    if (e1) throw e1
    const reactions = (cur.reactions as Record<string, string[]> | null) ?? {}
    const arr = reactions[input.emoji] ?? []
    const exists = arr.includes(ctx.userId)
    const next = exists ? arr.filter((u) => u !== ctx.userId) : [...arr, ctx.userId]
    reactions[input.emoji] = next
    const { error: e2 } = await supabase
      .from('color_trial_comments')
      .update({ reactions })
      .eq('comment_id', input.comment_id)
    if (e2) throw e2
    return { reactions }
  }
)

export const resolveComment = createAction(
  { requiredRoles: TRIALS_WRITE },
  async (input: { comment_id: number; resolved: boolean }, ctx) => {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase
      .from('color_trial_comments')
      .update({
        resolved: input.resolved,
        resolved_by: input.resolved ? ctx.userId ?? null : null,
        resolved_at: input.resolved ? new Date().toISOString() : null,
      })
      .eq('comment_id', input.comment_id)
    if (error) throw error
    return { ok: true }
  }
)

// 트라이얼 행 상태/사업부 등 inline 편집
const TRIAL_EDITABLE = new Set([
  'status_color',
  'division',
  'proto_factory_code',
  'mkt_factory_code',
  'projection_id',
  'previous_pantone',
  'swatch_image_url',
])

export const updateTrialField = createAction(
  { requiredRoles: TRIALS_WRITE },
  async (input: { trial_id: number; field: string; value: unknown }, ctx) => {
    if (!TRIAL_EDITABLE.has(input.field)) {
      throw new Error(`FIELD_NOT_EDITABLE: ${input.field}`)
    }
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('color_trials')
      .update({
        [input.field]: input.value,
        updated_at: new Date().toISOString(),
        created_by: ctx.userId ?? undefined,
      })
      .eq('trial_id', input.trial_id)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const getTestResults = createAction(
  { requiredRoles: ['admin', 'development', 'vn_pdt_quality', 'vn_pdt_mk', 'executive'] },
  async (input: { item_id?: string; test_lab?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('test_results')
      .select('*')
      .order('test_date', { ascending: false })

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.test_lab) query = query.eq('test_lab', input.test_lab)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

export const getNonConformances = createAction(
  { requiredRoles: ['admin', 'development', 'vn_pdt_quality', 'shipping', 'executive'] },
  async (input: { stage?: string; status?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('non_conformances')
      .select('*')
      .order('detected_at', { ascending: false })

    if (input.stage) query = query.eq('stage', input.stage)
    if (input.status) query = query.eq('status', input.status)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

export const getMLInventory = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'vn_pdt_mk', 'vn_pdt_quality', 'executive'] },
  async (input: { item_id?: string; has_stock?: boolean }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('ml_inventory')
      .select('*')
      .order('item_id')

    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.has_stock) query = query.gt('current_qty_m', 0)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

export const getFdsList = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_pdt_mk', 'vn_design'] },
  async (input: { item_id?: string; season?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('fabric_detail_sheets')
      .select('*, items:item_id(item_id, common_name)')
      .order('fds_id', { ascending: false })
    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.season) query = query.eq('valid_from_season', input.season)
    const { data, error } = await query
    if (error) throw error
    return data ?? []
  }
)

export const getFdsCnfPrices = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_pdt_mk', 'vn_design'] },
  async (input: { fds_id: number }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('fds_cnf_prices')
      .select('*')
      .eq('fds_id', input.fds_id)
    if (error) throw error
    return data ?? []
  }
)

export const upsertFds = createAction(
  { requiredRoles: ['admin', 'development'], auditAction: 'upsert_fds' },
  async (input: {
    fds_id?: number
    item_id: string
    article_name: string
    ex_fty_price?: number | null
    fob_price?: number | null
    price_validity_months?: number | null
    valid_from_season?: string | null
  }, ctx) => {
    const supabase = await createServerSupabaseClient()
    const payload = {
      item_id: input.item_id,
      article_name: input.article_name,
      ex_fty_price: input.ex_fty_price ?? null,
      fob_price: input.fob_price ?? null,
      price_validity_months: input.price_validity_months ?? 6,
      valid_from_season: input.valid_from_season ?? null,
      created_by: ctx.userId === 'anonymous' ? null : ctx.userId,
    }
    if (input.fds_id) {
      const { data, error } = await supabase
        .from('fabric_detail_sheets')
        .update(payload)
        .eq('fds_id', input.fds_id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('fabric_detail_sheets')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const getColorStandards = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'development', 'vn_pdt_mk'] },
  async (input: {
    status?: string
    mill?: string
    expiring_only?: boolean
    season_code?: string
    season_suffix?: string
    item_id?: string
    color_id?: string
    search?: string
    source_system?: string
    carry_over_only?: boolean
  }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('color_standards')
      .select(`*,
               items!color_standards_item_id_fkey ( common_name ),
               color_variants!color_standards_color_id_fkey ( color_name_en, pantone_code )`)
      .is('deleted_at', null)
      .order('registered_date', { ascending: false, nullsFirst: false })
    if (input.status) query = query.eq('status', input.status)
    if (input.mill) query = query.eq('mill', input.mill)
    if (input.season_code) query = query.eq('season_code', input.season_code)
    if (input.season_suffix) query = query.eq('season_suffix', input.season_suffix)
    if (input.item_id) query = query.eq('item_id', input.item_id)
    if (input.color_id) query = query.eq('color_id', input.color_id)
    if (input.source_system) query = (query as unknown as { eq: (c: string, v: string) => typeof query }).eq('source_system', input.source_system)
    if (input.carry_over_only) query = query.eq('status', 'CARRY_OVER')
    if (input.expiring_only) {
      const fourYearsAgo = new Date()
      fourYearsAgo.setFullYear(fourYearsAgo.getFullYear() - 4)
      query = query.lt('approval_date', fourYearsAgo.toISOString().slice(0, 10))
    }
    if (input.search) {
      const s = input.search
      query = query.or(`item_name_full.ilike.%${s}%,color_name_full.ilike.%${s}%,raw_color_name.ilike.%${s}%`)
    }
    const { data, error } = await query.limit(2000)
    if (error) throw error
    return data ?? []
  }
)

// Carry-Over 자동 감지 — D09e §6.3
export const checkCarryOver = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'development', 'vn_pdt_mk'] },
  async (input: { item_id: string; color_id: string; current_season?: string }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('color_standards')
      .select('std_id, season_code, season_suffix, registered_date, status, approval_date')
      .eq('item_id', input.item_id)
      .eq('color_id', input.color_id)
      .eq('status', 'APPROVED')
      .is('deleted_at', null)
      .order('approval_date', { ascending: false, nullsFirst: false })
      .limit(5)
    if (error) throw error
    const rows = data ?? []
    const filtered = input.current_season
      ? rows.filter((r) => r.season_code !== input.current_season)
      : rows
    return { has_carry_over: filtered.length > 0, candidates: filtered }
  },
)

export const upsertColorStd = createAction(
  { requiredRoles: ['admin', 'development'], auditAction: 'upsert_color_std' },
  async (input: {
    std_id?: number
    item_id: string
    color_id?: string | null
    raw_color_name?: string | null
    status: string
    approval_date?: string | null
    approval_from?: string | null
    trial_no?: number | null
    mill?: string | null
    variant_type?: string | null
    same_face_as?: string | null
    mk_ny_comment?: string | null
    internal_comment?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const payload = {
      item_id: input.item_id,
      color_id: input.color_id ?? null,
      raw_color_name: input.raw_color_name ?? null,
      status: input.status,
      approval_date: input.approval_date ?? null,
      approval_from: input.approval_from ?? null,
      trial_no: input.trial_no ?? null,
      mill: input.mill ?? null,
      variant_type: input.variant_type ?? null,
      same_face_as: input.same_face_as ?? null,
      mk_ny_comment: input.mk_ny_comment ?? null,
      internal_comment: input.internal_comment ?? null,
      updated_at: new Date().toISOString(),
    }
    if (input.std_id) {
      const { data, error } = await supabase
        .from('color_standards')
        .update(payload)
        .eq('std_id', input.std_id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('color_standards')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const markFactoryDispatched = createAction(
  { requiredRoles: ['admin', 'development'], auditAction: 'std_dispatch' },
  async (input: { std_id: number; method: string; date: string }) => {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase
      .from('color_standards')
      .update({
        factory_dispatched: true,
        factory_dispatch_method: input.method,
        factory_dispatch_date: input.date,
      })
      .eq('std_id', input.std_id)
    if (error) throw error
    return { ok: true }
  }
)

export const getDevCharts = createAction(
  { requiredRoles: ['admin', 'executive', 'development', 'mk_order', 'coach_order', 'vn_pdt_mk'] },
  async (input: { season?: string; brand?: string; status?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('development_charts')
      .select('*')
      .is('deleted_at', null)
      .order('request_date', { ascending: false })
    if (input.season) query = query.eq('season', input.season)
    if (input.brand) query = query.eq('brand', input.brand)
    if (input.status) query = query.eq('status', input.status)
    const { data, error } = await query.limit(500)
    if (error) throw error
    return data ?? []
  }
)

export const getDevTrials = createAction(
  { requiredRoles: ['admin', 'executive', 'development', 'mk_order', 'coach_order', 'vn_pdt_mk'] },
  async (input: { dev_id: number }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('development_trials')
      .select('*')
      .eq('dev_id', input.dev_id)
      .order('trial_no', { ascending: true })
    if (error) throw error
    return data ?? []
  }
)

export const upsertDevChart = createAction(
  { requiredRoles: ['admin', 'development'], auditAction: 'upsert_dev_chart' },
  async (input: {
    dev_id?: number
    request_date: string
    season: string
    brand?: string
    category?: string | null
    item_id?: string | null
    item_name_raw?: string | null
    quality?: string | null
    color_name?: string | null
    color_std_pantone?: string | null
    working_factory?: string | null
    requester?: string | null
    status: string
    comments?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const payload = {
      request_date: input.request_date,
      season: input.season,
      brand: input.brand ?? 'MK',
      category: input.category ?? null,
      item_id: input.item_id ?? null,
      item_name_raw: input.item_name_raw ?? null,
      quality: input.quality ?? null,
      color_name: input.color_name ?? null,
      color_std_pantone: input.color_std_pantone ?? null,
      working_factory: input.working_factory ?? null,
      requester: input.requester ?? null,
      status: input.status,
      comments: input.comments ?? null,
      updated_at: new Date().toISOString(),
    }
    if (input.dev_id) {
      const { data, error } = await supabase
        .from('development_charts')
        .update(payload)
        .eq('dev_id', input.dev_id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('development_charts')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const addTrial = createAction(
  { requiredRoles: ['admin', 'development'], auditAction: 'add_trial' },
  async (input: {
    dev_id: number
    trial_no: number
    submit_date?: string | null
    comment_en?: string | null
    comment_ko?: string | null
    result?: string | null
    rejection_reason?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('development_trials')
      .insert({
        dev_id: input.dev_id,
        trial_no: input.trial_no,
        submit_date: input.submit_date ?? null,
        comment_en: input.comment_en ?? null,
        comment_ko: input.comment_ko ?? null,
        result: input.result ?? null,
        rejection_reason: input.rejection_reason ?? null,
      })
      .select()
      .single()
    if (error) throw error

    // 트라이얼 추가 시 charts 의 trial_count / latest_trial_no 갱신
    await supabase
      .from('development_charts')
      .update({
        latest_trial_no: input.trial_no,
        trial_count: input.trial_no,
        updated_at: new Date().toISOString(),
      })
      .eq('dev_id', input.dev_id)

    return data
  }
)

export const getPdtList = createAction(
  { requiredRoles: ['admin', 'executive', 'vn_pdt_mk', 'vn_pdt_quality', 'vn_design', 'development'] },
  async (input: { pu_approved?: boolean; type_of_rp?: string; month_plan?: string; q?: string }) => {
    const supabase = await createServerSupabaseClient()
    let query = supabase.from('pdt_following').select('*').order('updated_at', { ascending: false })
    if (typeof input.pu_approved === 'boolean') query = query.eq('pu_color_approved', input.pu_approved)
    if (input.type_of_rp) query = query.eq('type_of_rp', input.type_of_rp)
    if (input.month_plan) query = query.eq('month_plan', input.month_plan)
    if (input.q) query = query.or(`cmp.ilike.%${input.q}%,cm_code.ilike.%${input.q}%`)
    const { data, error } = await query.limit(500)
    if (error) throw error
    return data ?? []
  }
)

export const upsertPdt = createAction(
  { requiredRoles: ['admin', 'vn_pdt_mk', 'vn_pdt_quality', 'vn_design'], auditAction: 'upsert_pdt' },
  async (input: {
    pdt_id?: number
    cmp: string
    cm_code: string
    cm_description?: string | null
    color_full?: string | null
    p_code?: string | null
    scale?: string | null
    has_script?: boolean | null
    thickness_mm?: number | null
    pu_color_approved?: boolean
    type_of_rp?: string | null
    film_code?: string | null
    backing_type?: string | null
    submission_status?: string | null
    month_plan?: string | null
  }) => {
    const supabase = await createServerSupabaseClient()
    const payload = {
      cmp: input.cmp,
      cm_code: input.cm_code,
      cm_description: input.cm_description ?? null,
      color_full: input.color_full ?? null,
      p_code: input.p_code ?? null,
      scale: input.scale ?? null,
      has_script: input.has_script ?? null,
      thickness_mm: input.thickness_mm ?? null,
      pu_color_approved: input.pu_color_approved ?? false,
      type_of_rp: input.type_of_rp ?? null,
      film_code: input.film_code ?? null,
      backing_type: input.backing_type ?? null,
      submission_status: input.submission_status ?? null,
      month_plan: input.month_plan ?? null,
      updated_at: new Date().toISOString(),
    }
    const { data, error } = await supabase
      .from('pdt_following')
      .upsert(payload, { onConflict: 'cmp' })
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const appendPdtLog = createAction(
  { requiredRoles: ['admin', 'vn_pdt_mk', 'vn_pdt_quality', 'vn_design'], auditAction: 'append_pdt_log' },
  async (input: { pdt_id: number; log_date: string; status?: string | null; qty_m?: number | null; comment?: string | null }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('pdt_status_log')
      .upsert(
        {
          pdt_id: input.pdt_id,
          log_date: input.log_date,
          status: input.status ?? null,
          qty_m: input.qty_m ?? null,
          comment: input.comment ?? null,
        },
        { onConflict: 'pdt_id,log_date' }
      )
      .select()
      .single()
    if (error) throw error
    return data
  }
)

export const getPdtLogs = createAction(
  { requiredRoles: ['admin', 'executive', 'vn_pdt_mk', 'vn_pdt_quality', 'vn_design', 'development'] },
  async (input: { pdt_id: number }) => {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('pdt_status_log')
      .select('*')
      .eq('pdt_id', input.pdt_id)
      .order('log_date', { ascending: false })
      .limit(365)
    if (error) throw error
    return data ?? []
  }
)

// ============================================================
// Dossier (MKD-014): 아이템 통합 조회
// 사이드바 항목 없음 — std-list/trials 행 클릭으로만 진입.
// ============================================================
const DOSSIER_READ = ['admin', 'executive', 'mk_order', 'coach_order', 'development', 'vn_pdt_mk']

export const getItemDossier = createAction(
  { requiredRoles: DOSSIER_READ },
  async (input: { item_id: string }) => {
    const supabase = await createServerSupabaseClient()

    const [itemR, stdR, trialR, testR, fdsR, ordR, cardR] = await Promise.all([
      supabase.from('items').select('*').eq('item_id', input.item_id).maybeSingle(),
      supabase
        .from('color_standards')
        .select(`*, color_variants:color_id ( color_name_en, pantone_code )`)
        .eq('item_id', input.item_id)
        .is('deleted_at', null)
        .order('registered_date', { ascending: false, nullsFirst: false }),
      supabase
        .from('color_trials')
        .select(`*, color_variants:color_id ( color_name_en, pantone_code )`)
        .eq('item_id', input.item_id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      supabase
        .from('test_results')
        .select('*')
        .eq('item_id', input.item_id)
        .order('test_date', { ascending: false, nullsFirst: false }),
      supabase
        .from('fabric_detail_sheets')
        .select('*')
        .eq('item_id', input.item_id)
        .order('fds_id', { ascending: false }),
      supabase
        .from('sales_orders')
        .select('order_id, brand, po_number, color_id, order_qty_m, status, order_date, business_partners:sp_id(kr_display_name, legal_name)')
        .eq('item_id', input.item_id)
        .is('deleted_at', null)
        .order('order_date', { ascending: false, nullsFirst: false })
        .limit(50),
      (supabase as unknown as { from: (n: string) => ReturnType<typeof supabase.from> })
        .from('std_card_distributions')
        .select('*')
        .ilike('description', `%${input.item_id}%`)
        .is('deleted_at', null)
        .order('date_sent', { ascending: false, nullsFirst: false })
        .limit(30),
    ])

    const standards = stdR.data ?? []
    const trials = trialR.data ?? []
    const tests = testR.data ?? []
    const fds = fdsR.data ?? []
    const orders = ordR.data ?? []
    const std_cards = cardR.data ?? []

    return {
      item: itemR.data,
      standards,
      trials,
      tests,
      fds,
      orders,
      std_cards,
      counts: {
        standards: standards.length,
        trials: trials.length,
        tests: tests.length,
        fds: fds.length,
        orders: orders.length,
        std_cards: std_cards.length,
      },
    }
  },
)
