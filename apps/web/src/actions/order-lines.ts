'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import { invalidateCache, CACHE_KEYS } from '@solto/shared';
import type { ActionResult, Brand } from '@solto/shared';
import { getUserContext, getBrandFilter } from '@/lib/rbac';
import { z } from 'zod';
import type { CacheClient } from '@solto/shared';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getKV(): CacheClient | null {
    return null;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OrderLineFilters {
    season_id?: string;
    brand?: Brand;
    status?: string;
    supplier_name?: string;
    query?: string;
}

export interface OrderLineRow {
    id: string;
    [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// 15.1 — OrderLine CRUD
// ---------------------------------------------------------------------------

export async function getOrderLines(
    filters: OrderLineFilters = {},
    page = 1,
    pageSize = 100,
): Promise<ActionResult<{ data: OrderLineRow[]; total: number }>> {
    const ctx = await getUserContext();
    if (!ctx) {
        return { success: false, error: 'UNAUTHORIZED', message: '인증이 필요합니다' };
    }

    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = supabase
        .from('order_lines')
        .select('*', { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);

    // 브랜드 기반 접근 제어
    const brandFilter = getBrandFilter(ctx);
    if (brandFilter) {
        query = query.in('brand', brandFilter);
    }

    // 추가 필터
    if (filters.season_id) {
        query = query.eq('season_id', filters.season_id);
    }
    if (filters.brand) {
        query = query.eq('brand', filters.brand);
    }
    if (filters.status) {
        query = query.eq('status', filters.status);
    }
    if (filters.supplier_name) {
        query = query.ilike('supplier_name', `%${filters.supplier_name}%`);
    }
    if (filters.query) {
        const q = filters.query.trim();
        query = query.or(
            `supplier_name.ilike.%${q}%,po_number.ilike.%${q}%,item_code.ilike.%${q}%,comments.ilike.%${q}%`,
        );
    }

    const { data, error, count } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return {
        success: true,
        data: { data: (data ?? []) as OrderLineRow[], total: count ?? 0 },
    };
}

// ---------------------------------------------------------------------------
// 필드별 업데이트 (Optimistic Locking)
// ---------------------------------------------------------------------------

const fieldValidators: Record<string, z.ZodType> = {
    quantity: z.number().min(0),
    shipped_quantity: z.number().min(0),
    selling_price: z.number().min(0).nullable(),
    buying_price: z.number().min(0).nullable(),
    base_price: z.number().min(0).nullable(),
    tooling_cost: z.number().min(0).nullable(),
    surcharge: z.number().min(0).nullable(),
    status: z.enum(['PENDING', 'PRODUCING', 'SHIPPED', 'COMPLETED', 'CANCELLED']),
    row_color: z.enum(['WHITE', 'ORANGE', 'GRAY']),
    supplier_name: z.string().max(200).nullable(),
    po_number: z.string().max(100).nullable(),
    destination: z.string().max(200).nullable(),
    ship_method: z.string().max(100).nullable(),
    invoice_number: z.string().max(100).nullable(),
    comments: z.string().max(2000).nullable(),
    pi_sent: z.boolean(),
    bs_processed: z.boolean(),
    dev_status: z.string().max(50).nullable(),
    physical_test: z.string().max(50).nullable(),
    plan_month: z.string().max(20).nullable(),
    plan_stage: z.string().max(50).nullable(),
    order_priority: z.number().int().nullable(),
    lead_time: z.number().int().nullable(),
    payment_terms: z.string().max(200).nullable(),
    division: z.string().max(100).nullable(),
};

export async function updateOrderLineField(
    id: string,
    field: string,
    value: unknown,
    expectedUpdatedAt: string,
): Promise<ActionResult<OrderLineRow>> {
    const ctx = await getUserContext();
    if (!ctx) {
        return { success: false, error: 'UNAUTHORIZED', message: '인증이 필요합니다' };
    }

    // 필드 검증
    const validator = fieldValidators[field];
    if (!validator) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: `수정할 수 없는 필드입니다: ${field}`,
        };
    }

    const parsed = validator.safeParse(value);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();

    // Optimistic locking: updated_at 비교
    const { data: current } = await supabase
        .from('order_lines')
        .select('updated_at, brand')
        .eq('id', id)
        .single();

    if (!current) {
        return { success: false, error: 'NOT_FOUND', message: '오더 라인을 찾을 수 없습니다' };
    }

    if (current.updated_at !== expectedUpdatedAt) {
        return {
            success: false,
            error: 'CONFLICT',
            message: '다른 사용자가 이미 수정했습니다. 새로고침 후 다시 시도하세요.',
        };
    }

    const { data, error } = await supabase
        .from('order_lines')
        .update({
            [field]: parsed.data,
            updated_by: ctx.userId,
        })
        .eq('id', id)
        .select()
        .single();

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.ORDER_LINES);

    return { success: true, data: data as OrderLineRow };
}

// ---------------------------------------------------------------------------
// 15.7 — Excel 가져오기/내보내기
// ---------------------------------------------------------------------------

export interface ImportResult {
    total: number;
    success: number;
    failed: number;
    errors: Array<{ row: number; message: string }>;
}

export async function importOrderLines(
    seasonId: string,
    brand: Brand,
    rows: Array<Record<string, unknown>>,
): Promise<ActionResult<ImportResult>> {
    const ctx = await getUserContext();
    if (!ctx) {
        return { success: false, error: 'UNAUTHORIZED', message: '인증이 필요합니다' };
    }

    const supabase = await createServerSupabaseClient();
    const result: ImportResult = { total: rows.length, success: 0, failed: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i]!;
        const { error } = await supabase.from('order_lines').insert({
            ...row,
            season_id: seasonId,
            brand,
            created_by: ctx.userId,
            updated_by: ctx.userId,
        });

        if (error) {
            result.failed++;
            result.errors.push({ row: i + 1, message: error.message });
        } else {
            result.success++;
        }
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.ORDER_LINES);

    return { success: true, data: result };
}

export async function exportOrderLines(
    filters: OrderLineFilters = {},
): Promise<ActionResult<OrderLineRow[]>> {
    const ctx = await getUserContext();
    if (!ctx) {
        return { success: false, error: 'UNAUTHORIZED', message: '인증이 필요합니다' };
    }

    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

    const brandFilter = getBrandFilter(ctx);
    if (brandFilter) {
        query = query.in('brand', brandFilter);
    }
    if (filters.season_id) {
        query = query.eq('season_id', filters.season_id);
    }
    if (filters.brand) {
        query = query.eq('brand', filters.brand);
    }

    const { data, error } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: (data ?? []) as OrderLineRow[] };
}
