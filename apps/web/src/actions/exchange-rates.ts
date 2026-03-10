'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import { exchangeRateCreateSchema } from '@solto/shared';
import type { ActionResult, ExchangeRate, ExchangeRateFilters } from '@solto/shared';

export async function getExchangeRates(
    filters: ExchangeRateFilters = {},
): Promise<{ data: ExchangeRate[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('exchange_rates')
        .select('*', { count: 'exact' })
        .order('rate_date', { ascending: false });

    if (filters.date_from) query = query.gte('rate_date', filters.date_from);
    if (filters.date_to) query = query.lte('rate_date', filters.date_to);

    query = query.range(from, to);
    const { data, count, error } = await query;
    if (error) return { data: [], total: 0 };
    return { data: (data || []) as unknown as ExchangeRate[], total: count || 0 };
}

export async function createExchangeRate(
    input: Record<string, unknown>,
): Promise<ActionResult<ExchangeRate>> {
    const parsed = exchangeRateCreateSchema.safeParse(input);
    if (!parsed.success)
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값 확인',
        };

    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data, error } = await supabase
        .from('exchange_rates')
        .upsert(
            { ...parsed.data, created_by: user.id },
            { onConflict: 'rate_date,from_currency,to_currency' },
        )
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: data as unknown as ExchangeRate };
}

export async function updateExchangeRate(
    id: string,
    input: Record<string, unknown>,
): Promise<ActionResult<ExchangeRate>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('exchange_rates')
        .update(input)
        .eq('id', id)
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: data as unknown as ExchangeRate };
}

export async function getExchangeRateForDate(date: string): Promise<ExchangeRate | null> {
    const supabase = await createServerSupabaseClient();

    // 해당 날짜 환율 조회
    const { data } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('rate_date', date)
        .eq('from_currency', 'USD')
        .eq('to_currency', 'KRW')
        .single();

    if (data) return data as unknown as ExchangeRate;

    // 기본 환율 조회
    const { data: defaultRate } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('is_default', true)
        .eq('from_currency', 'USD')
        .eq('to_currency', 'KRW')
        .order('rate_date', { ascending: false })
        .limit(1)
        .single();

    return defaultRate ? (defaultRate as unknown as ExchangeRate) : null;
}

/** 외부 API에서 환율 자동 조회 (한국은행 또는 exchangerate-api) */
export async function fetchExternalExchangeRate(
    date?: string,
): Promise<ActionResult<ExchangeRate>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const targetDate = date || new Date().toISOString().split('T')[0]!;

    try {
        // exchangerate-api.com 무료 API 사용
        const resp = await fetch(`https://api.exchangerate-api.com/v4/latest/USD`);
        const data = await resp.json();
        const krwRate = data?.rates?.KRW;

        if (!krwRate) {
            return {
                success: false,
                error: 'INTERNAL_ERROR',
                message: '환율 데이터를 가져올 수 없습니다',
            };
        }

        // DB에 저장
        const { data: saved, error } = await supabase
            .from('exchange_rates')
            .upsert(
                {
                    rate_date: targetDate,
                    from_currency: 'USD',
                    to_currency: 'KRW',
                    rate: krwRate,
                    source: 'exchangerate-api',
                    created_by: user.id,
                },
                { onConflict: 'rate_date,from_currency,to_currency' },
            )
            .select()
            .single();

        if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
        return { success: true, data: saved as unknown as ExchangeRate };
    } catch (err) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: `환율 조회 실패: ${err instanceof Error ? err.message : '알 수 없는 오류'}`,
        };
    }
}

/** 환율 이력 차트 데이터 조회 */
export async function getExchangeRateHistory(
    days = 90,
): Promise<Array<{ date: string; rate: number }>> {
    const supabase = await createServerSupabaseClient();
    const fromDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;

    const { data } = await supabase
        .from('exchange_rates')
        .select('rate_date, rate')
        .eq('from_currency', 'USD')
        .eq('to_currency', 'KRW')
        .gte('rate_date', fromDate)
        .order('rate_date', { ascending: true });

    return (data || []).map((r) => ({
        date: r.rate_date,
        rate: Number(r.rate),
    }));
}
