'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import { tokenCreateSchema, invalidateCache, CACHE_KEYS } from '@solto/shared';
import type { ActionResult } from '@solto/shared';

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
// Types
// ---------------------------------------------------------------------------

export interface TokenRow {
    id: string;
    token: string;
    category: string;
    canonical_form: string | null;
    synonyms: string[];
    priority: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface NormalizationCandidate {
    product_id: string;
    product_name: string;
    internal_code: string;
    confidence: number;
}

export interface NormalizationResult {
    tokens: string[];
    candidates: NormalizationCandidate[];
    autoMatched: boolean;
    matchedProductId?: string;
}

// ---------------------------------------------------------------------------
// 17.1 — Token Dictionary CRUD
// ---------------------------------------------------------------------------

export async function createToken(input: Record<string, unknown>): Promise<ActionResult<TokenRow>> {
    const parsed = tokenCreateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('token_dictionary')
        .insert(parsed.data)
        .select()
        .single();

    if (error) {
        if (error.code === '23505') {
            return { success: false, error: 'DUPLICATE', message: '중복된 토큰입니다' };
        }
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.TOKEN_DICT);

    return { success: true, data: data as unknown as TokenRow };
}

export async function updateToken(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<TokenRow>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('token_dictionary')
        .update(input)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.TOKEN_DICT);

    return { success: true, data: data as unknown as TokenRow };
}

export async function deactivateToken(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('token_dictionary')
        .update({ is_active: false })
        .eq('id', id);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const kv = getKV();
    await invalidateCache(kv, CACHE_KEYS.TOKEN_DICT);

    return { success: true, data: undefined };
}

