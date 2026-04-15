/**
 * SPEC-06 Task 8.1-8.2: 납기 임박 알림 + 재고 부족 알림
 * SPEC-10 Task 6.2: 이상 감지 알림
 * SPEC-13 Task 7.1: 캘린더 이벤트 자동 등록 트리거
 */

import type { SupabaseClient } from '@supabase/supabase-js';

interface AlertConfig {
    deadlineDays: number[]; // e.g., [7, 3, 1]
    lowStockThreshold: number;
}

const DEFAULT_CONFIG: AlertConfig = {
    deadlineDays: [7, 3, 1],
    lowStockThreshold: 100,
};

/** 납기 임박 오더 감지 (D-7, D-3, D-1) */
export async function checkDeadlineAlerts(
    supabase: SupabaseClient,
    config: AlertConfig = DEFAULT_CONFIG,
): Promise<Array<{ order_line_id: string; days_remaining: number; po_number: string }>> {
    const alerts: Array<{ order_line_id: string; days_remaining: number; po_number: string }> = [];
    const today = new Date();

    for (const days of config.deadlineDays) {
        const targetDate = new Date(today);
        targetDate.setDate(targetDate.getDate() + days);
        const dateStr = targetDate.toISOString().split('T')[0]!;

        const { data } = await supabase
            .from('order_lines')
            .select('id, po_number, supplier_requested_etd')
            .eq('supplier_requested_etd', dateStr)
            .is('deleted_at', null)
            .in('status', ['PENDING', 'PRODUCING'])
            .gt('open_quantity', 0);

        (data || []).forEach((ol) => {
            alerts.push({
                order_line_id: ol.id,
                days_remaining: days,
                po_number: ol.po_number || '-',
            });
        });
    }

    return alerts;
}

/** 재고 부족 감지 (샘플 재고) */
export async function checkLowStockAlerts(
    supabase: SupabaseClient,
    threshold: number = DEFAULT_CONFIG.lowStockThreshold,
): Promise<Array<{ product_name: string; color_name: string; current_stock: number }>> {
    const { data } = await supabase
        .from('sample_inventory')
        .select('product_name, color_name, quantity')
        .lt('quantity', threshold)
        .gt('quantity', 0);

    return (data || []).map((r) => ({
        product_name: r.product_name || '-',
        color_name: r.color_name || '-',
        current_stock: Number(r.quantity) || 0,
    }));
}

/** 이상 감지 알림 생성 */
export async function createAnomalyNotification(
    supabase: SupabaseClient,
    anomalyId: string,
    anomalyType: string,
    description: string,
    assigneeId?: string,
): Promise<void> {
    await supabase.from('notifications').insert({
        user_id: assigneeId || null,
        type: 'ANOMALY_DETECTED',
        title: `이상 데이터 감지: ${anomalyType}`,
        message: description,
        entity_type: 'ANOMALY',
        entity_id: anomalyId,
        is_read: false,
    });
}

/** 캘린더 이벤트 자동 등록 트리거 */
export async function createCalendarEventTrigger(
    supabase: SupabaseClient,
    eventType:
        | 'PO_DEADLINE'
        | 'FACTORY_DEADLINE'
        | 'PI_SEND'
        | 'SHIPMENT'
        | 'PAYMENT_DUE'
        | 'SEASON_CLOSE',
    title: string,
    startDate: string,
    entityId?: string,
    team?: string,
    brand?: string,
): Promise<void> {
    await supabase.from('calendar_events').insert({
        title,
        event_type: eventType,
        start_date: startDate,
        entity_type: eventType.split('_')[0],
        entity_id: entityId || null,
        team: team || null,
        brand: brand || null,
        auto_generated: true,
    });
}

/** 이메일 분류 → 자동 액션 트리거 */
export async function triggerEmailAutoAction(
    supabase: SupabaseClient,
    emailId: string,
    category: string,
    attachmentPaths: string[],
): Promise<{ action: string; triggered: boolean }> {
    switch (category) {
        case 'PO':
            // PO 파싱 파이프라인 트리거
            if (attachmentPaths.length > 0) {
                await supabase.from('purchase_orders').insert({
                    source: 'EMAIL_AUTO',
                    status: 'RECEIVED',
                    email_log_id: emailId,
                    notes: '이메일 자동 수집 PO',
                });
                return { action: 'PO_PARSE', triggered: true };
            }
            break;
        case 'COLOR_COMMENT':
            // 개발차트 칼라 코멘트 자동 업데이트
            return { action: 'COLOR_COMMENT_UPDATE', triggered: true };
        case 'DELIVERY_REQUEST':
            // 오더팀 알림
            await supabase.from('notifications').insert({
                type: 'DELIVERY_REQUEST',
                title: '납기 요청 이메일 수신',
                message: `이메일 ID: ${emailId}`,
                entity_type: 'EMAIL',
                entity_id: emailId,
                is_read: false,
            });
            return { action: 'NOTIFY_ORDER_TEAM', triggered: true };
    }
    return { action: 'NONE', triggered: false };
}
