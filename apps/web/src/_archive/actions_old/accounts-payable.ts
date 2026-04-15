'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Tables } from '@solto/supabase';
import type { ActionResult } from '@solto/shared';

/** SPEC-09 Task 5.1-5.3: 입금/출금 처리 + 부분 결제 */
export async function processPayment(input: {
    ap_id: string;
    amount: number;
    payment_date: string;
    payment_method?: string;
    exchange_rate?: number;
    notes?: string;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: ap } = await supabase
        .from('accounts_payable')
        .select('amount, paid_amount, currency, transaction_type, status')
        .eq('id', input.ap_id)
        .single();

    if (!ap) return { success: false, error: 'NOT_FOUND', message: '물품대 레코드 없음' };

    const totalAmount = Number(ap.amount) || 0;
    const paidAmount = Number(ap.paid_amount) || 0;
    const newPaid = paidAmount + input.amount;
    const remaining = totalAmount - newPaid;

    // 결제 기록 생성
    await supabase.from('payment_records').insert({
        ap_id: input.ap_id,
        payment_type: 'WITHDRAWAL' as const,
        amount: input.amount,
        payment_date: input.payment_date,
        payment_method: input.payment_method || 'BANK_TRANSFER',
        exchange_rate: input.exchange_rate || null,
        notes: input.notes || null,
        created_by: user.id,
    });

    // 물품대 업데이트
    const newStatus = remaining <= 0 ? 'PAID' : 'PARTIAL';
    await supabase
        .from('accounts_payable')
        .update({
            paid_amount: newPaid,
            status: newStatus,
            updated_by: user.id,
        })
        .eq('id', input.ap_id);

    revalidatePath('/ap');
    revalidatePath('/ap/transactions');
    return { success: true, data: undefined };
}

/** SPEC-09 Task 5.4: 환율 차이 자동 계산 */
export async function calculateExchangeDifference(
    apId: string,
    paymentRate: number,
): Promise<
    ActionResult<{
        originalRate: number;
        paymentRate: number;
        difference: number;
        differenceKRW: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const { data: ap } = await supabase
        .from('accounts_payable')
        .select('amount, exchange_rate, currency')
        .eq('id', apId)
        .single();

    if (!ap) return { success: false, error: 'NOT_FOUND', message: '레코드 없음' };

    const originalRate = Number(ap.exchange_rate) || 0;
    const amount = Number(ap.amount) || 0;
    const difference = paymentRate - originalRate;
    const differenceKRW = Math.round(amount * difference);

    return {
        success: true,
        data: { originalRate, paymentRate, difference, differenceKRW },
    };
}

/** SPEC-09 Task 6.1: 연체 자동 감지 */
export async function detectOverduePayments(): Promise<ActionResult<{ detected: number }>> {
    const supabase = await createServerSupabaseClient();
    const today = new Date().toISOString().split('T')[0];

    const { data: overdue } = await supabase
        .from('accounts_payable')
        .select('id, supplier_id, amount, due_date')
        .in('status', ['OPEN', 'PARTIAL'])
        .lt('due_date', today);

    if (!overdue || overdue.length === 0) {
        return { success: true, data: { detected: 0 } };
    }

    let detected = 0;
    for (const item of overdue) {
        await supabase.from('accounts_payable').update({ status: 'OVERDUE' }).eq('id', item.id);

        // 알림 생성 (skip if no user context for user_id)
        detected++;
    }

    return { success: true, data: { detected } };
}

