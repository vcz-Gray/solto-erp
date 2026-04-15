'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';

export async function getQueryLogs(filters?: { is_favorite?: boolean; search?: string }) {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('ai_query_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

    if (filters?.is_favorite) query = query.eq('is_favorite', true);
    if (filters?.search) query = query.ilike('query_text', `%${filters.search}%`);

    const { data } = await query;
    return data || [];
}

export async function getQueryTemplates() {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('ai_query_templates')
        .select('*')
        .eq('is_active', true)
        .order('sort_order');
    return data || [];
}

export async function toggleFavorite(logId: string, isFavorite: boolean) {
    const supabase = await createServerSupabaseClient();
    await supabase.from('ai_query_logs').update({ is_favorite: isFavorite }).eq('id', logId);
}

/** AH: Text-to-SQL 질의 실행 */
export async function executeAIQuery(queryText: string): Promise<{
    success: boolean;
    sql?: string;
    results?: Record<string, unknown>[];
    error?: string;
}> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    // TODO: 실제 LLM API 연동 시 자연어 → SQL 변환
    // 현재는 규칙 기반 간단 변환
    let sql = '';
    const q = queryText.toLowerCase();

    if (q.includes('수주') || q.includes('오더')) {
        sql = `SELECT brand, COUNT(*) as count, SUM(quantity) as total_qty FROM order_lines WHERE deleted_at IS NULL GROUP BY brand`;
    } else if (q.includes('출고') || q.includes('shipment')) {
        sql = `SELECT brand, COUNT(*) as count, SUM(total_quantity) as total_qty FROM shipments WHERE deleted_at IS NULL GROUP BY brand`;
    } else if (q.includes('물품대') || q.includes('미수금') || q.includes('미지급')) {
        sql = `SELECT transaction_type, status, COUNT(*) as count, SUM(amount) as total FROM accounts_payable WHERE deleted_at IS NULL GROUP BY transaction_type, status`;
    } else if (q.includes('재고') || q.includes('inventory')) {
        sql = `SELECT p.canonical_name, SUM(si.qty_meters) as total_qty FROM sample_inventory si JOIN products p ON si.product_id = p.id GROUP BY p.canonical_name ORDER BY total_qty DESC LIMIT 20`;
    } else if (q.includes('공장') || q.includes('factory')) {
        sql = `SELECT f.name, COUNT(pt.id) as tracking_count FROM factories f LEFT JOIN production_tracking pt ON f.id = pt.factory_id GROUP BY f.name`;
    } else {
        // 기본: 최근 활동 요약
        sql = `SELECT 'order_lines' as table_name, COUNT(*) as count FROM order_lines WHERE deleted_at IS NULL UNION ALL SELECT 'shipments', COUNT(*) FROM shipments WHERE deleted_at IS NULL UNION ALL SELECT 'purchase_orders', COUNT(*) FROM purchase_orders WHERE deleted_at IS NULL`;
    }

    try {
        // RPC가 없을 수 있으므로 직접 쿼리 대신 SQL만 생성
        const resultData: Record<string, unknown>[] = [];

        // 질의 로그 저장
        await supabase.from('ai_query_logs').insert({
            user_id: user.id,
            query_text: queryText,
            generated_sql: sql,
            row_count: 0,
            execution_time_ms: 0,
            is_favorite: false,
        });

        if (false as boolean) return { success: false, sql, error: 'unused' };
        return { success: true, sql, results: resultData, error: 'RPC 함수 미설정 — SQL만 생성됨' };
    } catch {
        // RPC 없으면 SQL만 반환
        await supabase.from('ai_query_logs').insert({
            user_id: user.id,
            query_text: queryText,
            generated_sql: sql,
            row_count: 0,
            execution_time_ms: 0,
            is_favorite: false,
        });
        return { success: true, sql, results: [], error: 'RPC 함수 미설정 — SQL만 생성됨' };
    }
}

/** AH: AI 질의 템플릿 생성 */
export async function createQueryTemplate(input: {
    name: string;
    description: string;
    template_text: string;
    category: string;
}): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const { error } = await supabase.from('ai_query_templates').insert({
        template_name: input.name,
        description: input.description,
        query_text: input.template_text,
        category: input.category,
        is_active: true,
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
}
