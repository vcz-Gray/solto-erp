'use server'

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'
import type { Json } from '@solto/supabase'

export interface WeeklyViewConfigInput {
  filters: Record<string, string>
  columnOrder: string[]
  visibleColumns: string[]
  customColumns: Array<{ key: string; label: string; group: string }>
  pinnedColumns?: string[]
  columnAggregations?: Record<string, string>
  /** 멀티 정렬 — [{id, desc}] 배열 */
  sorting?: Array<{ id: string; desc: boolean }>
}

export const getWeeklyViewConfig = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'shipping', 'accounting', 'vn_sales', 'vn_pdt_mk', 'vn_pdt_quality'] },
  async (_input: Record<string, never>, ctx) => {
    const supabase = await createServerSupabaseClient()

    const [stateRes, presetsRes, groupsRes] = await Promise.all([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase as any)
        .from('weekly_user_view_state')
        .select('*')
        .eq('user_id', ctx.userId)
        .maybeSingle(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase as any)
        .from('weekly_view_presets')
        .select('*')
        .order('is_default', { ascending: false })
        .order('updated_at', { ascending: false }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase as any)
        .from('weekly_permission_groups')
        .select('group_id, group_name'),
    ])

    if (stateRes.error) throw stateRes.error
    if (presetsRes.error) throw presetsRes.error
    if (groupsRes.error) throw groupsRes.error

    return {
      state: stateRes.data ?? null,
      presets: presetsRes.data ?? [],
      groups: groupsRes.data ?? [],
    }
  },
)

export const saveWeeklyViewState = createAction(
  { requiredRoles: ['admin', 'executive', 'mk_order', 'coach_order', 'shipping', 'accounting', 'vn_sales', 'vn_pdt_mk', 'vn_pdt_quality'] },
  async (input: WeeklyViewConfigInput, ctx) => {
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('weekly_user_view_state')
      .upsert({
        user_id: ctx.userId,
        filters: input.filters as Json,
        column_order: input.columnOrder as Json,
        visible_columns: input.visibleColumns as Json,
        custom_columns: input.customColumns as Json,
        pinned_columns: (input.pinnedColumns ?? []) as Json,
        column_aggregations: (input.columnAggregations ?? {}) as Json,
        sorting: (input.sorting ?? []) as Json,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()
    if (error) throw error
    return data
  },
)

export const saveWeeklyPreset = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'shipping', 'accounting'] },
  async (
    input: WeeklyViewConfigInput & {
      presetName: string
      scope: 'PRIVATE' | 'GROUP'
      groupId?: string | null
      brand?: string | null
      isDefault?: boolean
    },
    ctx,
  ) => {
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('weekly_view_presets')
      .insert({
        preset_name: input.presetName,
        owner_user_id: ctx.userId,
        scope: input.scope,
        group_id: input.scope === 'GROUP' ? input.groupId : null,
        brand: input.brand ?? null,
        filters: input.filters as Json,
        column_order: input.columnOrder as Json,
        visible_columns: input.visibleColumns as Json,
        custom_columns: input.customColumns as Json,
        pinned_columns: (input.pinnedColumns ?? []) as Json,
        column_aggregations: (input.columnAggregations ?? {}) as Json,
        sorting: (input.sorting ?? []) as Json,
        is_default: input.isDefault ?? false,
      })
      .select()
      .single()
    if (error) throw error
    return data
  },
)

export const updateWeeklyPreset = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'shipping', 'accounting'] },
  async (
    input: WeeklyViewConfigInput & {
      presetId: string
      scope?: 'PRIVATE' | 'GROUP'
      groupId?: string | null
      brand?: string | null
    },
    ctx,
  ) => {
    const supabase = await createServerSupabaseClient()
    const patch: Record<string, Json | string | null> = {
      filters: input.filters as Json,
      column_order: input.columnOrder as Json,
      visible_columns: input.visibleColumns as Json,
      custom_columns: input.customColumns as Json,
      pinned_columns: (input.pinnedColumns ?? []) as Json,
      column_aggregations: (input.columnAggregations ?? {}) as Json,
      sorting: (input.sorting ?? []) as Json,
      updated_at: new Date().toISOString(),
    }
    if (input.scope) patch.scope = input.scope
    if (input.scope === 'GROUP') patch.group_id = input.groupId ?? null
    if (input.brand !== undefined) patch.brand = input.brand
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('weekly_view_presets')
      .update(patch)
      .eq('preset_id', input.presetId)
      .eq('owner_user_id', ctx.userId)
      .select()
      .single()
    if (error) throw error
    return data
  },
)

export const deleteWeeklyPreset = createAction(
  { requiredRoles: ['admin', 'mk_order', 'coach_order', 'shipping', 'accounting'] },
  async (input: { presetId: string }, ctx) => {
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('weekly_view_presets')
      .delete()
      .eq('preset_id', input.presetId)
      .eq('owner_user_id', ctx.userId)
    if (error) throw error
    return { ok: true }
  },
)
