'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Tables } from '@solto/supabase';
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
    const rows = data || [];

    let totalBuying = 0,
        totalSelling = 0;
    const brandMap = new Map<string, { buying: number; selling: number }>();
    const regionMap = new Map<string, { buying: number; selling: number }>();
    const monthMap = new Map<string, { buying: number; selling: number }>();

    for (const r of rows) {
        const buying = Number(r.krw_buying_amount ?? r.buying_amount) || 0;
        const selling = Number(r.krw_selling_amount ?? r.selling_amount) || 0;
        totalBuying += buying;
        totalSelling += selling;

        const brand = r.brand || 'OTHER';
        const bm = brandMap.get(brand) || { buying: 0, selling: 0 };
        bm.buying += buying;
        bm.selling += selling;
        brandMap.set(brand, bm);

        const region = r.region || 'UNKNOWN';
        const rm = regionMap.get(region) || { buying: 0, selling: 0 };
        rm.buying += buying;
        rm.selling += selling;
        regionMap.set(region, rm);

        const month = (r.processed_date || '').slice(0, 7);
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
        bs_id: bsId,
        step: '1',
        action: 'SUBMITTED',
        actor_id: user.id,
        comment: null,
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
        original_approver_id: input.delegator_id,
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
        .eq('bs_id', bsId)
        .order('acted_at', { ascending: true });

    return (data || []).map((r) => ({
        id: r.id,
        action: r.action || '',
        from_status: '',
        to_status: '',
        performed_by: r.actor_id || '',
        performed_at: r.acted_at || '',
        comment: r.comment || null,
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

    if (bs.currency === 'KRW') {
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
        .eq('rate_date', bs.processed_date as string)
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

    const buying = Number(bs.buying_amount) || 0;
    const selling = Number(bs.selling_amount) || 0;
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
}): Promise<{ data: Tables<'buying_selling'>[]; total: number }> {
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
    return { data: data || [], total: count || 0 };
}

/** Stub: getBSRecords — B&S 레코드 목록 조회 */
export async function getBSRecords(filters?: {
    region?: string;
    brand?: string;
    approval_status?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    pageSize?: number;
}): Promise<{ data: Tables<'buying_selling'>[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('buying_selling')
        .select('*', { count: 'exact' })
        .is('deleted_at', null);

    if (filters?.region) query = query.eq('region', filters.region);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.approval_status) query = query.eq('approval_status', filters.approval_status);
    if (filters?.date_from) query = query.gte('processed_date', filters.date_from);
    if (filters?.date_to) query = query.lte('processed_date', filters.date_to);

    query = query.order('processed_date', { ascending: false }).range(from, to);
    const { data, count } = await query;
    return { data: data || [], total: count || 0 };
}

/** Stub: getBSRecord — 단일 B&S 레코드 조회 */
export async function getBSRecord(id: string): Promise<Tables<'buying_selling'> | null> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.from('buying_selling').select('*').eq('id', id).single();
    return data || null;
}

/** Stub: submitBS — B&S 결재 제출 */
export async function submitBS(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('buying_selling')
        .update({ approval_status: 'PENDING' })
        .eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/bs');
    return { success: true, data: undefined };
}

/** Stub: approveBS — B&S 승인 */
export async function approveBS(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('buying_selling')
        .update({ approval_status: 'APPROVED' })
        .eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/bs');
    return { success: true, data: undefined };
}

/** Stub: rejectBS — B&S 반려 */
export async function rejectBS(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('buying_selling')
        .update({ approval_status: 'REJECTED' })
        .eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/bs');
    return { success: true, data: undefined };
}

/** Stub: getBSMonthlyReport — 월별 B&S 요약 */
export async function getBSMonthlyReport(filters?: { month?: string; region?: string }): Promise<{
    totalBuying: number;
    totalSelling: number;
    margin: number;
    byBrand: Array<{ brand: string; buying: number; selling: number }>;
}> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('buying_selling')
        .select('brand, buying_amount, selling_amount, processed_date')
        .is('deleted_at', null);

    if (filters?.month) {
        query = query
            .gte('processed_date', `${filters.month}-01`)
            .lte('processed_date', `${filters.month}-31`);
    }
    if (filters?.region) query = query.eq('region', filters.region);

    const { data } = await query;
    const rows = data || [];
    let totalBuying = 0,
        totalSelling = 0;
    const brandMap = new Map<string, { buying: number; selling: number }>();

    for (const r of rows) {
        const buying = Number(r.buying_amount) || 0;
        const selling = Number(r.selling_amount) || 0;
        totalBuying += buying;
        totalSelling += selling;
        const brand = r.brand || 'OTHER';
        const bm = brandMap.get(brand) || { buying: 0, selling: 0 };
        bm.buying += buying;
        bm.selling += selling;
        brandMap.set(brand, bm);
    }

    return {
        totalBuying,
        totalSelling,
        margin: totalSelling - totalBuying,
        byBrand: Array.from(brandMap.entries()).map(([brand, v]) => ({ brand, ...v })),
    };
}

// --- 업체별 B&S 정리 (요구사항 14) ---

import type {
    BSBySupplierSummary,
    BSColorRule,
    VNBSPreview,
    VNBSConfirmInput,
    BSSortingPreview,
    BSSortingConfirm,
} from '@solto/shared';

export async function getBSBySupplier(filters?: {
    date_from?: string;
    date_to?: string;
    brand?: string;
    region?: string;
}): Promise<ActionResult<BSBySupplierSummary[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('buying_selling')
        .select('supplier_name, buying_amount, selling_amount, margin')
        .is('deleted_at', null);

    if (filters?.date_from) query = query.gte('processed_date', filters.date_from);
    if (filters?.date_to) query = query.lte('processed_date', filters.date_to);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.region) query = query.eq('region', filters.region);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const grouped = new Map<string, BSBySupplierSummary>();
    for (const row of data || []) {
        const name = row.supplier_name || '업체 미지정';
        const existing = grouped.get(name);
        if (existing) {
            existing.record_count++;
            existing.total_buying += row.buying_amount || 0;
            existing.total_selling += row.selling_amount || 0;
            existing.total_margin += row.margin || 0;
        } else {
            grouped.set(name, {
                supplier_name: name,
                record_count: 1,
                total_buying: row.buying_amount || 0,
                total_selling: row.selling_amount || 0,
                total_margin: row.margin || 0,
                outstanding_amount: 0,
            });
        }
    }

    return { success: true, data: [...grouped.values()] };
}

