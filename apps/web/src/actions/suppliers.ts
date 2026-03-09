'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import {
    supplierCreateSchema,
    supplierUpdateSchema,
    invalidateCache,
    CACHE_KEYS,
} from '@solto/shared';
import type { ActionResult, Supplier, Brand } from '@solto/shared';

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
// 11.1 — Supplier CRUD
// ---------------------------------------------------------------------------

export async function createSupplier(
    input: Record<string, unknown>,
): Promise<ActionResult<Supplier>> {
    const parsed = supplierCreateSchema.safeParse(input);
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
        .from('suppliers')
        .insert({
            ...parsed.data,
            created_by: userId,
            updated_by: userId,
        })
        .select()
        .single();

    if (error) {
        if (error.code === '23505') {
            return { success: false, error: 'DUPLICATE', message: '중복된 업체입니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.SUPPLIERS);

    return { success: true, data: data as unknown as Supplier };
}

export async function updateSupplier(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<Supplier>> {
    const parsed = supplierUpdateSchema.safeParse(input);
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
        .from('suppliers')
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
            return { success: false, error: 'NOT_FOUND', message: '업체를 찾을 수 없습니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.SUPPLIERS);

    return { success: true, data: data as unknown as Supplier };
}

export async function deleteSupplier(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase
        .from('suppliers')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .is('deleted_at', null);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.SUPPLIERS);

    return { success: true, data: undefined };
}

// ---------------------------------------------------------------------------
// Supplier Filters & Search
// ---------------------------------------------------------------------------

export interface SupplierFilters {
    brand_domain?: Brand;
    country?: string;
    status?: string;
    query?: string;
}

export async function searchSuppliers(
    filters: SupplierFilters = {},
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: Supplier[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = supabase
        .from('suppliers')
        .select('*', { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);

    if (filters.brand_domain) {
        query = query.contains('brand_domain', [filters.brand_domain]);
    }
    if (filters.country) {
        query = query.eq('country', filters.country);
    }
    if (filters.status) {
        query = query.eq('status', filters.status);
    }
    if (filters.query) {
        const q = filters.query.trim();
        query = query.or(`name.ilike.%${q}%,short_name.ilike.%${q}%,sap_vendor_no.ilike.%${q}%`);
    }

    const { data, error, count } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return {
        success: true,
        data: { data: (data ?? []) as unknown as Supplier[], total: count ?? 0 },
    };
}

// ---------------------------------------------------------------------------
// Supplier Group 관리
// ---------------------------------------------------------------------------

export async function setSupplierGroup(
    supplierId: string,
    groupId: string | null,
): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase
        .from('suppliers')
        .update({ group_id: groupId })
        .eq('id', supplierId)
        .is('deleted_at', null);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: undefined };
}
