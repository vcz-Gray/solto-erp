'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Tables, TablesUpdate } from '@solto/supabase';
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
                const updateData: TablesUpdate<'development_records'> = { updated_by: user.id };
                if (rec.dev_status) updateData.dev_status = rec.dev_status;
                if (rec.physical_test) updateData.test_physical = rec.physical_test;
                if (rec.chemical_test) updateData.test_chemical = rec.chemical_test;
                if (rec.fds_status) updateData.fds_data = { status: rec.fds_status };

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
                    test_physical: rec.physical_test || null,
                    test_chemical: rec.chemical_test || null,
                    fds_data: rec.fds_status ? { status: rec.fds_status } : null,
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
}): Promise<Tables<'development_records'>[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('development_records')
        .select('*, products(canonical_name), colors(canonical_name), seasons(code)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);

    const { data } = await query;
    return data || [];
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

    return (data || []).map((r) => ({
        id: r.id,
        change_type: r.change_type || '',
        previous_qty: Number(r.previous_qty) || 0,
        new_qty: Number(r.new_qty) || 0,
        change_reason: r.change_reason || '',
        changed_at: r.changed_at || '',
        changed_by: r.changed_by || '',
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
        .select('id')
        .eq('product_id', input.product_id)
        .eq('color_id', input.color_id)
        .eq('season_id', input.season_id)
        .is('deleted_at', null)
        .limit(1)
        .single();

    if (!devRecord) {
        return { success: true, data: { updated: false } };
    }

    const updateData: TablesUpdate<'development_records'> = { updated_by: user.id };
    if (input.physical_test_result) updateData.test_physical = input.physical_test_result;
    if (input.chemical_test_result) updateData.test_chemical = input.chemical_test_result;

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
        .select('id, qty_meters')
        .eq('product_id', input.product_id)
        .eq('color_id', input.color_id)
        .eq('season_id', input.season_id)
        .single();

    if (existing) {
        const newQty = Number(existing.qty_meters) + input.quantity;
        await supabase
            .from('sample_inventory')
            .update({ qty_meters: newQty, updated_by: user.id })
            .eq('id', existing.id);
    } else {
        await supabase.from('sample_inventory').insert({
            product_id: input.product_id,
            color_id: input.color_id,
            factory_id: input.factory_id || null,
            season_id: input.season_id,
            qty_meters: input.quantity,
            min_threshold_meters: 10,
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
        .select('id, qty_meters')
        .eq('product_id', input.product_id)
        .eq('color_id', input.color_id)
        .eq('season_id', input.season_id)
        .single();

    if (!existing) return { success: false, error: 'NOT_FOUND', message: '재고 레코드 없음' };

    const currentQty = Number(existing.qty_meters) || 0;
    if (currentQty < input.quantity) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: `재고 부족 (현재: ${currentQty})`,
        };
    }

    await supabase
        .from('sample_inventory')
        .update({ qty_meters: currentQty - input.quantity, updated_by: user.id })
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
        .gt('qty_meters', 0);

    if (!items || items.length === 0) {
        return { success: false, error: 'NOT_FOUND', message: '이월할 재고가 없습니다' };
    }

    let carried = 0;
    for (const item of items) {
        await supabase.from('sample_inventory').insert({
            product_id: item.product_id,
            color_id: item.color_id,
            factory_id: item.factory_id || null,
            season_id: input.to_season_id,
            qty_meters: item.qty_meters,
            min_threshold_meters: item.min_threshold_meters || 10,
            notes: `시즌 이월 (${input.from_season_id})`,
        });
        carried++;
    }

    revalidatePath('/inventory');
    return { success: true, data: { carried } };
}

/** Stub: getDevelopmentRecords — 개발차트 목록 조회 */
export async function getDevelopmentRecords(filters?: {
    brand?: string;
    season_id?: string;
    dev_status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
}): Promise<{ data: Tables<'development_records'>[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('development_records')
        .select('*, products(canonical_name), colors(canonical_name), seasons(code)', {
            count: 'exact',
        })
        .is('deleted_at', null);

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.dev_status) query = query.eq('dev_status', filters.dev_status);
    if (filters?.search) query = query.ilike('item_name', `%${filters.search}%`);

    query = query.order('created_at', { ascending: false }).range(from, to);
    const { data, count } = await query;
    return { data: data || [], total: count || 0 };
}

/** Stub: getDevStatusCounts — 개발 상태별 건수 */
export async function getDevStatusCounts(): Promise<Record<string, number>> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('development_records')
        .select('dev_status')
        .is('deleted_at', null);
    const counts: Record<string, number> = {};
    for (const r of (data || []) as Array<{ dev_status: string | null }>) {
        const status = r.dev_status || 'UNKNOWN';
        counts[status] = (counts[status] || 0) + 1;
    }
    return counts;
}

/** Stub: getDevelopmentRecord — 단일 개발차트 조회 */
export async function getDevelopmentRecord(
    id: string,
): Promise<Tables<'development_records'> | null> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('development_records')
        .select('*, products(canonical_name), colors(canonical_name), seasons(code)')
        .eq('id', id)
        .single();
    return data || null;
}

/** Stub: getColorComments — 칼라 코멘트 조회 */
export async function getColorComments(
    developmentRecordId: string,
): Promise<Tables<'color_comments'>[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('color_comments')
        .select('*')
        .eq('development_record_id', developmentRecordId)
        .order('comment_date', { ascending: false });
    return data || [];
}

/** Stub: updateDevelopmentRecord — 개발차트 업데이트 */
export async function updateDevelopmentRecord(
    id: string,
    input: TablesUpdate<'development_records'>,
): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('development_records').update(input).eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/dev');
    return { success: true, data: undefined };
}

/** Stub: updateDevField — 단일 필드 업데이트 */
export async function updateDevField(
    id: string,
    field: string,
    value: unknown,
): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('development_records')
        .update({ [field]: value })
        .eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/dev');
    return { success: true, data: undefined };
}

// --- 코멘트 자동 분류 + 한국어 요약 (요구사항 3, 4, 5) ---

import type { ClassificationResult, ClassificationQueueItem } from '@solto/shared';

export async function classifyComments(
    commentIds: string[],
): Promise<ActionResult<ClassificationResult[]>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: comments } = await supabase
        .from('color_comments')
        .select('id, raw_content')
        .in('id', commentIds);

    if (!comments || comments.length === 0)
        return { success: false, error: 'NOT_FOUND', message: '코멘트를 찾을 수 없습니다' };

    const { classifyComment } = await import('@/lib/ai-client');
    const results: ClassificationResult[] = [];

    for (const comment of comments) {
        const text = (comment.raw_content as string) || '';
        const result = await classifyComment(text);
        const autoConfirmed = result.confidence >= 0.85;

        await supabase.from('comment_classifications').insert({
            color_comment_id: comment.id,
            classification: result.classification,
            confidence: result.confidence,
            auto_confirmed: autoConfirmed,
            classified_by: user.id,
        });

        results.push(result);
    }

    revalidatePath('/dev/comments/classify');
    return { success: true, data: results };
}

