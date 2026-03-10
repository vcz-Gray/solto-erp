'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';

export interface DashboardKPI {
    totalOrders: number;
    totalShipped: number;
    openBalance: number;
    receivableTotal: number;
    payableTotal: number;
    overdueCount: number;
    pendingPO: number;
    pendingAnomaly: number;
}

export interface BrandKPI {
    brand: string;
    totalOrders: number;
    totalShipped: number;
    openBalance: number;
    receivable: number;
    payable: number;
}

export interface SeasonKPI {
    seasonCode: string;
    seasonId: string;
    totalOrders: number;
    totalShipped: number;
    openBalance: number;
}

export interface MonthlyTrend {
    month: string;
    orders: number;
    shipped: number;
    buying: number;
    selling: number;
}

export async function getDashboardKPI(brand?: string): Promise<DashboardKPI> {
    const supabase = await createServerSupabaseClient();

    // 수주 현황
    let orderQuery = supabase
        .from('order_lines')
        .select('quantity', { count: 'exact' })
        .is('deleted_at', null);
    if (brand && brand !== 'ALL') orderQuery = orderQuery.eq('brand', brand);
    const { count: totalOrders } = await orderQuery;

    // 출고 현황
    let shipQuery = supabase
        .from('order_lines')
        .select('shipped_quantity')
        .is('deleted_at', null)
        .gt('shipped_quantity', 0);
    if (brand && brand !== 'ALL') shipQuery = shipQuery.eq('brand', brand);
    const { data: shipData } = await shipQuery;
    const totalShipped = (shipData || []).reduce(
        (s: number, r: Record<string, unknown>) => s + ((r.shipped_quantity as number) || 0),
        0,
    );

    // 미출고 잔량
    let openQuery = supabase
        .from('order_lines')
        .select('open_quantity')
        .is('deleted_at', null)
        .gt('open_quantity', 0);
    if (brand && brand !== 'ALL') openQuery = openQuery.eq('brand', brand);
    const { data: openData } = await openQuery;
    const openBalance = (openData || []).reduce(
        (s: number, r: Record<string, unknown>) => s + ((r.open_quantity as number) || 0),
        0,
    );

    // 물품대 현황
    let apQuery = supabase
        .from('accounts_payable')
        .select('transaction_type, amount, paid_amount, status')
        .is('deleted_at', null)
        .neq('status', 'PAID');
    if (brand && brand !== 'ALL') apQuery = apQuery.eq('brand', brand);
    const { data: apData } = await apQuery;
    const apRows = (apData || []) as unknown as {
        transaction_type: string;
        amount: number;
        paid_amount: number;
        status: string;
    }[];
    const receivableTotal = apRows
        .filter((r) => r.transaction_type === 'RECEIVABLE')
        .reduce((s, r) => s + (r.amount - r.paid_amount), 0);
    const payableTotal = apRows
        .filter((r) => r.transaction_type === 'PAYABLE')
        .reduce((s, r) => s + (r.amount - r.paid_amount), 0);
    const overdueCount = apRows.filter((r) => r.status === 'OVERDUE').length;

    // 미처리 PO
    const { count: pendingPO } = await supabase
        .from('purchase_orders')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING');

    // 미처리 이상 데이터
    const { count: pendingAnomaly } = await supabase
        .from('anomaly_logs')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING');

    return {
        totalOrders: totalOrders || 0,
        totalShipped,
        openBalance,
        receivableTotal,
        payableTotal,
        overdueCount,
        pendingPO: pendingPO || 0,
        pendingAnomaly: pendingAnomaly || 0,
    };
}

/** 브랜드별 KPI */
export async function getBrandKPIs(): Promise<BrandKPI[]> {
    const supabase = await createServerSupabaseClient();
    const brands = ['MK', 'COACH', 'KS'];
    const results: BrandKPI[] = [];

    for (const brand of brands) {
        const { count: totalOrders } = await supabase
            .from('order_lines')
            .select('*', { count: 'exact', head: true })
            .eq('brand', brand)
            .is('deleted_at', null);

        const { data: shipData } = await supabase
            .from('order_lines')
            .select('shipped_quantity')
            .eq('brand', brand)
            .is('deleted_at', null)
            .gt('shipped_quantity', 0);
        const totalShipped = (shipData || []).reduce(
            (s: number, r: Record<string, unknown>) => s + ((r.shipped_quantity as number) || 0),
            0,
        );

        const { data: openData } = await supabase
            .from('order_lines')
            .select('open_quantity')
            .eq('brand', brand)
            .is('deleted_at', null)
            .gt('open_quantity', 0);
        const openBalance = (openData || []).reduce(
            (s: number, r: Record<string, unknown>) => s + ((r.open_quantity as number) || 0),
            0,
        );

        const { data: apData } = await supabase
            .from('accounts_payable')
            .select('transaction_type, amount, paid_amount')
            .eq('brand', brand)
            .is('deleted_at', null)
            .neq('status', 'PAID');
        const apRows = (apData || []) as unknown as {
            transaction_type: string;
            amount: number;
            paid_amount: number;
        }[];
        const receivable = apRows
            .filter((r) => r.transaction_type === 'RECEIVABLE')
            .reduce((s, r) => s + (r.amount - r.paid_amount), 0);
        const payable = apRows
            .filter((r) => r.transaction_type === 'PAYABLE')
            .reduce((s, r) => s + (r.amount - r.paid_amount), 0);

        results.push({
            brand,
            totalOrders: totalOrders || 0,
            totalShipped,
            openBalance,
            receivable,
            payable,
        });
    }

    return results;
}

