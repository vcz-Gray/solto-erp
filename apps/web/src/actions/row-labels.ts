'use server'

/**
 * 행 개인 라벨 색상 — Mac Finder 태그 UX
 * RLS 가 본인 행만 허용. 따라서 service role 대신 server client.
 */

import { createAction } from '@/lib/action-wrapper'
import { createServerSupabaseClient } from '@solto/supabase/server'

export type LabelColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'gray'

export const listRowLabels = createAction(
  { public: true },
  async (input: { table_name: string; record_ids: string[] }) => {
    if (input.record_ids.length === 0) return {}
    const supabase = await createServerSupabaseClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as unknown as { from: (n: string) => any })
      .from('user_row_labels')
      .select('record_id, color, note')
      .eq('table_name', input.table_name)
      .in('record_id', input.record_ids)
    if (error) throw error
    const out: Record<string, { color: LabelColor; note: string | null }> = {}
    for (const r of (data ?? []) as Array<{ record_id: string; color: LabelColor; note: string | null }>) {
      out[r.record_id] = { color: r.color, note: r.note }
    }
    return out
  },
)

export const setRowLabel = createAction(
  { public: true },
  async (
    input: {
      table_name: string
      record_id: string
      color: LabelColor | null // null = 라벨 해제
      note?: string | null
    },
    ctx,
  ) => {
    if (!ctx.userId) throw new Error('UNAUTHENTICATED')
    const supabase = await createServerSupabaseClient()
    if (!input.color) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as unknown as { from: (n: string) => any })
        .from('user_row_labels')
        .delete()
        .eq('user_id', ctx.userId)
        .eq('table_name', input.table_name)
        .eq('record_id', input.record_id)
      if (error) throw error
      return { ok: true, removed: true }
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as unknown as { from: (n: string) => any })
      .from('user_row_labels')
      .upsert(
        {
          user_id: ctx.userId,
          table_name: input.table_name,
          record_id: input.record_id,
          color: input.color,
          note: input.note ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,table_name,record_id' },
      )
    if (error) throw error
    return { ok: true, removed: false }
  },
)