export async function generateKoreanSummary(
    commentId: string,
): Promise<ActionResult<{ summary: string; actionItems: string[] }>> {
    const supabase = await createServerSupabaseClient();
    const { data: comment } = await supabase
        .from('color_comments')
        .select('raw_content')
        .eq('id', commentId)
        .single();

    if (!comment)
        return { success: false, error: 'NOT_FOUND', message: '코멘트를 찾을 수 없습니다' };

    const { summarizeToKorean } = await import('@/lib/ai-client');
    const result = await summarizeToKorean((comment.raw_content as string) || '');

    await supabase
        .from('comment_classifications')
        .update({ korean_summary: result.summary })
        .eq('color_comment_id', commentId);

    return { success: true, data: result };
}

export async function getClassificationQueue(filters?: {
    status?: string;
    auto_confirmed?: boolean;
}): Promise<ActionResult<ClassificationQueueItem[]>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('comment_classifications')
        .select(
            'id, color_comment_id, classification, confidence, auto_confirmed, korean_summary, action_items, dev_chart_updated, created_at',
        )
        .order('created_at', { ascending: false });

    if (filters?.status) query = query.eq('classification', filters.status);
    if (filters?.auto_confirmed !== undefined)
        query = query.eq('auto_confirmed', filters.auto_confirmed);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    // Fetch related comments
    const commentIds = (data || []).map((d) => d.color_comment_id).filter(Boolean);
    const { data: comments } = await supabase
        .from('color_comments')
        .select('id, raw_content')
        .in('id', commentIds.length > 0 ? commentIds : ['__none__']);
    const commentMap = new Map((comments || []).map((c) => [c.id, c.raw_content as string]));

    const items: ClassificationQueueItem[] = (data || []).map((d) => ({
        id: d.id,
        color_comment_id: d.color_comment_id,
        classification: d.classification,
        confidence: d.confidence,
        auto_confirmed: d.auto_confirmed,
        korean_summary: d.korean_summary,
        action_items: d.action_items,
        dev_chart_updated: d.dev_chart_updated ?? false,
        raw_content: commentMap.get(d.color_comment_id) || null,
        comment_type: null,
        development_record_id: null,
        dev_status: null,
        item_name: null,
        created_at: d.created_at,
    }));

    return { success: true, data: items };
}

