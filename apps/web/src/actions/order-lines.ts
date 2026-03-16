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

// --- 컨펌 만료 오더 자동 구분 (요구사항 12) ---

type ExpiredConfirmOrder = {
    id: string;
    po_number: string | null;
    item_code: string | null;
    supplier_name: string | null;
    confirm_expiry_date: string;
    status: string;
    expiry_status: 'EXPIRED' | 'UPCOMING_D7' | 'UPCOMING_D3' | 'UPCOMING_D1';
    days_remaining: number;
};

export async function getExpiredConfirmOrders(filters?: {
    brand?: string;
    season_id?: string;
    include_upcoming?: boolean;
}): Promise<ActionResult<ExpiredConfirmOrder[]>> {
    const ctx = await getUserContext();
    if (!ctx) return { success: false, error: 'UNAUTHORIZED', message: '인증이 필요합니다' };

    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('order_lines')
        .select('id, po_number, item_code, supplier_name, confirm_expiry_date, status')
        .not('confirm_expiry_date', 'is', null)
        .is('deleted_at', null);

    const brandFilter = getBrandFilter(ctx);
    if (brandFilter) query = query.in('brand', brandFilter);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);

    const { data, error } = await query.order('confirm_expiry_date', { ascending: true });
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const now = new Date();
    const results: ExpiredConfirmOrder[] = [];

    for (const row of data || []) {
        const expiryDate = new Date(row.confirm_expiry_date as string);
        const diffMs = expiryDate.getTime() - now.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        let expiryStatus: ExpiredConfirmOrder['expiry_status'];
        if (diffDays < 0) {
            expiryStatus = 'EXPIRED';
        } else if (diffDays <= 1) {
            expiryStatus = 'UPCOMING_D1';
        } else if (diffDays <= 3) {
            expiryStatus = 'UPCOMING_D3';
        } else if (diffDays <= 7) {
            expiryStatus = 'UPCOMING_D7';
        } else {
            continue; // Not expired or upcoming
        }

        if (!filters?.include_upcoming && expiryStatus !== 'EXPIRED') continue;

        results.push({
            id: row.id,
            po_number: row.po_number as string | null,
            item_code: row.item_code as string | null,
            supplier_name: row.supplier_name as string | null,
            confirm_expiry_date: row.confirm_expiry_date as string,
            status: row.status as string,
            expiry_status: expiryStatus,
            days_remaining: Math.max(diffDays, 0),
        });
    }

    return { success: true, data: results };
}

export async function updateConfirmExpiryDate(
    orderLineId: string,
    date: string,
): Promise<ActionResult<void>> {
    const ctx = await getUserContext();
    if (!ctx) return { success: false, error: 'UNAUTHORIZED', message: '인증이 필요합니다' };

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('order_lines')
        .update({ confirm_expiry_date: date, updated_by: ctx.userId })
        .eq('id', orderLineId);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.ORDER_LINES);
    return { success: true, data: undefined };
}