/** SPEC-09 Task 7.1: 월간 물품대 요약 리포트 */
export async function getAPMonthlySummary(filters?: { month?: string }): Promise<{
    bySupplier: Array<{
        supplier_id: string;
        supplier_name: string;
        receivable: number;
        payable: number;
        receivableBalance: number;
        payableBalance: number;
    }>;
    totalReceivable: number;
    totalPayable: number;
    totalReceivableBalance: number;
    totalPayableBalance: number;
}> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('accounts_payable')
        .select('supplier_id, transaction_type, amount, paid_amount, suppliers(name)')
        .is('deleted_at', null);

    if (filters?.month) {
        query = query
            .gte('created_at', `${filters.month}-01`)
            .lt('created_at', `${filters.month}-32`);
    }

    const { data } = await query;
    const rows = data || [];

    const supplierMap = new Map<
        string,
        {
            supplier_id: string;
            supplier_name: string;
            receivable: number;
            payable: number;
            receivableBalance: number;
            payableBalance: number;
        }
    >();

    for (const r of rows) {
        const supplierId = (r.supplier_id as string) || 'unknown';
        const supplierName = (r.suppliers as { name: string } | null)?.name || '-';
        if (!supplierMap.has(supplierId)) {
            supplierMap.set(supplierId, {
                supplier_id: supplierId,
                supplier_name: supplierName,
                receivable: 0,
                payable: 0,
                receivableBalance: 0,
                payableBalance: 0,
            });
        }
        const entry = supplierMap.get(supplierId)!;
        const amount = Number(r.amount) || 0;
        const remaining = amount - (Number(r.paid_amount) || 0);

        if (r.transaction_type === 'RECEIVABLE') {
            entry.receivable += amount;
            entry.receivableBalance += remaining;
        } else {
            entry.payable += amount;
            entry.payableBalance += remaining;
        }
    }

    const bySupplier = Array.from(supplierMap.values());
    return {
        bySupplier,
        totalReceivable: bySupplier.reduce((s, e) => s + e.receivable, 0),
        totalPayable: bySupplier.reduce((s, e) => s + e.payable, 0),
        totalReceivableBalance: bySupplier.reduce((s, e) => s + e.receivableBalance, 0),
        totalPayableBalance: bySupplier.reduce((s, e) => s + e.payableBalance, 0),
    };
}

/** SPEC-09 Task 7.2: 물품대 리포트 Excel 내보내기 데이터 */
export async function getAPExportData(): Promise<Tables<'accounts_payable'>[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('accounts_payable')
        .select('*, suppliers(name, short_name)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
    return data || [];
}

/** 업체별 잔액 현황 타입 */
export interface SupplierBalance {
    supplier_id: string;
    supplier_name: string;
    brand: string;
    entity_type: string;
    receivable_total: number;
    receivable_krw: number;
    payable_total: number;
    payable_krw: number;
    net_balance_krw: number;
    overdue_count: number;
}

/** SPEC-09: 업체별 미수금/미지급금 잔액 현황 */
export async function getSupplierBalances(filters?: {
    brand?: string;
    entity_type?: string;
    search?: string;
}): Promise<SupplierBalance[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('accounts_payable')
        .select(
            'supplier_id, transaction_type, amount, currency, exchange_rate, amount_krw, paid_amount, status, due_date, entity_type, brand, suppliers(name)',
        )
        .is('deleted_at', null);

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.entity_type) query = query.eq('entity_type', filters.entity_type);

    const { data } = await query;
    const rows = data || [];

    const today = new Date().toISOString().split('T')[0]!;
    const map = new Map<string, SupplierBalance>();

    for (const r of rows) {
        const sid = r.supplier_id || 'unknown';
        const sname = (r.suppliers as { name: string } | null)?.name || '-';
        if (!map.has(sid)) {
            map.set(sid, {
                supplier_id: sid,
                supplier_name: sname,
                brand: r.brand || '-',
                entity_type: r.entity_type || '-',
                receivable_total: 0,
                receivable_krw: 0,
                payable_total: 0,
                payable_krw: 0,
                net_balance_krw: 0,
                overdue_count: 0,
            });
        }
        const entry = map.get(sid)!;
        const amount = Number(r.amount) || 0;
        const paid = Number(r.paid_amount) || 0;
        const remaining = amount - paid;
        const rate = Number(r.exchange_rate) || 1;
        const krw = Number(r.amount_krw) || remaining * rate;

        if (r.transaction_type === 'RECEIVABLE') {
            entry.receivable_total += remaining;
            entry.receivable_krw += krw;
        } else {
            entry.payable_total += remaining;
            entry.payable_krw += krw;
        }

        if ((r.status === 'OPEN' || r.status === 'PARTIAL') && r.due_date && r.due_date < today) {
            entry.overdue_count++;
        }
    }

    // Calculate net balance
    for (const entry of map.values()) {
        entry.net_balance_krw = entry.receivable_krw - entry.payable_krw;
    }

    let results = Array.from(map.values());

    // Apply search filter
    if (filters?.search) {
        const s = filters.search.toLowerCase();
        results = results.filter((r) => r.supplier_name.toLowerCase().includes(s));
    }

    return results;
}