// --- Task 10.3: 개발차트 자동 업데이트 ---

export async function autoUpdateDevChart(
    classificationId: string,
): Promise<ActionResult<{ updated: boolean; changes: Record<string, unknown> }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: classification } = await supabase
        .from('comment_classifications')
        .select('id, color_comment_id, classification, auto_confirmed')
        .eq('id', classificationId)
        .single();

    if (!classification)
        return { success: false, error: 'NOT_FOUND', message: '분류 결과를 찾을 수 없습니다' };

    if (
        classification.classification !== 'APPROVED' &&
        classification.classification !== 'REJECTED'
    ) {
        return {
            success: true,
            data: {
                updated: false,
                changes: { reason: 'PENDING/UNCLASSIFIABLE는 자동 업데이트 불가' },
            },
        };
    }

    // Find the related development record via color_comment
    const { data: comment } = await supabase
        .from('color_comments')
        .select('id, development_record_id')
        .eq('id', classification.color_comment_id)
        .single();

    if (!comment?.development_record_id) {
        return {
            success: true,
            data: { updated: false, changes: { reason: '연결된 개발 레코드 없음' } },
        };
    }

    const { data: devRecord } = await supabase
        .from('development_records')
        .select('id, dev_status')
        .eq('id', comment.development_record_id)
        .single();

    if (!devRecord)
        return {
            success: true,
            data: { updated: false, changes: { reason: '개발 레코드를 찾을 수 없음' } },
        };

    const newStatus =
        classification.classification === 'APPROVED' ? 'CONFIRMED' : 'REVISION_REQUIRED';
    const oldStatus = devRecord.dev_status;

    await supabase
        .from('development_records')
        .update({ dev_status: newStatus, updated_by: user.id })
        .eq('id', devRecord.id);

    await supabase
        .from('comment_classifications')
        .update({ dev_chart_updated: true })
        .eq('id', classificationId);

    // Audit log
    await supabase.from('audit_logs').insert({
        table_name: 'development_records',
        record_id: devRecord.id,
        action: 'DEV_STATUS_UPDATE',
        old_data: { dev_status: oldStatus },
        new_data: { dev_status: newStatus },
        user_id: user.id,
    });

    revalidatePath('/dev');
    revalidatePath('/dev/comments/classify');
    return {
        success: true,
        data: {
            updated: true,
            changes: { old_status: oldStatus, new_status: newStatus, record_id: devRecord.id },
        },
    };
}
