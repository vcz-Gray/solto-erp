'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import { invalidateCache, CACHE_KEYS } from '@solto/shared';
import type { ActionResult, Season, Brand, SeasonType } from '@solto/shared';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getKV(): import('@solto/shared').CacheClient | null {
    return null;
}

const seasonCreateSchema = z.object({
    code: z.string().min(1, '시즌 코드를 입력하세요').max(20),
    brand: z.enum(['MK', 'COACH', 'KS']),
    year: z.number().int().min(2020).max(2040),
    season_type: z.enum(['Spring', 'Fall', 'Trans', 'Resort', 'Holiday']),
    fy_code: z.string().max(20).optional().nullable(),
});

const seasonUpdateSchema = seasonCreateSchema.partial().extend({
    status: z.enum(['ACTIVE', 'CLOSED']).optional(),
});

// ---------------------------------------------------------------------------
// Season CRUD
// ---------------------------------------------------------------------------

export async function createSeason(input: Record<string, unknown>): Promise<ActionResult<Season>> {
    const parsed = seasonCreateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.from('seasons').insert(parsed.data).select().single();

    if (error) {
        if (error.code === '23505') {
            return { success: false, error: 'DUPLICATE', message: '중복된 시즌 코드입니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.SEASONS);

    return { success: true, data: data as unknown as Season };
}

export async function updateSeason(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<Season>> {
    const parsed = seasonUpdateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('seasons')
        .update(parsed.data)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return { success: false, error: 'NOT_FOUND', message: '시즌을 찾을 수 없습니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.SEASONS);

    return { success: true, data: data as unknown as Season };
}

/** 시즌 마감 — status=CLOSED 설정. 마감 후 관련 오더 수정 불가 */
export async function closeSeason(id: string): Promise<ActionResult<Season>> {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
        .from('seasons')
        .update({ status: 'CLOSED' })
        .eq('id', id)
        .eq('status', 'ACTIVE')
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return { success: false, error: 'NOT_FOUND', message: '활성 시즌을 찾을 수 없습니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.SEASONS);
    await invalidateCache(kv, CACHE_KEYS.ORDER_LINES);

    return { success: true, data: data as unknown as Season };
}

// ---------------------------------------------------------------------------
// Season Search
// ---------------------------------------------------------------------------

export interface SeasonFilters {
    brand?: Brand;
    season_type?: SeasonType;
    status?: string;
    query?: string;
}

export async function searchSeasons(
    filters: SeasonFilters = {},
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: Season[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = supabase
        .from('seasons')
        .select('*', { count: 'exact' })
        .order('year', { ascending: false })
        .order('code', { ascending: true })
        .range(offset, offset + pageSize - 1);

    if (filters.brand) {
        query = query.eq('brand', filters.brand);
    }
    if (filters.season_type) {
        query = query.eq('season_type', filters.season_type);
    }
    if (filters.status) {
        query = query.eq('status', filters.status);
    }
    if (filters.query) {
        const q = filters.query.trim();
        query = query.or(`code.ilike.%${q}%,fy_code.ilike.%${q}%`);
    }

    const { data, error, count } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return {
        success: true,
        data: { data: (data ?? []) as unknown as Season[], total: count ?? 0 },
    };
}
