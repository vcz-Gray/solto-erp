'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult } from '@solto/shared';

/** SPEC-06 Task 5.1: Excel 일괄 업로드 → 개발차트 일괄 생성/업데이트 */
export async function bulkImportDevelopmentRecords(input: {
    records: Array<{
        product_name: string;
        color_name: string;
        season_code: string;
        brand: string;
        dev_status?: string;
        physical_test?: string;
        chemical_test?: string;
        test_date?: string;
        fds_status?: string;
    }>;
}): Promise<ActionResult<{ created: number; updated: number; errors: string[] }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const result = { created: 0, updated: 0, errors: [] as string[] };

    for (const rec of input.records) {
        try {
            // 시즌 매칭
            const { data: season } = await supabase
                .from('seasons')
                .select('id')
                .eq('code', rec.season_code)
                .single();

            // 제품 매칭
            const { data: product } = await supabase
                .from('products')
                .select('id')
                .ilike('canonical_name', rec.product_name)
                .limit(1)
                .single();

            // 칼라 매칭
            const { data: color } = await supabase
                .from('colors')
                .select('id')
                .ilike('canonical_name', rec.color_name)
                .limit(1)
                .single();

            // 기존 레코드 확인
            const existingQuery = supabase
                .from('development_records')
                .select('id')
                .is('deleted_at', null);

            if (product) existingQuery.eq('product_id', product.id);
            if (color) existingQuery.eq('color_id', color.id);
            if (season) existingQuery.eq('season_id', season.id);

            const { data: existing } = await existingQuery.limit(1).single();

            if (existing) {
                // 업데이트
                const updateData: Record<string, unknown> = { updated_by: user.id };
                if (rec.dev_status) updateData.dev_status = rec.dev_status;
                if (rec.physical_test) updateData.physical_test = rec.physical_test;
                if (rec.chemical_test) updateData.chemical_test = rec.chemical_test;
                if (rec.test_date) updateData.test_completed_date = rec.test_date;
                if (rec.fds_status) updateData.fds_status = rec.fds_status;

                await supabase.from('development_records').update(updateData).eq('id', existing.id);
                result.updated++;
            } else {
                // 생성
                await supabase.from('development_records').insert({
                    product_id: product?.id || null,
                    color_id: color?.id || null,
                    season_id: season?.id || null,
                    brand: rec.brand,
                    dev_status: rec.dev_status || 'NEW',
                    physical_test: rec.physical_test || null,
                    chemical_test: rec.chemical_test || null,
                    test_completed_date: rec.test_date || null,
                    fds_status: rec.fds_status || null,
                    created_by: user.id,
                    updated_by: user.id,
                });
                result.created++;
            }
        } catch {
            result.errors.push(`${rec.product_name}/${rec.color_name}: 처리 오류`);
        }
    }

    revalidatePath('/dev');
    return { success: true, data: result };
}

/** SPEC-06 Task 5.2: 개발차트 Excel 내보내기 데이터 조회 */
export async function getDevelopmentExportData(filters?: {
    brand?: string;
    season_id?: string;
}): Promise<Array<Record<string, unknown>>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('development_records')
        .select('*, products(canonical_name), colors(canonical_name), seasons(code)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);

    const { data } = await query;
    return (data || []) as Record<string, unknown>[];
}

/** SPEC-06 Task 7.1: 오더 수량 변동 이력 조회 */
export async function getOrderQtyChanges(orderLineId: string): Promise<
    Array<{
        id: string;
        change_type: string;
        previous_qty: number;
        new_qty: number;
        change_reason: string;
        changed_at: string;
        changed_by: string;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('order_qty_changes')
        .select('*')
        .eq('order_line_id', orderLineId)
        .order('created_at', { ascending: true });

    return (data || []).map((r: Record<string, unknown>) => ({
        id: r.id as string,
        change_type: (r.change_type as string) || '',
        previous_qty: Number(r.previous_qty) || 0,
        new_qty: Number(r.new_qty) || 0,
        change_reason: (r.change_reason as string) || '',
        changed_at: (r.created_at as string) || '',
        changed_by: (r.changed_by as string) || '',
    }));
}

