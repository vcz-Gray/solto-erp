'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import {
    productCreateSchema,
    productUpdateSchema,
    generateInternalCode,
    invalidateCache,
    CACHE_KEYS,
} from '@solto/shared';
import type { ActionResult, Product, ProductAlias, Brand, ProductType } from '@solto/shared';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getKV(): import('@solto/shared').CacheClient | null {
    // Vercel KV는 배포 환경에서만 사용 가능 — 로컬에서는 null 반환
    return null;
}

async function getCurrentUserId(): Promise<string | null> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
}

/** 다음 시퀀스 번호를 가져온다 (brand + product_type 조합 기준) */
async function getNextSequence(brand: Brand, productType: ProductType): Promise<number> {
    const supabase = await createServerSupabaseClient();
    const prefix = `${brand}-`;
    const { data } = await supabase
        .from('products')
        .select('internal_code')
        .like('internal_code', `${prefix}%`)
        .order('internal_code', { ascending: false })
        .limit(100);

    if (!data || data.length === 0) return 1;

    // 같은 brand의 모든 코드에서 최대 시퀀스를 찾는다
    let maxSeq = 0;
    for (const row of data) {
        const match = row.internal_code.match(/-(\d{4})$/);
        if (match) {
            const seq = parseInt(match[1]!, 10);
            if (seq > maxSeq) maxSeq = seq;
        }
    }
    return maxSeq + 1;
}

// ---------------------------------------------------------------------------
// 9.1 — Product CRUD
// ---------------------------------------------------------------------------

export async function createProduct(
    input: Record<string, unknown>,
): Promise<ActionResult<Product>> {
    const parsed = productCreateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const userId = await getCurrentUserId();
    const { brand, product_type, ...rest } = parsed.data;

    // internal_code 자동 생성
    const seq = await getNextSequence(brand, product_type);
    const internal_code = generateInternalCode(brand, product_type, seq);

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('products')
        .insert({
            ...rest,
            brand,
            product_type,
            internal_code,
            created_by: userId,
            updated_by: userId,
        })
        .select()
        .single();

    if (error) {
        if (error.code === '23505') {
            return { success: false, error: 'DUPLICATE', message: '중복된 제품 코드입니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    // KV 캐시 무효화
    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.PRODUCTS);

    return { success: true, data: data as unknown as Product };
}

export async function updateProduct(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<Product>> {
    const parsed = productUpdateSchema.safeParse(input);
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
        .from('products')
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
            return { success: false, error: 'NOT_FOUND', message: '제품을 찾을 수 없습니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.PRODUCTS);

    return { success: true, data: data as unknown as Product };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase
        .from('products')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)
        .is('deleted_at', null);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.PRODUCTS);

    return { success: true, data: undefined };
}

export interface ProductFilters {
    brand?: Brand;
    product_type?: ProductType;
    status?: string;
    query?: string;
}

export async function searchProducts(
    filters: ProductFilters = {},
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: Product[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let query = supabase
        .from('products')
        .select('*, product_aliases(alias_name)', { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);

    if (filters.brand) {
        query = query.eq('brand', filters.brand);
    }
    if (filters.product_type) {
        query = query.eq('product_type', filters.product_type);
    }
    if (filters.status) {
        query = query.eq('status', filters.status);
    }

    // 통합 검색: internal_code, canonical_name, coach_t_code, alias_name
    if (filters.query) {
        const q = filters.query.trim();
        query = query.or(
            `internal_code.ilike.%${q}%,canonical_name.ilike.%${q}%,coach_t_code.ilike.%${q}%`,
        );
    }

    const { data, error, count } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    // alias_name 검색이 필요한 경우 별도 쿼리로 보완
    let products = (data ?? []) as unknown as Product[];
    const total = count ?? 0;

    if (filters.query) {
        const q = filters.query.trim().toLowerCase();
        // product_aliases 테이블에서 alias_name 매칭되는 product_id 조회
        const { data: aliasMatches } = await supabase
            .from('product_aliases')
            .select('product_id')
            .ilike('alias_name', `%${q}%`);

        if (aliasMatches && aliasMatches.length > 0) {
            const aliasProductIds = aliasMatches.map((a) => a.product_id);
            const existingIds = new Set(products.map((p) => p.id));
            const missingIds = aliasProductIds.filter((id) => !existingIds.has(id));

            if (missingIds.length > 0) {
                const { data: extraProducts } = await supabase
                    .from('products')
                    .select('*')
                    .in('id', missingIds)
                    .is('deleted_at', null);

                if (extraProducts) {
                    products = [...products, ...(extraProducts as unknown as Product[])];
                }
            }
        }
    }

    return { success: true, data: { data: products, total } };
}

// ---------------------------------------------------------------------------
// 9.2 — ProductAlias 관리
// ---------------------------------------------------------------------------

export async function createProductAlias(input: {
    product_id: string;
    alias_name: string;
    supplier_id?: string | null;
    confidence?: number;
    verified?: boolean;
}): Promise<ActionResult<ProductAlias>> {
    if (!input.product_id || !input.alias_name?.trim()) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: 'product_id와 alias_name은 필수입니다',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('product_aliases')
        .insert({
            product_id: input.product_id,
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
    await invalidateCache(kv, CACHE_KEYS.PRODUCTS);

    return { success: true, data: data as unknown as ProductAlias };
}

export async function verifyProductAlias(aliasId: string): Promise<ActionResult> {
    const userId = await getCurrentUserId();
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase
        .from('product_aliases')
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

// ---------------------------------------------------------------------------
// 9.4 — Excel 일괄 업로드 / 내보내기
// ---------------------------------------------------------------------------

export interface BulkUploadResult {
    total: number;
    success: number;
    failed: number;
    errors: Array<{ row: number; message: string }>;
}

export async function bulkUploadProducts(
    rows: Array<Record<string, unknown>>,
): Promise<ActionResult<BulkUploadResult>> {
    const userId = await getCurrentUserId();
    const supabase = await createServerSupabaseClient();
    const result: BulkUploadResult = { total: rows.length, success: 0, failed: 0, errors: [] };

    for (let i = 0; i < rows.length; i++) {
        const parsed = productCreateSchema.safeParse(rows[i]);
        if (!parsed.success) {
            result.failed++;
            result.errors.push({
                row: i + 1,
                message: parsed.error.errors[0]?.message || '검증 실패',
            });
            continue;
        }

        const { brand, product_type, ...rest } = parsed.data;
        const seq = await getNextSequence(brand, product_type);
        const internal_code = generateInternalCode(brand, product_type, seq);

        const { error } = await supabase.from('products').insert({
            ...rest,
            brand,
            product_type,
            internal_code,
            created_by: userId,
            updated_by: userId,
        });

        if (error) {
            result.failed++;
            result.errors.push({ row: i + 1, message: error.message });
        } else {
            result.success++;
        }
    }

    // 캐시 무효화
    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.PRODUCTS);

    return { success: true, data: result };
}

export async function exportProducts(
    filters: ProductFilters = {},
): Promise<ActionResult<Product[]>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('products')
        .select('*')
        .is('deleted_at', null)
        .order('internal_code', { ascending: true });

    if (filters.brand) query = query.eq('brand', filters.brand);
    if (filters.product_type) query = query.eq('product_type', filters.product_type);
    if (filters.status) query = query.eq('status', filters.status);

    const { data, error } = await query;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: (data ?? []) as unknown as Product[] };
}
