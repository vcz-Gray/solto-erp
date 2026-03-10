'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Notification } from '@solto/shared';

export async function getNotifications(unreadOnly = false): Promise<Notification[]> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    let query = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

    if (unreadOnly) query = query.eq('is_read', false);

    const { data } = await query;
    return (data || []) as unknown as Notification[];
}

export async function markAsRead(id: string): Promise<void> {
    const supabase = await createServerSupabaseClient();
    await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', id);
    revalidatePath('/notifications');
}

export async function markAllAsRead(): Promise<void> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('is_read', false);
    revalidatePath('/notifications');
}

export async function getUnreadCount(): Promise<number> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return 0;

    const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
    return count || 0;
}

/** 알림 생성 (시스템 내부용) */
export async function createNotification(input: {
    user_id: string;
    title: string;
    message: string;
    type?: string;
    link?: string;
    priority?: string;
}): Promise<{ success: boolean }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('notifications').insert({
        user_id: input.user_id,
        title: input.title,
        message: input.message,
        type: input.type || 'INFO',
        link: input.link || null,
        priority: input.priority || 'NORMAL',
        is_read: false,
    });
    return { success: !error };
}

/** 연체/만기 알림 자동 생성 */
export async function generateOverdueNotifications(): Promise<{ created: number }> {
    const supabase = await createServerSupabaseClient();
    const today = new Date().toISOString().split('T')[0]!;
    const weekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;

    // 연체 건
    const { data: overdue } = await supabase
        .from('accounts_payable')
        .select('id, supplier_id, amount, currency, due_date, transaction_type, suppliers(name)')
        .is('deleted_at', null)
        .neq('status', 'PAID')
        .lt('due_date', today);

    // 만기 임박 건
    const { data: dueSoon } = await supabase
        .from('accounts_payable')
        .select('id, supplier_id, amount, currency, due_date, transaction_type, suppliers(name)')
        .is('deleted_at', null)
        .neq('status', 'PAID')
        .gte('due_date', today)
        .lte('due_date', weekLater);

    // 관리자 목록 조회
    const { data: admins } = await supabase
        .from('user_profiles')
        .select('id')
        .in('role', ['admin', 'manager']);

    const adminIds = (admins || []).map((a) => a.id);
    let created = 0;

    for (const ap of (overdue || []) as unknown as Array<{
        id: string;
        amount: number;
        currency: string;
        due_date: string;
        transaction_type: string;
        suppliers: { name: string } | null;
    }>) {
        const type = ap.transaction_type === 'RECEIVABLE' ? '미수금' : '미지급금';
        for (const adminId of adminIds) {
            // 중복 알림 방지
            const { data: existing } = await supabase
                .from('notifications')
                .select('id')
                .eq('user_id', adminId)
                .eq('type', 'OVERDUE')
                .ilike('message', `%${ap.id}%`)
                .eq('is_read', false)
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('notifications').insert({
                    user_id: adminId,
                    title: `연체 알림: ${ap.suppliers?.name || '-'}`,
                    message: `${type} ${ap.amount} ${ap.currency} (만기: ${ap.due_date}) [${ap.id}]`,
                    type: 'OVERDUE',
                    link: '/ap/overdue',
                    priority: 'HIGH',
                    is_read: false,
                });
                created++;
            }
        }
    }

    for (const ap of (dueSoon || []) as unknown as Array<{
        id: string;
        amount: number;
        currency: string;
        due_date: string;
        transaction_type: string;
        suppliers: { name: string } | null;
    }>) {
        const type = ap.transaction_type === 'RECEIVABLE' ? '미수금' : '미지급금';
        for (const adminId of adminIds) {
            const { data: existing } = await supabase
                .from('notifications')
                .select('id')
                .eq('user_id', adminId)
                .eq('type', 'DUE_SOON')
                .ilike('message', `%${ap.id}%`)
                .eq('is_read', false)
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('notifications').insert({
                    user_id: adminId,
                    title: `만기 임박: ${ap.suppliers?.name || '-'}`,
                    message: `${type} ${ap.amount} ${ap.currency} (만기: ${ap.due_date}) [${ap.id}]`,
                    type: 'DUE_SOON',
                    link: '/ap/overdue',
                    priority: 'MEDIUM',
                    is_read: false,
                });
                created++;
            }
        }
    }

    return { created };
}

/** 납기 임박 알림 자동 생성 */
export async function generateDeliveryAlerts(): Promise<{ created: number }> {
    const supabase = await createServerSupabaseClient();
    const today = new Date().toISOString().split('T')[0]!;
    const weekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;

    const { data: urgentLines } = await supabase
        .from('order_lines')
        .select('id, po_number, supplier_name, supplier_requested_etd, open_quantity, brand')
        .is('deleted_at', null)
        .gt('open_quantity', 0)
        .gte('supplier_requested_etd', today)
        .lte('supplier_requested_etd', weekLater);

    const { data: admins } = await supabase
        .from('user_profiles')
        .select('id')
        .in('role', ['admin', 'manager']);

    const adminIds = (admins || []).map((a) => a.id);
    let created = 0;

    for (const line of (urgentLines || []) as unknown as Array<{
        id: string;
        po_number: string | null;
        supplier_name: string | null;
        supplier_requested_etd: string;
        open_quantity: number;
        brand: string;
    }>) {
        for (const adminId of adminIds) {
            const { data: existing } = await supabase
                .from('notifications')
                .select('id')
                .eq('user_id', adminId)
                .eq('type', 'DELIVERY_ALERT')
                .ilike('message', `%${line.id}%`)
                .eq('is_read', false)
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('notifications').insert({
                    user_id: adminId,
                    title: `납기 임박: ${line.po_number || 'N/A'}`,
                    message: `${line.supplier_name || '-'} / 미출고 ${line.open_quantity} / ETD: ${line.supplier_requested_etd} [${line.id}]`,
                    type: 'DELIVERY_ALERT',
                    link: '/shipment',
                    priority: 'HIGH',
                    is_read: false,
                });
                created++;
            }
        }
    }

    return { created };
}
