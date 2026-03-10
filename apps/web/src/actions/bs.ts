'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult } from '@solto/shared';

/** SPEC-05 Task 5.1: CEO B&S 요약 조회 */
export async function getCEOBSSummary(filters?: {
    date_from?: string;
    date_to?: string;
    region?: string;
}): Promise<{
    totalBuying: number;
    totalSelling: number;
    profit: number;
    profitRate: number;
    byBrand: Array<{ brand: string; buying: number; selling: number; profit: number }>;
    byRegion: Array<{ region: string; buying: number; selling: number }>;
    monthlyTrend: Array<{ month: string; buying: number; selling: number }>;
}> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('buying_selling')
        .select(
            'brand, region, buying_amount, selling_amount, krw_buying_amount, krw_selling_amount, processed_date, approval_status',
        )
        .is('deleted_at', null)
        .neq('approval_status', 'REJECTED');

    if (filters?.date_from) query = query.gte('processed_date', filters.date_from);
    if (filters?.date_to) query = query.lte('processed_date', filters.date_to);
    if (filters?.region) query = query.eq('region', filters.region);

    const { data } = await query;
    const rows = (data || []) as Array<Record<string, unknown>>;

    let totalBuying = 0,
        totalSelling = 0;
    const brandMap = new Map<string, { buying: number; selling: number }>();
    const regionMap = new Map<string, { buying: number; selling: number }>();
    const monthMap = new Map<string, { buying: number; selling: number }>();

    for (const r of rows) {
        const buying = Number(r.krw_buying_amount || r.buying_amount) || 0;
        const selling = Number(r.krw_selling_amount || r.selling_amount) || 0;
        totalBuying += buying;
        totalSelling += selling;

        const brand = (r.brand as string) || 'OTHER';
        const bm = brandMap.get(brand) || { buying: 0, selling: 0 };
        bm.buying += buying;
        bm.selling += selling;
        brandMap.set(brand, bm);

        const region = (r.region as string) || 'UNKNOWN';
        const rm = regionMap.get(region) || { buying: 0, selling: 0 };
        rm.buying += buying;
        rm.selling += selling;
        regionMap.set(region, rm);

        const month = ((r.processed_date as string) || '').slice(0, 7);
        if (month) {
            const mm = monthMap.get(month) || { buying: 0, selling: 0 };
            mm.buying += buying;
            mm.selling += selling;
            monthMap.set(month, mm);
        }
    }

    const profit = totalSelling - totalBuying;
    const profitRate = totalSelling > 0 ? (profit / totalSelling) * 100 : 0;

    return {
        totalBuying,
        totalSelling,
        profit,
        profitRate: Math.round(profitRate * 100) / 100,
        byBrand: Array.from(brandMap.entries()).map(([brand, v]) => ({
            brand,
            buying: v.buying,
            selling: v.selling,
            profit: v.selling - v.buying,
        })),
        byRegion: Array.from(regionMap.entries()).map(([region, v]) => ({
            region,
            buying: v.buying,
            selling: v.selling,
        })),
        monthlyTrend: Array.from(monthMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([month, v]) => ({ month, buying: v.buying, selling: v.selling })),
    };
}

/** SPEC-05 Task 6.1: 다단계 결재 처리 */
export async function submitForApproval(bsId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 결재 상태 업데이트
    const { error } = await supabase
        .from('buying_selling')
        .update({ approval_status: 'PENDING', updated_by: user.id })
        .eq('id', bsId);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: '결재 요청 실패' };

    // 결재 이력 기록
    await supabase.from('approval_histories').insert({
        entity_type: 'buying_selling',
        entity_id: bsId,
        action: 'SUBMITTED',
        from_status: 'DRAFT',
        to_status: 'PENDING',
        performed_by: user.id,
    });

    // 알림 생성 (팀장에게)
    await supabase.from('notifications').insert({
        user_id: user.id,
        type: 'APPROVAL_REQUEST',
        title: 'B&S 결재 요청',
        message: 'B&S 결재 요청이 접수되었습니다.',
        entity_type: 'buying_selling',
        entity_id: bsId,
        link: `/bs/${bsId}`,
    });

    revalidatePath('/bs');
    revalidatePath('/bs/approval');
    return { success: true, data: undefined };
}