// --- B&S 색상 규칙 (요구사항 15) ---

export async function getBSColorRules(): Promise<ActionResult<BSColorRule[]>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('bs_color_rules')
        .select('*')
        .eq('is_active', true)
        .order('sort_position');

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: (data || []) as BSColorRule[] };
}

export async function createBSColorRule(input: {
    category: string;
    supplier_type?: string;
    color: string;
    sort_position: number;
}): Promise<ActionResult<BSColorRule>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('bs_color_rules')
        .insert({ ...input, is_active: true })
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: data as BSColorRule };
}

export async function updateBSColorRule(
    id: string,
    input: Partial<{
        category: string;
        supplier_type: string;
        color: string;
        sort_position: number;
        is_active: boolean;
    }>,
): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('bs_color_rules').update(input).eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: undefined };
}

export async function deleteBSColorRule(id: string): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('bs_color_rules')
        .update({ is_active: false })
        .eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: undefined };
}

// --- VN B&S 자동 생성 (요구사항 24) ---

export async function generateVNBS(filters?: {
    date_from?: string;
    date_to?: string;
    brand?: string;
}): Promise<ActionResult<VNBSPreview[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('shipments')
        .select('id, supplier_id, invoice_number')
        .eq('origin', 'VN')
        .eq('status', 'CONFIRMED');

    if (filters?.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters?.date_to) query = query.lte('shipment_date', filters.date_to);
    if (filters?.brand) query = query.eq('brand', filters.brand);

    const { data: shipments, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!shipments || shipments.length === 0) return { success: true, data: [] };

    const shipmentIds = shipments.map((s) => s.id);
    const { data: lines } = await supabase
        .from('shipment_lines')
        .select(
            'shipment_id, id, product_name, color_name, shipped_quantity, buying_unit_price, selling_unit_price, buying_amount, selling_amount',
        )
        .in('shipment_id', shipmentIds);

    const supplierIds = [
        ...new Set(shipments.map((s) => s.supplier_id).filter((x): x is string => Boolean(x))),
    ];
    const { data: suppliers } = await supabase
        .from('suppliers')
        .select('id, name')
        .in('id', supplierIds.length > 0 ? supplierIds : ['__none__']);
    const supplierMap = new Map((suppliers || []).map((s) => [s.id, s.name]));

    const grouped = new Map<string, VNBSPreview>();
    for (const shipment of shipments) {
        const spName = supplierMap.get(shipment.supplier_id || '') || '미지정';
        const shipLines = (lines || []).filter((l) => l.shipment_id === shipment.id);
        const existing = grouped.get(spName) || {
            supplier_name: spName,
            lines: [],
            total_buying: 0,
            total_selling: 0,
            total_margin: 0,
        };
        for (const line of shipLines) {
            existing.lines.push({
                shipment_line_id: line.id,
                product_name: line.product_name || '-',
                color_name: line.color_name,
                quantity: line.shipped_quantity,
                buying_unit_price: line.buying_unit_price || 0,
                selling_unit_price: line.selling_unit_price || 0,
                buying_amount: line.buying_amount || 0,
                selling_amount: line.selling_amount || 0,
            });
            existing.total_buying += line.buying_amount || 0;
            existing.total_selling += line.selling_amount || 0;
        }
        existing.total_margin = existing.total_selling - existing.total_buying;
        grouped.set(spName, existing);
    }

    return { success: true, data: [...grouped.values()] };
}

