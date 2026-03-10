'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import { invalidateCache, CACHE_KEYS } from '@solto/shared';
import type { ActionResult, Factory, ActiveStatus } from '@solto/shared';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getKV(): import('@solto/shared').CacheClient | null {
    return null;
}

const factoryCreateSchema = z.object({
    name: z.string().min(1, '공장명을 입력하세요').max(200),
    location: z.string().max(200).optional().nullable(),
    country: z.string().max(50).optional().nullable(),
    factory_type: z.enum(['원단', '전사지', '가공']).optional().nullable(),
    capacity_monthly: z.number().int().positive().optional().nullable(),
    specialties: z.array(z.string()).optional().nullable(),
});

const factoryUpdateSchema = factoryCreateSchema.partial().extend({
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

// ---------------------------------------------------------------------------
// Factory CRUD
// ---------------------------------------------------------------------------

export async function createFactory(
    input: Record<string, unknown>,
): Promise<ActionResult<Factory>> {
    const parsed = factoryCreateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.from('factories').insert(parsed.data).select().single();

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.FACTORIES);

    return { success: true, data: data as unknown as Factory };
}

export async function updateFactory(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<Factory>> {
    const parsed = factoryUpdateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('factories')
        .update(parsed.data)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return { success: false, error: 'NOT_FOUND', message: '공장을 찾을 수 없습니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.FACTORIES);

    return { success: true, data: data as unknown as Factory };
}

// ---------------------------------------------------------------------------
// Factory Search
// ---------------------------------------------------------------------------

export interface FactoryFilters {
    status?: ActiveStatus;
    query?: string;
}

export async function searchFactories(
    filters: FactoryFilters = {},
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: Factory[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = supabase
        .from('factories')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);

    if (filters.status) {
        query = query.eq('status', filters.status);
    }
    if (filters.query) {
        const q = filters.query.trim();
        query = query.or(`name.ilike.%${q}%,location.ilike.%${q}%`);
    }

    const { data, error, count } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return {
        success: true,
        data: { data: (data ?? []) as unknown as Factory[], total: count ?? 0 },
    };
}

/** 활성 공장 목록 조회 (드롭다운용) */
export async function getActiveFactories(): Promise<Factory[]> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('factories')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('name');

    if (error || !data) return [];
    return data as unknown as Factory[];
}
