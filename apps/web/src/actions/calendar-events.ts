'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { CalendarEvent } from '@solto/shared';

export async function getCalendarEvents(filters?: {
    start_date?: string;
    end_date?: string;
    event_type?: string;
    brand?: string;
}): Promise<CalendarEvent[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('calendar_events')
        .select('*')
        .order('start_date', { ascending: true });

    if (filters?.start_date) query = query.gte('start_date', filters.start_date);
    if (filters?.end_date) query = query.lte('start_date', filters.end_date);
    if (filters?.event_type) query = query.eq('event_type', filters.event_type);
    if (filters?.brand) query = query.eq('brand', filters.brand);

    const { data } = await query;
    return (data || []) as unknown as CalendarEvent[];
}

/** 캘린더 이벤트 생성 */
export async function createCalendarEvent(input: {
    title: string;
    event_type: string;
    start_date: string;
    end_date?: string;
    brand?: string;
    factory_id?: string;
    description?: string;
    color?: string;
}): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const { error } = await supabase.from('calendar_events').insert({
        title: input.title,
        event_type: input.event_type,
        start_date: input.start_date,
        end_date: input.end_date || input.start_date,
        brand: input.brand || null,
        factory_id: input.factory_id || null,
        description: input.description || null,
        color: input.color || null,
        created_by: user.id,
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** 캘린더 이벤트 업데이트 */
export async function updateCalendarEvent(
    id: string,
    input: Record<string, unknown>,
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const { error } = await supabase
        .from('calendar_events')
        .update({ ...input, updated_by: user.id })
        .eq('id', id);

    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** 캘린더 이벤트 삭제 */
export async function deleteCalendarEvent(
    id: string,
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('calendar_events').delete().eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** 출고/납기 일정 자동 동기화 */
export async function syncShipmentCalendar(): Promise<{ synced: number }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { synced: 0 };

    // 향후 30일 출고 예정
    const today = new Date().toISOString().split('T')[0]!;
    const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;

    const { data: orderLines } = await supabase
        .from('order_lines')
        .select('id, po_number, supplier_name, supplier_requested_etd, brand, open_quantity')
        .is('deleted_at', null)
        .gt('open_quantity', 0)
        .gte('supplier_requested_etd', today)
        .lte('supplier_requested_etd', thirtyDays);

    let synced = 0;
    for (const ol of (orderLines || []) as unknown as Array<{
        id: string;
        po_number: string | null;
        supplier_name: string | null;
        supplier_requested_etd: string;
        brand: string;
        open_quantity: number;
    }>) {
        // 이미 동기화된 이벤트가 있는지 확인
        const { data: existing } = await supabase
            .from('calendar_events')
            .select('id')
            .eq('event_type', 'ETD')
            .eq('reference_id', ol.id)
            .limit(1);

        if (!existing || existing.length === 0) {
            await supabase.from('calendar_events').insert({
                title: `ETD: ${ol.po_number || 'N/A'} (${ol.supplier_name || '-'})`,
                event_type: 'ETD',
                start_date: ol.supplier_requested_etd,
                end_date: ol.supplier_requested_etd,
                brand: ol.brand,
                description: `미출고: ${ol.open_quantity}`,
                reference_id: ol.id,
                created_by: user.id,
            });
            synced++;
        }
    }

    return { synced };
}