export async function confirmVNBS(
    previewData: VNBSConfirmInput[],
): Promise<ActionResult<{ created: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let created = 0;
    for (const preview of previewData) {
        const totalBuying = preview.lines.reduce((s, l) => s + l.buying_unit_price * l.quantity, 0);
        const totalSelling = preview.lines.reduce(
            (s, l) => s + l.selling_unit_price * l.quantity,
            0,
        );

        const { data: bs, error } = await supabase
            .from('buying_selling')
            .insert({
                record_type: 'OFFICIAL',
                region: 'VIETNAM',
                category: 'BULK',
                brand: 'MK',
                supplier_name: preview.supplier_name,
                total_lines: preview.lines.length,
                buying_amount: totalBuying,
                selling_amount: totalSelling,
                margin: totalSelling - totalBuying,
                currency: 'USD',
                approval_status: 'DRAFT',
                processed_date: new Date().toISOString().split('T')[0],
                created_by: user.id,
            })
            .select('id')
            .single();

        if (error || !bs) continue;

        const bsLines = preview.lines.map((l, i) => ({
            bs_id: bs.id,
            line_number: i + 1,
            product_name: l.product_name,
            color_name: l.color_name,
            quantity: l.quantity,
            unit: 'M',
            buying_unit_price: l.buying_unit_price,
            selling_unit_price: l.selling_unit_price,
            buying_amount: l.buying_unit_price * l.quantity,
            selling_amount: l.selling_unit_price * l.quantity,
            margin: (l.selling_unit_price - l.buying_unit_price) * l.quantity,
        }));

        await supabase.from('buying_selling_lines').insert(bsLines);
        created++;
    }

    revalidatePath('/bs');
    return { success: true, data: { created } };
}

// --- B&S 자동 입력 (요구사항 34) ---