/** Stub: getMonthlyClosings */
export async function getMonthlyClosings(_filters?: {
    year?: number;
    month?: number;
}): Promise<Tables<'monthly_closings'>[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('monthly_closings')
        .select('*')
        .order('created_at', { ascending: false });
    return data || [];
}

/** Stub: createMonthlyClosing */
export async function createMonthlyClosing(input: {
    closing_month: string;
    supplier_id?: string;
    notes?: string;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // closing_month is "YYYY-MM" format, parse into year and month numbers
    const [yearStr, monthStr] = input.closing_month.split('-');
    const closingYear = Number(yearStr);
    const closingMonth = Number(monthStr);

    if (input.supplier_id) {
        const { error } = await supabase.from('monthly_closings').insert({
            closing_year: closingYear,
            closing_month: closingMonth,
            supplier_id: input.supplier_id,
            notes: input.notes || null,
            created_by: user.id,
        });
        if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    } else {
        // 전체 업체 마감 생성
        const { data: suppliers } = await supabase
            .from('suppliers')
            .select('id')
            .is('deleted_at', null);
        for (const s of suppliers || []) {
            await supabase.from('monthly_closings').insert({
                closing_year: closingYear,
                closing_month: closingMonth,
                supplier_id: s.id,
                notes: input.notes || null,
                created_by: user.id,
            });
        }
    }
    revalidatePath('/ap/closing');
    return { success: true, data: undefined };
}

/** Stub: confirmMonthlyClosing */
export async function confirmMonthlyClosing(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('monthly_closings')
        .update({ is_confirmed: true, confirmed_at: new Date().toISOString() })
        .eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/ap/closing');
    return { success: true, data: undefined };
}

/** Stub: getOverdueRecords */
export async function getOverdueRecords(): Promise<Tables<'accounts_payable'>[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('accounts_payable')
        .select('*, suppliers(name)')
        .in('status', ['OVERDUE'])
        .is('deleted_at', null)
        .order('due_date', { ascending: true });
    return data || [];
}

/** Stub: getAPRecords */
export async function getAPRecords(filters?: {
    status?: string;
    supplier_id?: string;
    brand?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    pageSize?: number;
}): Promise<{ data: Tables<'accounts_payable'>[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    let query = supabase
        .from('accounts_payable')
        .select('*, suppliers(name)', { count: 'exact' })
        .is('deleted_at', null);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.supplier_id) query = query.eq('supplier_id', filters.supplier_id);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.date_from) query = query.gte('created_at', filters.date_from);
    if (filters?.date_to) query = query.lte('created_at', filters.date_to);
    query = query.order('created_at', { ascending: false }).range(from, to);
    const { data, count } = await query;
    return { data: data || [], total: count || 0 };
}

/** Stub: getAPMonthlyReport */
export async function getAPMonthlyReport(_filters?: { month?: string }): Promise<{
    bySupplier: Array<{ supplier_name: string; total: number; paid: number; remaining: number }>;
    totalAmount: number;
    totalPaid: number;
    totalRemaining: number;
}> {
    const summary = await getAPMonthlySummary(_filters);
    return {
        bySupplier: summary.bySupplier.map((s) => ({
            supplier_name: s.supplier_name,
            total: s.receivable + s.payable,
            paid: 0,
            remaining: s.receivableBalance + s.payableBalance,
        })),
        totalAmount: summary.totalReceivable + summary.totalPayable,
        totalPaid: 0,
        totalRemaining: summary.totalReceivableBalance + summary.totalPayableBalance,
    };
}

/** Stub: getOverdueAlerts */
export async function getOverdueAlerts(): Promise<
    Array<{ supplier_name: string; amount: number; due_date: string; days_overdue: number }>
> {
    const supabase = await createServerSupabaseClient();
    const today = new Date().toISOString().split('T')[0]!;
    const { data } = await supabase
        .from('accounts_payable')
        .select('amount, due_date, suppliers(name)')
        .in('status', ['OPEN', 'PARTIAL', 'OVERDUE'])
        .lt('due_date', today)
        .is('deleted_at', null);
    return (data || []).map((r) => {
        const dueDate = r.due_date || today;
        const daysOverdue = Math.floor((Date.now() - new Date(dueDate).getTime()) / 86400000);
        return {
            supplier_name: (r.suppliers as { name: string } | null)?.name || '-',
            amount: Number(r.amount) || 0,
            due_date: dueDate,
            days_overdue: daysOverdue,
        };
    });
}