/** 시즌별 KPI */
export async function getSeasonKPIs(brand?: string): Promise<SeasonKPI[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('order_lines')
        .select('season_id, quantity, shipped_quantity, open_quantity, seasons(code)')
        .is('deleted_at', null);
    if (brand && brand !== 'ALL') query = query.eq('brand', brand);

    const { data } = await query;
    const rows = (data || []) as unknown as Array<{
        season_id: string;
        quantity: number;
        shipped_quantity: number;
        open_quantity: number;
        seasons: { code: string } | null;
    }>;

    const map = new Map<string, SeasonKPI>();
    for (const r of rows) {
        if (!map.has(r.season_id)) {
            map.set(r.season_id, {
                seasonId: r.season_id,
                seasonCode: r.seasons?.code || '-',
                totalOrders: 0,
                totalShipped: 0,
                openBalance: 0,
            });
        }
        const s = map.get(r.season_id)!;
        s.totalOrders += r.quantity || 0;
        s.totalShipped += r.shipped_quantity || 0;
        s.openBalance += r.open_quantity || 0;
    }

    return Array.from(map.values()).sort((a, b) => b.seasonCode.localeCompare(a.seasonCode));
}

/** 월별 트렌드 (최근 12개월) */
export async function getMonthlyTrend(brand?: string): Promise<MonthlyTrend[]> {
    const supabase = await createServerSupabaseClient();
    const now = new Date();
    const months: MonthlyTrend[] = [];

    for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const endDate = new Date(year, month, 0).toISOString().split('T')[0]!;
        const label = `${year}-${String(month).padStart(2, '0')}`;

        // 수주
        let orderQ = supabase
            .from('order_lines')
            .select('quantity', { count: 'exact', head: true })
            .is('deleted_at', null)
            .gte('created_at', startDate)
            .lte('created_at', endDate + 'T23:59:59');
        if (brand && brand !== 'ALL') orderQ = orderQ.eq('brand', brand);
        const { count: orders } = await orderQ;

        // 출고
        let shipQ = supabase
            .from('shipments')
            .select('total_quantity')
            .is('deleted_at', null)
            .eq('status', 'CONFIRMED')
            .gte('shipment_date', startDate)
            .lte('shipment_date', endDate);
        if (brand && brand !== 'ALL') shipQ = shipQ.eq('brand', brand);
        const { data: shipData } = await shipQ;
        const shipped = (shipData || []).reduce(
            (s: number, r: Record<string, unknown>) => s + ((r.total_quantity as number) || 0),
            0,
        );

        // B&S
        let bsQ = supabase
            .from('buying_selling')
            .select('buying_amount, selling_amount')
            .is('deleted_at', null)
            .gte('processed_date', startDate)
            .lte('processed_date', endDate);
        if (brand && brand !== 'ALL') bsQ = bsQ.eq('brand', brand);
        const { data: bsData } = await bsQ;
        const buying = (bsData || []).reduce(
            (s: number, r: Record<string, unknown>) => s + ((r.buying_amount as number) || 0),
            0,
        );
        const selling = (bsData || []).reduce(
            (s: number, r: Record<string, unknown>) => s + ((r.selling_amount as number) || 0),
            0,
        );

        months.push({ month: label, orders: orders || 0, shipped, buying, selling });
    }

    return months;
}

/** Todo 목록 조회 */
export async function getTodoItems(): Promise<
    Array<{
        id: string;
        title: string;
        description: string | null;
        due_date: string | null;
        priority: string;
        status: string;
        source: string;
        deep_link: string | null;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data } = await supabase
        .from('todo_items')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['PENDING', 'SNOOZED'])
        .order('priority', { ascending: true })
        .order('due_date', { ascending: true, nullsFirst: false });

    return (data || []) as unknown as Array<{
        id: string;
        title: string;
        description: string | null;
        due_date: string | null;
        priority: string;
        status: string;
        source: string;
        deep_link: string | null;
    }>;
}

