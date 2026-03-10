'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { TestResultRecord, TestResultItem } from '@solto/shared';

export async function getTestResults(filters?: {
    test_type?: string;
    test_institution?: string;
    overall_result?: string;
    product_id?: string;
    season_id?: string;
}): Promise<TestResultRecord[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('test_results')
        .select('*, products(canonical_name), colors(canonical_name), seasons(season_name)')
        .is('deleted_at', null)
        .order('test_date', { ascending: false });

    if (filters?.test_type) query = query.eq('test_type', filters.test_type);
    if (filters?.test_institution) query = query.eq('test_institution', filters.test_institution);
    if (filters?.overall_result) query = query.eq('overall_result', filters.overall_result);
    if (filters?.product_id) query = query.eq('product_id', filters.product_id);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);

    const { data } = await query;
    return (data || []) as unknown as TestResultRecord[];
}

export async function getTestResultItems(testResultId: string): Promise<TestResultItem[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('test_result_items')
        .select('*')
        .eq('test_result_id', testResultId)
        .order('sort_order');
    return (data || []) as unknown as TestResultItem[];
}

/** V: 테스트 결과 등록 */
export async function createTestResult(input: {
    product_id: string;
    color_id?: string;
    season_id?: string;
    test_type: string;
    test_institution: string;
    test_date: string;
    report_number?: string;
    overall_result: 'PASS' | 'FAIL' | 'CONDITIONAL';
    items: Array<{
        test_item_name: string;
        standard_value: string;
        actual_value: string;
        unit?: string;
        result: 'PASS' | 'FAIL';
    }>;
    notes?: string;
}): Promise<{ success: boolean; testId?: string; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const { data: testResult, error } = await supabase
        .from('test_results')
        .insert({
            product_id: input.product_id,
            color_id: input.color_id || null,
            season_id: input.season_id || null,
            test_type: input.test_type,
            test_institution: input.test_institution,
            test_date: input.test_date,
            report_number: input.report_number || null,
            overall_result: input.overall_result,
            notes: input.notes || null,
            created_by: user.id,
        })
        .select('id')
        .single();

    if (error || !testResult) return { success: false, error: error?.message || '생성 실패' };

    // 테스트 항목 저장
    if (input.items.length > 0) {
        const itemRows = input.items.map((item, idx) => ({
            test_result_id: testResult.id,
            test_item_name: item.test_item_name,
            standard_value: item.standard_value,
            actual_value: item.actual_value,
            unit: item.unit || null,
            result: item.result,
            sort_order: idx + 1,
        }));
        await supabase.from('test_result_items').insert(itemRows);
    }

    return { success: true, testId: testResult.id };
}

/** V: 테스트 결과 삭제 */
export async function deleteTestResult(id: string): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('test_results')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** V/L-12: 테스트 결과 OCR 파싱 구조 (실제 OCR API 연동 시 확장) */
export async function parseTestResultFromImage(imageUrl: string): Promise<{
    success: boolean;
    parsed?: {
        test_type: string;
        institution: string;
        items: Array<{
            test_item_name: string;
            standard_value: string;
            actual_value: string;
            result: string;
        }>;
    };
    error?: string;
}> {
    // TODO: Google Vision OCR 또는 다른 OCR API 연동
    // 현재는 구조만 제공
    return {
        success: false,
        error: 'OCR API 미연동 — 수동 입력을 사용하세요',
    };
}
