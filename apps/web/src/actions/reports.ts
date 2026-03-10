'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { DailyReport, ReportSnapshot, ReportSendLog, ReportFilters } from '@solto/shared';

export async function getDailyReports(filters?: ReportFilters): Promise<DailyReport[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('daily_reports')
        .select('*')
        .is('deleted_at', null)
        .order('report_date', { ascending: false });

    if (filters?.report_type) query = query.eq('report_type', filters.report_type);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.from_date) query = query.gte('report_date', filters.from_date);
    if (filters?.to_date) query = query.lte('report_date', filters.to_date);

    const { data } = await query;
    return (data || []) as unknown as DailyReport[];
}

export async function getDailyReport(id: string): Promise<DailyReport | null> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.from('daily_reports').select('*').eq('id', id).single();
    return (data || null) as unknown as DailyReport | null;
}

export async function getReportSnapshots(reportId: string): Promise<ReportSnapshot[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('daily_report_snapshots')
        .select('*')
        .eq('daily_report_id', reportId)
        .order('created_at', { ascending: false });
    return (data || []) as unknown as ReportSnapshot[];
}

export async function getReportSendLogs(reportId: string): Promise<ReportSendLog[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('report_send_logs')
        .select('*')
        .eq('daily_report_id', reportId)
        .order('created_at', { ascending: false });
    return (data || []) as unknown as ReportSendLog[];
}

/** 리포트 수동 생성 */
export async function generateDailyReport(
    reportType: string,
    reportDate: string,
    brand?: string,
    seasonId?: string,
): Promise<{ success: boolean; reportId?: string; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    // 스냅샷 데이터 수집
    const snapshots: Array<{
        snapshot_type: string;
        data_json: Record<string, unknown>;
        record_count: number;
    }> = [];

    // 신규 오더 스냅샷
    let newOrderQ = supabase
        .from('order_lines')
        .select('*')
        .is('deleted_at', null)
        .gte('created_at', reportDate)
        .lte('created_at', reportDate + 'T23:59:59');
    if (brand) newOrderQ = newOrderQ.eq('brand', brand);
    if (seasonId) newOrderQ = newOrderQ.eq('season_id', seasonId);
    const { data: newOrders } = await newOrderQ;
    if (newOrders && newOrders.length > 0) {
        snapshots.push({
            snapshot_type: 'NEW_ORDER',
            data_json: { orders: newOrders },
            record_count: newOrders.length,
        });
    }

    // 출고 완료 스냅샷
    let shipQ = supabase
        .from('shipments')
        .select('*')
        .is('deleted_at', null)
        .eq('status', 'CONFIRMED')
        .eq('shipment_date', reportDate);
    if (brand) shipQ = shipQ.eq('brand', brand);
    const { data: shipments } = await shipQ;
    if (shipments && shipments.length > 0) {
        snapshots.push({
            snapshot_type: 'SHIPMENT_COMPLETE',
            data_json: { shipments },
            record_count: shipments.length,
        });
    }

    // 미출고 잔량 스냅샷
    let openQ = supabase
        .from('order_lines')
        .select('id, po_number, supplier_name, open_quantity, brand')
        .is('deleted_at', null)
        .gt('open_quantity', 0);
    if (brand) openQ = openQ.eq('brand', brand);
    const { data: openOrders } = await openQ;
    const totalOpen = (openOrders || []).reduce(
        (s: number, r: Record<string, unknown>) => s + ((r.open_quantity as number) || 0),
        0,
    );
    snapshots.push({
        snapshot_type: 'OPEN_BALANCE',
        data_json: { totalOpen, count: (openOrders || []).length },
        record_count: (openOrders || []).length,
    });

    const summaryJson = {
        newOrders: newOrders?.length || 0,
        shipments: shipments?.length || 0,
        openBalance: totalOpen,
    };

    // 리포트 레코드 생성
    const { data: report, error } = await supabase
        .from('daily_reports')
        .insert({
            report_date: reportDate,
            report_type: reportType,
            brand: brand || null,
            season_id: seasonId || null,
            summary_json: summaryJson,
            status: 'GENERATED',
            generated_at: new Date().toISOString(),
            trigger_type: 'MANUAL',
            triggered_by: user.id,
        })
        .select('id')
        .single();

    if (error || !report) return { success: false, error: error?.message || '생성 실패' };

    // 스냅샷 저장
    for (const snap of snapshots) {
        await supabase.from('daily_report_snapshots').insert({
            daily_report_id: report.id,
            ...snap,
        });
    }

    return { success: true, reportId: report.id };
}

/** 리포트 설정 조회 */
export async function getReportSettings(): Promise<
    Array<{
        id: string;
        report_type: string;
        schedule_time: string;
        is_active: boolean;
        recipients_to: string[];
        recipients_cc: string[];
        included_sections: string[];
    }>
> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.from('report_settings').select('*').order('report_type');
    return (data || []) as unknown as Array<{
        id: string;
        report_type: string;
        schedule_time: string;
        is_active: boolean;
        recipients_to: string[];
        recipients_cc: string[];
        included_sections: string[];
    }>;
}

/** 리포트 설정 업데이트 */
export async function updateReportSettings(
    id: string,
    input: {
        schedule_time?: string;
        is_active?: boolean;
        recipients_to?: string[];
        recipients_cc?: string[];
        included_sections?: string[];
    },
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const { error } = await supabase
        .from('report_settings')
        .update({ ...input, updated_by: user.id })
        .eq('id', id);

    if (error) return { success: false, error: error.message };
    return { success: true };
}
