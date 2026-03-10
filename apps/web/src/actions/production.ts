'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult, ProductionTracking, ProcessStage } from '@solto/shared';

export async function getProcessStages(): Promise<ProcessStage[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('process_stage_masters')
        .select('*')
        .eq('is_active', true)
        .order('stage_order');
    return (data || []) as unknown as ProcessStage[];
}

export async function getProductionTrackings(filters?: {
    factory_id?: string;
    stage_id?: string;
    brand?: string;
    season_id?: string;
}): Promise<ProductionTracking[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('production_tracking')
        .select(
            '*, order_lines(po_number, supplier_name, brand, season_id, products(canonical_name), colors(canonical_name)), factories(name), process_stage_masters(stage_name, stage_order)',
        )
        .order('expected_completion_date', { ascending: true, nullsFirst: false });

    if (filters?.factory_id) query = query.eq('factory_id', filters.factory_id);
    if (filters?.stage_id) query = query.eq('current_stage_id', filters.stage_id);

    const { data } = await query;
    return (data || []) as unknown as ProductionTracking[];
}

export async function createProductionBatch(input: {
    order_line_id: string;
    factory_id: string;
    batch_qty: number;
    batch_input_date: string;
    current_stage_id?: string;
    expected_completion_date?: string;
}): Promise<ActionResult<ProductionTracking>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 다음 batch_number 계산
    const { data: existing } = await supabase
        .from('production_tracking')
        .select('batch_number')
        .eq('order_line_id', input.order_line_id)
        .order('batch_number', { ascending: false })
        .limit(1);

    const nextBatch = existing && existing.length > 0 ? (existing[0]?.batch_number || 0) + 1 : 1;

    const { data, error } = await supabase
        .from('production_tracking')
        .insert({
            ...input,
            batch_number: nextBatch,
            stage_started_at: new Date().toISOString(),
            created_by: user.id,
        })
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: data as unknown as ProductionTracking };
}

/** 공정 단계 이동 */
export async function moveProductionStage(
    trackingId: string,
    newStageId: string,
    notes?: string,
): Promise<ActionResult<ProductionTracking>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 현재 tracking 조회
    const { data: current } = await supabase
        .from('production_tracking')
        .select('current_stage_id')
        .eq('id', trackingId)
        .single();
    if (!current)
        return { success: false, error: 'NOT_FOUND', message: '공정 추적을 찾을 수 없습니다' };

    // 이력 저장
    await supabase.from('production_stage_history').insert({
        production_tracking_id: trackingId,
        from_stage_id: current.current_stage_id,
        to_stage_id: newStageId,
        changed_at: new Date().toISOString(),
        changed_by: user.id,
        notes: notes || null,
    });

    // 단계 업데이트
    const { data, error } = await supabase
        .from('production_tracking')
        .update({
            current_stage_id: newStageId,
            stage_started_at: new Date().toISOString(),
        })
        .eq('id', trackingId)
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: data as unknown as ProductionTracking };
}

/** 공정 업데이트 일괄 입력 (엑셀 업로드용) */
export async function bulkUpdateProduction(
    updates: Array<{
        order_line_id: string;
        batch_number: number;
        stage_id?: string;
        batch_qty?: number;
        expected_completion_date?: string;
        notes?: string;
    }>,
): Promise<ActionResult<{ total: number; success: number; failed: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const result = { total: updates.length, success: 0, failed: 0 };

    for (const update of updates) {
        const { data: existing } = await supabase
            .from('production_tracking')
            .select('id, current_stage_id')
            .eq('order_line_id', update.order_line_id)
            .eq('batch_number', update.batch_number)
            .single();

        if (existing) {
            const updateData: Record<string, unknown> = {};
            if (update.stage_id && update.stage_id !== existing.current_stage_id) {
                updateData.current_stage_id = update.stage_id;
                updateData.stage_started_at = new Date().toISOString();
                // 이력 저장
                await supabase.from('production_stage_history').insert({
                    production_tracking_id: existing.id,
                    from_stage_id: existing.current_stage_id,
                    to_stage_id: update.stage_id,
                    changed_at: new Date().toISOString(),
                    changed_by: user.id,
                    notes: update.notes || 'Excel 일괄 업데이트',
                });
            }
            if (update.batch_qty) updateData.batch_qty = update.batch_qty;
            if (update.expected_completion_date)
                updateData.expected_completion_date = update.expected_completion_date;
            if (update.notes) updateData.notes = update.notes;

            if (Object.keys(updateData).length > 0) {
                const { error } = await supabase
                    .from('production_tracking')
                    .update(updateData)
                    .eq('id', existing.id);
                if (error) {
                    result.failed++;
                    continue;
                }
            }
            result.success++;
        } else {
            // 새 배치 생성
            const { error } = await supabase.from('production_tracking').insert({
                order_line_id: update.order_line_id,
                batch_number: update.batch_number,
                current_stage_id: update.stage_id || null,
                batch_qty: update.batch_qty || 0,
                expected_completion_date: update.expected_completion_date || null,
                stage_started_at: new Date().toISOString(),
                notes: update.notes || null,
                created_by: user.id,
            });
            if (error) {
                result.failed++;
                continue;
            }
            result.success++;
        }
    }

    return { success: true, data: result };
}

/** 공정 현황 요약 (대시보드용) */
export async function getProductionSummary(): Promise<
    Array<{
        stage_name: string;
        stage_order: number;
        count: number;
        total_qty: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const { data: stages } = await supabase
        .from('process_stage_masters')
        .select('id, stage_name, stage_order')
        .eq('is_active', true)
        .order('stage_order');

    const { data: trackings } = await supabase
        .from('production_tracking')
        .select('current_stage_id, batch_qty');

    const stageMap = new Map<
        string,
        { stage_name: string; stage_order: number; count: number; total_qty: number }
    >();
    for (const s of (stages || []) as unknown as Array<{
        id: string;
        stage_name: string;
        stage_order: number;
    }>) {
        stageMap.set(s.id, {
            stage_name: s.stage_name,
            stage_order: s.stage_order,
            count: 0,
            total_qty: 0,
        });
    }

    for (const t of (trackings || []) as unknown as Array<{
        current_stage_id: string;
        batch_qty: number;
    }>) {
        const s = stageMap.get(t.current_stage_id);
        if (s) {
            s.count++;
            s.total_qty += t.batch_qty || 0;
        }
    }

    return Array.from(stageMap.values()).sort((a, b) => a.stage_order - b.stage_order);
}