export async function searchTokens(
    query = '',
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: TokenRow[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    let q = supabase
        .from('token_dictionary')
        .select('*', { count: 'exact' })
        .order('priority', { ascending: false })
        .order('token', { ascending: true })
        .range(offset, offset + pageSize - 1);

    if (query) {
        q = q.or(
            `token.ilike.%${query}%,canonical_form.ilike.%${query}%,category.ilike.%${query}%`,
        );
    }

    const { data, error, count } = await q;

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return {
        success: true,
        data: { data: (data ?? []) as unknown as TokenRow[], total: count ?? 0 },
    };
}

// ---------------------------------------------------------------------------
// 17.2 — Description 정규화 로직
// ---------------------------------------------------------------------------

export async function normalizeDescription(
    description: string,
): Promise<ActionResult<NormalizationResult>> {
    if (!description?.trim()) {
        return { success: false, error: 'VALIDATION_ERROR', message: 'Description을 입력하세요' };
    }

    const supabase = await createServerSupabaseClient();

    // 1. 토큰 사전 로드
    const { data: dictData } = await supabase
        .from('token_dictionary')
        .select('*')
        .eq('is_active', true)
        .order('priority', { ascending: false });

    const dictionary = (dictData ?? []) as unknown as TokenRow[];

    // 2. 토큰 분해
    const rawTokens = description
        .toUpperCase()
        .replace(/[^A-Z0-9가-힣\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);

    // 3. 토큰 분류 및 정규화
    const normalizedTokens: string[] = [];
    for (const raw of rawTokens) {
        const match = dictionary.find((d) => d.token === raw || d.synonyms.includes(raw));
        if (match) {
            normalizedTokens.push(match.canonical_form ?? match.token);
        } else {
            normalizedTokens.push(raw);
        }
    }

    // 4. Product DB 매칭
    const searchStr = normalizedTokens.join(' ');
    const { data: products } = await supabase
        .from('products')
        .select('id, canonical_name, internal_code')
        .is('deleted_at', null)
        .or(`canonical_name.ilike.%${searchStr}%`)
        .limit(10);

    // 5. Confidence 계산
    const candidates: NormalizationCandidate[] = (products ?? [])
        .map((p) => {
            const name = (p.canonical_name as string).toUpperCase();
            const matchCount = normalizedTokens.filter((t) => name.includes(t)).length;
            const confidence =
                normalizedTokens.length > 0 ? matchCount / normalizedTokens.length : 0;
            return {
                product_id: p.id as string,
                product_name: p.canonical_name as string,
                internal_code: p.internal_code as string,
                confidence: Math.round(confidence * 100) / 100,
            };
        })
        .sort((a, b) => b.confidence - a.confidence);

    // 6. 자동 매칭 판정
    const topCandidate = candidates[0];
    let autoMatched = false;
    let matchedProductId: string | undefined;

    if (topCandidate && topCandidate.confidence >= 0.85) {
        autoMatched = true;
        matchedProductId = topCandidate.product_id;

        // 자동 ProductAlias 생성 (verified=false)
        await supabase.from('product_aliases').insert({
            product_id: matchedProductId,
            alias_name: description.trim(),
            confidence: topCandidate.confidence,
            verified: false,
        });
    }

    return {
        success: true,
        data: {
            tokens: normalizedTokens,
            candidates,
            autoMatched,
            matchedProductId,
        },
    };
}

// ---------------------------------------------------------------------------
// 17.3 — Human-in-the-Loop 확인 큐
// ---------------------------------------------------------------------------

export interface ConfirmationQueueItem {
    alias_id: string;
    alias_name: string;
    product_id: string;
    product_name: string;
    internal_code: string;
    confidence: number;
    supplier_id: string | null;
    created_at: string;
}

export async function getConfirmationQueue(
    page = 1,
    pageSize = 50,
): Promise<ActionResult<{ data: ConfirmationQueueItem[]; total: number }>> {
    const supabase = await createServerSupabaseClient();
    const offset = (page - 1) * pageSize;

    const { data, error, count } = await supabase
        .from('product_aliases')
        .select(
            'id, alias_name, product_id, confidence, supplier_id, created_at, products(canonical_name, internal_code)',
            { count: 'exact' },
        )
        .eq('verified', false)
        .order('confidence', { ascending: false })
        .range(offset, offset + pageSize - 1);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const items: ConfirmationQueueItem[] = (data ?? []).map((row: Record<string, unknown>) => {
        const product = row.products as Record<string, unknown> | null;
        return {
            alias_id: row.id as string,
            alias_name: row.alias_name as string,
            product_id: row.product_id as string,
            product_name: (product?.canonical_name as string) ?? '',
            internal_code: (product?.internal_code as string) ?? '',
            confidence: row.confidence as number,
            supplier_id: row.supplier_id as string | null,
            created_at: row.created_at as string,
        };
    });

    return { success: true, data: { data: items, total: count ?? 0 } };
}

export async function approveMatch(aliasId: string): Promise<ActionResult> {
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

export async function rejectMatch(aliasId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase.from('product_aliases').delete().eq('id', aliasId);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: undefined };
}

export async function batchApproveMatches(
    aliasIds: string[],
): Promise<ActionResult<{ approved: number }>> {
    const userId = await getCurrentUserId();
    const supabase = await createServerSupabaseClient();

    const { error, count } = await supabase
        .from('product_aliases')
        .update({
            verified: true,
            verified_by: userId,
            verified_at: new Date().toISOString(),
        })
        .in('id', aliasIds);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    return { success: true, data: { approved: count ?? aliasIds.length } };
}

// ---------------------------------------------------------------------------
// 17.4 — 매칭 정확도 통계
// ---------------------------------------------------------------------------

export interface MatchingStats {
    total_aliases: number;
    verified_count: number;
    unverified_count: number;
    avg_confidence: number;
    high_confidence_count: number; // >= 0.85
    medium_confidence_count: number; // 0.70 ~ 0.85
    low_confidence_count: number; // < 0.70
}

export async function getMatchingStats(): Promise<ActionResult<MatchingStats>> {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase.from('product_aliases').select('confidence, verified');

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    }

    const rows = data ?? [];
    const total_aliases = rows.length;
    const verified_count = rows.filter((r) => r.verified).length;
    const unverified_count = total_aliases - verified_count;
    const avg_confidence =
        total_aliases > 0
            ? Math.round(
                  (rows.reduce((sum, r) => sum + (r.confidence ?? 0), 0) / total_aliases) * 100,
              ) / 100
            : 0;
    const high_confidence_count = rows.filter((r) => (r.confidence ?? 0) >= 0.85).length;
    const medium_confidence_count = rows.filter(
        (r) => (r.confidence ?? 0) >= 0.7 && (r.confidence ?? 0) < 0.85,
    ).length;
    const low_confidence_count = rows.filter((r) => (r.confidence ?? 0) < 0.7).length;

    return {
        success: true,
        data: {
            total_aliases,
            verified_count,
            unverified_count,
            avg_confidence,
            high_confidence_count,
            medium_confidence_count,
            low_confidence_count,
        },
    };
}