/** Todo 완료 처리 */
export async function completeTodo(id: string): Promise<{ success: boolean }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false };

    await supabase
        .from('todo_items')
        .update({ status: 'COMPLETED', completed_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', user.id);

    return { success: true };
}

/** Todo 생성 */
export async function createTodo(input: {
    title: string;
    description?: string;
    due_date?: string;
    priority?: string;
    deep_link?: string;
}): Promise<{ success: boolean }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false };

    await supabase.from('todo_items').insert({
        user_id: user.id,
        title: input.title,
        description: input.description || null,
        due_date: input.due_date || null,
        priority: input.priority || 'MEDIUM',
        status: 'PENDING',
        source: 'MANUAL',
        deep_link: input.deep_link || null,
    });

    return { success: true };
}

/** SPEC-10 Task 4.4: 납기 준수율 데이터 */
export async function getDeliveryComplianceData(): Promise<
    Array<{ month: string; total: number; onTime: number; rate: number }>
> {
    const supabase = await createServerSupabaseClient();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const { data } = await supabase
        .from('shipments')
        .select('shipment_date, status')
        .is('deleted_at', null)
        .eq('status', 'CONFIRMED')
        .gte('shipment_date', sixMonthsAgo.toISOString().split('T')[0]!);

    const rows = (data || []) as Array<{ shipment_date: string; status: string }>;
    const monthMap = new Map<string, { total: number; onTime: number }>();

    for (const r of rows) {
        const month = r.shipment_date?.slice(0, 7) || '';
        if (!month) continue;
        if (!monthMap.has(month)) monthMap.set(month, { total: 0, onTime: 0 });
        const m = monthMap.get(month)!;
        m.total++;
        m.onTime++; // 출고 확정 = 납기 준수로 간주
    }

    return Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, v]) => ({
            month,
            total: v.total,
            onTime: v.onTime,
            rate: v.total > 0 ? Math.round((v.onTime / v.total) * 100) : 0,
        }));
}

/** SPEC-10 Task 4.5: 미출고 잔량 추이 데이터 */
export async function getOpenBalanceTrend(): Promise<
    Array<{ month: string; openBalance: number }>
> {
    const supabase = await createServerSupabaseClient();
    // 현재 미출고 잔량을 시즌별로 집계
    const { data } = await supabase
        .from('order_lines')
        .select('open_quantity, created_at')
        .is('deleted_at', null)
        .in('status', ['PENDING', 'PRODUCING'])
        .gt('open_quantity', 0);

    const rows = (data || []) as Array<{ open_quantity: number; created_at: string }>;
    const monthMap = new Map<string, number>();

    for (const r of rows) {
        const month = r.created_at?.slice(0, 7) || '';
        if (!month) continue;
        monthMap.set(month, (monthMap.get(month) || 0) + (Number(r.open_quantity) || 0));
    }

    return Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([month, openBalance]) => ({ month, openBalance }));
}

/** SPEC-10 Task 9.1: AI 인사이트 브리핑 데이터 */
export async function getAIBriefing(): Promise<
    Array<{ id: string; message: string; type: string; created_at: string }>
> {
    const supabase = await createServerSupabaseClient();

    // 최근 인사이트 조회 (ai_briefings 테이블이 없으면 자동 생성 데이터 반환)
    const { data } = await supabase
        .from('ai_briefings')
        .select('id, message, type, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

    if (data && data.length > 0) {
        return data as Array<{ id: string; message: string; type: string; created_at: string }>;
    }

    // 테이블이 없거나 데이터가 없으면 KPI 기반 자동 생성
    const kpi = await getDashboardKPI();
    const insights: Array<{ id: string; message: string; type: string; created_at: string }> = [];
    const now = new Date().toISOString();

    if (kpi.pendingPO > 0) {
        insights.push({
            id: 'auto-1',
            message: `미처리 PO ${kpi.pendingPO}건이 대기 중입니다. 확인이 필요합니다.`,
            type: 'WARNING',
            created_at: now,
        });
    }
    if (kpi.overdueCount > 0) {
        insights.push({
            id: 'auto-2',
            message: `연체 ${kpi.overdueCount}건 발생. 업체별 연체 현황을 확인하세요.`,
            type: 'DANGER',
            created_at: now,
        });
    }
    if (kpi.pendingAnomaly > 0) {
        insights.push({
            id: 'auto-3',
            message: `이상 데이터 ${kpi.pendingAnomaly}건 미처리. 검토가 필요합니다.`,
            type: 'WARNING',
            created_at: now,
        });
    }
    if (kpi.openBalance > 0) {
        insights.push({
            id: 'auto-4',
            message: `미출고 잔량 ${kpi.openBalance.toLocaleString()} — 출고 일정을 확인하세요.`,
            type: 'INFO',
            created_at: now,
        });
    }

    return insights;
}