export async function generateBSFromInvoiceSorting(
    sortBy: 'DATE' | 'SUPPLIER' | 'INVOICE',
    filters?: { date_from?: string; date_to?: string },
): Promise<ActionResult<BSSortingPreview[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('shipments')
        .select('id, invoice_number, supplier_id, shipment_date')
        .eq('status', 'CONFIRMED');

    if (filters?.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters?.date_to) query = query.lte('shipment_date', filters.date_to);

    if (sortBy === 'DATE') query = query.order('shipment_date');
    else if (sortBy === 'INVOICE') query = query.order('invoice_number');

    const { data: shipments, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!shipments || shipments.length === 0) return { success: true, data: [] };

    const shipmentIds = shipments.map((s) => s.id);
    const { data: lines } = await supabase
        .from('shipment_lines')
        .select(
            'shipment_id, id, product_name, color_name, shipped_quantity, buying_amount, selling_amount',
        )
        .in('shipment_id', shipmentIds);

    const supplierIds = [
        ...new Set(shipments.map((s) => s.supplier_id).filter((x): x is string => Boolean(x))),
    ];
    const { data: suppliers } = await supabase
        .from('suppliers')
        .select('id, name')
        .in('id', supplierIds.length > 0 ? supplierIds : ['__none__']);
    const supplierMap = new Map((suppliers || []).map((s) => [s.id, s.name]));

    const result: BSSortingPreview[] = shipments.map((shipment) => {
        const shipLines = (lines || []).filter((l) => l.shipment_id === shipment.id);
        return {
            invoice_number: shipment.invoice_number,
            supplier_name: supplierMap.get(shipment.supplier_id || '') || null,
            shipment_date: shipment.shipment_date,
            lines: shipLines.map((l) => ({
                shipment_line_id: l.id,
                product_name: l.product_name || '-',
                color_name: l.color_name,
                quantity: l.shipped_quantity,
                buying_amount: l.buying_amount || 0,
                selling_amount: l.selling_amount || 0,
            })),
            total_buying: shipLines.reduce((s, l) => s + (l.buying_amount || 0), 0),
            total_selling: shipLines.reduce((s, l) => s + (l.selling_amount || 0), 0),
        };
    });

    return { success: true, data: result };
}

export async function confirmBSSorting(
    previewData: BSSortingConfirm[],
): Promise<ActionResult<{ created: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let created = 0;
    for (const preview of previewData) {
        const totalBuying = preview.lines.reduce((s, l) => s + l.buying_unit_price * l.quantity, 0);
        const totalSelling = preview.lines.reduce(
            (s, l) => s + l.selling_unit_price * l.quantity,
            0,
        );

        const { data: bs, error } = await supabase
            .from('buying_selling')
            .insert({
                record_type: 'OFFICIAL',
                region: 'KOREA',
                category: 'BULK',
                brand: 'MK',
                supplier_name: preview.supplier_name,
                total_lines: preview.lines.length,
                buying_amount: totalBuying,
                selling_amount: totalSelling,
                margin: totalSelling - totalBuying,
                currency: 'USD',
                approval_status: 'DRAFT',
                processed_date: new Date().toISOString().split('T')[0],
                created_by: user.id,
            })
            .select('id')
            .single();

        if (error || !bs) continue;

        const bsLines = preview.lines.map((l, i) => ({
            bs_id: bs.id,
            line_number: i + 1,
            product_name: l.product_name,
            color_name: l.color_name,
            quantity: l.quantity,
            unit: 'M',
            buying_unit_price: l.buying_unit_price,
            selling_unit_price: l.selling_unit_price,
            buying_amount: l.buying_unit_price * l.quantity,
            selling_amount: l.selling_unit_price * l.quantity,
            margin: (l.selling_unit_price - l.buying_unit_price) * l.quantity,
        }));

        await supabase.from('buying_selling_lines').insert(bsLines);
        created++;
    }

    revalidatePath('/bs');
    return { success: true, data: { created } };
}

// --- B&S 업체별 상세 + 내보내기 (요구사항 14) ---

export async function getBSDetailBySupplier(
    supplierName: string,
    filters?: { date_from?: string; date_to?: string },
): Promise<ActionResult<Array<Record<string, unknown>>>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('buying_selling')
        .select('*, buying_selling_lines(*)')
        .eq('supplier_name', supplierName)
        .order('processed_date', { ascending: false });

    if (filters?.date_from) query = query.gte('processed_date', filters.date_from);
    if (filters?.date_to) query = query.lte('processed_date', filters.date_to);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: (data || []) as Array<Record<string, unknown>> };
}

export async function exportBSBySupplier(
    supplierName: string,
    period: { from: string; to: string },
): Promise<ActionResult<Array<Record<string, unknown>>>> {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
        .from('buying_selling')
        .select('*, buying_selling_lines(*)')
        .eq('supplier_name', supplierName)
        .gte('processed_date', period.from)
        .lte('processed_date', period.to)
        .order('processed_date', { ascending: true });

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: (data || []) as Array<Record<string, unknown>> };
}