/** SPEC-05 Task 6.2: 대리 결재자 설정 */
export async function setDelegateApprover(input: {
    delegator_id: string;
    delegate_id: string;
    start_date: string;
    end_date: string;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { error } = await supabase.from('delegate_approvers').insert({
        delegator_id: input.delegator_id,
        delegate_id: input.delegate_id,
        start_date: input.start_date,
        end_date: input.end_date,
        created_by: user.id,
    });

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: '대리 결재자 설정 실패' };
    return { success: true, data: undefined };
}

/** SPEC-05 Task 6.4: 결재 이력 타임라인 조회 */
export async function getApprovalTimeline(bsId: string): Promise<
    Array<{
        id: string;
        action: string;
        from_status: string;
        to_status: string;
        performed_by: string;
        performed_at: string;
        comment: string | null;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('approval_histories')
        .select('*')
        .eq('entity_type', 'buying_selling')
        .eq('entity_id', bsId)
        .order('created_at', { ascending: true });

    return (data || []).map((r: Record<string, unknown>) => ({
        id: r.id as string,
        action: (r.action as string) || '',
        from_status: (r.from_status as string) || '',
        to_status: (r.to_status as string) || '',
        performed_by: (r.performed_by as string) || '',
        performed_at: (r.created_at as string) || '',
        comment: (r.comment as string) || null,
    }));
}

/** SPEC-05 Task 7.2: 환율 적용 규칙 — 거래일 기준 환율 자동 적용 */
export async function applyExchangeRate(bsId: string): Promise<
    ActionResult<{
        rate: number;
        krwBuying: number;
        krwSelling: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: bs } = await supabase
        .from('buying_selling')
        .select('processed_date, buying_amount, selling_amount, currency')
        .eq('id', bsId)
        .single();

    if (!bs) return { success: false, error: 'NOT_FOUND', message: 'B&S 레코드 없음' };

    const bsRecord = bs as Record<string, unknown>;
    if (bsRecord.currency === 'KRW') {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: 'KRW 거래는 환율 적용 불필요',
        };
    }

    // 거래일 기준 환율 조회
    const { data: rate } = await supabase
        .from('exchange_rates')
        .select('id, rate')
        .eq('rate_date', bsRecord.processed_date)
        .eq('from_currency', 'USD')
        .eq('to_currency', 'KRW')
        .single();

    let exchangeRate: number;
    let rateId: string;

    if (rate) {
        exchangeRate = Number(rate.rate);
        rateId = rate.id;
    } else {
        // 가장 최근 환율 사용
        const { data: latestRate } = await supabase
            .from('exchange_rates')
            .select('id, rate')
            .eq('from_currency', 'USD')
            .eq('to_currency', 'KRW')
            .order('rate_date', { ascending: false })
            .limit(1)
            .single();

        if (!latestRate) return { success: false, error: 'NOT_FOUND', message: '환율 데이터 없음' };
        exchangeRate = Number(latestRate.rate);
        rateId = latestRate.id;
    }

    const buying = Number(bsRecord.buying_amount) || 0;
    const selling = Number(bsRecord.selling_amount) || 0;
    const krwBuying = Math.round(buying * exchangeRate);
    const krwSelling = Math.round(selling * exchangeRate);

    await supabase
        .from('buying_selling')
        .update({
            exchange_rate_id: rateId,
            krw_buying_amount: krwBuying,
            krw_selling_amount: krwSelling,
            updated_by: user.id,
        })
        .eq('id', bsId);

    revalidatePath('/bs');
    return { success: true, data: { rate: exchangeRate, krwBuying, krwSelling } };
}

/** SPEC-05 Task 8.1: B&S 한국/베트남 분리 조회 */
export async function getBSByRegion(filters: {
    region: 'KOREA' | 'VIETNAM' | 'ALL';
    date_from?: string;
    date_to?: string;
    brand?: string;
    page?: number;
    pageSize?: number;
}): Promise<{ data: Record<string, unknown>[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('buying_selling')
        .select('*, suppliers:supplier_name', { count: 'exact' })
        .is('deleted_at', null);

    if (filters.region !== 'ALL') query = query.eq('region', filters.region);
    if (filters.date_from) query = query.gte('processed_date', filters.date_from);
    if (filters.date_to) query = query.lte('processed_date', filters.date_to);
    if (filters.brand) query = query.eq('brand', filters.brand);

    query = query.order('processed_date', { ascending: false }).range(from, to);

    const { data, count, error } = await query;
    if (error) return { data: [], total: 0 };
    return { data: (data || []) as Record<string, unknown>[], total: count || 0 };
}
