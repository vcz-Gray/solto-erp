'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import { colorCreateSchema, colorUpdateSchema, invalidateCache, CACHE_KEYS } from '@solto/shared';
import type { ActionResult, Color, ColorAlias, Brand } from '@solto/shared';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getKV(): import('@solto/shared').CacheClient | null {
    return null;
}

async function getCurrentUserId(): Promise<string | null> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
}

// ---------------------------------------------------------------------------
// 10.1 — Color CRUD
// ---------------------------------------------------------------------------

export async function createColor(input: Record<string, unknown>): Promise<ActionResult<Color>> {
    // P코드가 PXXXXX 형식이면 자동으로 brand=COACH 설정
    const raw = { ...input };
    if (typeof raw.p_code === 'string' && /^P\d{5}$/.test(raw.p_code)) {
        raw.brand = 'COACH';
    }

    const parsed = colorCreateSchema.safeParse(raw);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const userId = await getCurrentUserId();
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
        .from('colors')
        .insert({
            canonical_name: parsed.data.canonical_name,
            p_code: parsed.data.p_code ?? null,
            hex_code: parsed.data.hex_code ?? null,
            brand: parsed.data.brand,
            created_by: userId,
            updated_by: userId,
        })
        .select()
        .single();

    if (error) {
        if (error.code === '23505') {
            return { success: false, error: 'DUPLICATE', message: '중복된 칼라입니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.COLORS);

    return { success: true, data: data as unknown as Color };
}

export async function updateColor(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<Color>> {
    const parsed = colorUpdateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const userId = await getCurrentUserId();
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
        .from('colors')
        .update({
            ...parsed.data,
            updated_by: userId,
        })
        .eq('id', id)
        .is('deleted_at', null)
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return { success: false, error: 'NOT_FOUND', message: '칼라를 찾을 수 없습니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.COLORS);

    return { success: true, data: data as unknown as Color };
}

export async function deleteColor(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase
        .from('colors')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .is('deleted_at', null);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.COLORS);

    return { success: true, data: undefined };
}

// ---------------------------------------------------------------------------
// Color Filters & Search
// ---------------------------------------------------------------------------

export interface ColorFilters {
    brand?: Brand;
    status?: string;
    query?: string;
}

export async function searchColors(
    filters: ColorFilters = {},
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: Color[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = supabase
        .from('colors')
        .select('*', { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);

    if (filters.brand) {
        query = query.eq('brand', filters.brand);
    }
    if (filters.status) {
        query = query.eq('status', filters.status);
    }
    if (filters.query) {
        const q = filters.query.trim();
        query = query.or(`canonical_name.ilike.%${q}%,p_code.ilike.%${q}%`);
    }

    const { data, error, count } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: { data: (data ?? []) as unknown as Color[], total: count ?? 0 } };
}

// ---------------------------------------------------------------------------
// ColorAlias 관리
// ---------------------------------------------------------------------------

export async function createColorAlias(input: {
    color_id: string;
    alias_name: string;
    supplier_id?: string | null;
    confidence?: number;
    verified?: boolean;
}): Promise<ActionResult<ColorAlias>> {
    if (!input.color_id || !input.alias_name?.trim()) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: 'color_id와 alias_name은 필수입니다',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('color_aliases')
        .insert({
            color_id: input.color_id,
            alias_name: input.alias_name.trim(),
            supplier_id: input.supplier_id ?? null,
            confidence: input.confidence ?? 0,
            verified: input.verified ?? false,
        })
        .select()
        .single();

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.COLORS);

    return { success: true, data: data as unknown as ColorAlias };
}

export async function verifyColorAlias(aliasId: string): Promise<ActionResult> {
    const userId = await getCurrentUserId();
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase
        .from('color_aliases')
        .update({
            verified: true,
            verified_by: userId,
            verified_at: new Date().toISOString(),
        })
        .eq('id', aliasId);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: undefined };
}