/** SPEC-14 Task 6.5: 테스트 결과 → 개발차트 자동 업데이트 제안 */
export async function autoUpdateDevChartFromTestResult(input: {
    product_id: string;
    color_id: string;
    season_id: string;
    physical_test_result: 'PASS' | 'FAIL' | null;
    chemical_test_result: 'PASS' | 'FAIL' | null;
    test_completed_date: string;
}): Promise<ActionResult<{ updated: boolean; dev_record_id?: string }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 매칭되는 개발차트 레코드 찾기
    const { data: devRecord } = await supabase
        .from('development_records')
        .select('id, physical_test, chemical_test, test_completed_date')
        .eq('product_id', input.product_id)
        .eq('color_id', input.color_id)
        .eq('season_id', input.season_id)
        .is('deleted_at', null)
        .limit(1)
        .single();

    if (!devRecord) {
        return { success: true, data: { updated: false } };
    }

    const updateData: Record<string, unknown> = { updated_by: user.id };
    if (input.physical_test_result) updateData.physical_test = input.physical_test_result;
    if (input.chemical_test_result) updateData.chemical_test = input.chemical_test_result;
    if (input.test_completed_date) updateData.test_completed_date = input.test_completed_date;

    await supabase.from('development_records').update(updateData).eq('id', devRecord.id);

    revalidatePath('/dev');
    return { success: true, data: { updated: true, dev_record_id: devRecord.id } };
}

/** SPEC-06 Task 9.2: 재고 입고 등록 */
export async function registerSampleInbound(input: {
    product_id: string;
    color_id: string;
    factory_id?: string;
    season_id: string;
    quantity: number;
    unit: string;
    source: string;
    notes?: string;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 기존 재고 조회
    const { data: existing } = await supabase
        .from('sample_inventory')
        .select('id, quantity')
        .eq('product_id', input.product_id)
        .eq('color_id', input.color_id)
        .eq('season_id', input.season_id)
        .single();

    if (existing) {
        const newQty = Number(existing.quantity) + input.quantity;
        await supabase
            .from('sample_inventory')
            .update({ quantity: newQty, updated_by: user.id })
            .eq('id', existing.id);
    } else {
        await supabase.from('sample_inventory').insert({
            product_id: input.product_id,
            color_id: input.color_id,
            factory_id: input.factory_id || null,
            season_id: input.season_id,
            quantity: input.quantity,
            unit: input.unit,
            min_threshold: 10,
            created_by: user.id,
            updated_by: user.id,
        });
    }

    revalidatePath('/inventory');
    return { success: true, data: undefined };
}

/** SPEC-06 Task 9.3: 재고 출고 등록 (샘플 발송 시 자동 차감) */
export async function registerSampleOutbound(input: {
    product_id: string;
    color_id: string;
    season_id: string;
    quantity: number;
    reason: string;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: existing } = await supabase
        .from('sample_inventory')
        .select('id, quantity')
        .eq('product_id', input.product_id)
        .eq('color_id', input.color_id)
        .eq('season_id', input.season_id)
        .single();

    if (!existing) return { success: false, error: 'NOT_FOUND', message: '재고 레코드 없음' };

    const currentQty = Number(existing.quantity) || 0;
    if (currentQty < input.quantity) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: `재고 부족 (현재: ${currentQty})`,
        };
    }

    await supabase
        .from('sample_inventory')
        .update({ quantity: currentQty - input.quantity, updated_by: user.id })
        .eq('id', existing.id);

    revalidatePath('/inventory');
    return { success: true, data: undefined };
}

/** SPEC-06 Task 9.4: 시즌 이월 처리 */
export async function carryOverSeasonInventory(input: {
    from_season_id: string;
    to_season_id: string;
}): Promise<ActionResult<{ carried: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: items } = await supabase
        .from('sample_inventory')
        .select('*')
        .eq('season_id', input.from_season_id)
        .gt('quantity', 0);

    if (!items || items.length === 0) {
        return { success: false, error: 'NOT_FOUND', message: '이월할 재고가 없습니다' };
    }

    let carried = 0;
    for (const item of items) {
        const r = item as Record<string, unknown>;
        await supabase.from('sample_inventory').insert({
            product_id: r.product_id,
            color_id: r.color_id,
            factory_id: r.factory_id || null,
            season_id: input.to_season_id,
            quantity: r.quantity,
            unit: r.unit || 'M',
            min_threshold: r.min_threshold || 10,
            notes: `시즌 이월 (${input.from_season_id})`,
            created_by: user.id,
            updated_by: user.id,
        });
        carried++;
    }

    revalidatePath('/inventory');
    return { success: true, data: { carried } };
}
