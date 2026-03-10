// 데일리 리포트 + Projection 타입 정의

import type { Brand } from './master-data';

export type ReportType = 'MK_DAILY' | 'COACH_DAILY';
export type ReportStatus = 'DRAFT' | 'GENERATED' | 'SENT' | 'FAILED';
export type TriggerType = 'SCHEDULED' | 'MANUAL';
export type SnapshotType =
    | 'NEW_ORDER'
    | 'QTY_CHANGE'
    | 'SHIPMENT_COMPLETE'
    | 'CANCELLED'
    | 'SEASON_SUMMARY'
    | 'OPEN_BALANCE';
export type ProjectionType = 'BLANKET' | 'ACTUAL' | 'VMI' | 'MTO' | 'GAORDER';
export type SendStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface DailyReport {
    id: string;
    report_date: string;
    report_type: ReportType;
    brand: Brand | null;
    season_id: string | null;
    html_content: string | null;
    excel_file_path: string | null;
    summary_json: Record<string, unknown> | null;
    status: ReportStatus;
    generated_at: string | null;
    sent_at: string | null;
    trigger_type: TriggerType | null;
    triggered_by: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}

export interface ReportSnapshot {
    id: string;
    daily_report_id: string;
    snapshot_type: SnapshotType;
    data_json: Record<string, unknown>;
    record_count: number;
    created_at: string;
}

export interface ReportSendLog {
    id: string;
    daily_report_id: string | null;
    recipient_email: string;
    recipient_type: string | null;
    gmail_message_id: string | null;
    send_status: SendStatus;
    error_message: string | null;
    sent_at: string | null;
    created_at: string;
}

export interface ReportSettings {
    id: string;
    report_type: ReportType;
    schedule_time: string;
    schedule_timezone: string;
    is_active: boolean;
    recipients_to: string[];
    recipients_cc: string[];
    included_sections: string[];
    email_subject_template: string | null;
    created_at: string;
    updated_at: string;
    updated_by: string | null;
}

export interface Projection {
    id: string;
    brand: Brand;
    season_id: string;
    supplier_id: string | null;
    product_id: string | null;
    color_id: string | null;
    projection_type: ProjectionType | null;
    projected_quantity: number;
    projected_amount: number | null;
    unit: string | null;
    plan_month: string | null;
    plan_stage: string | null;
    source_file: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface ReportFilters {
    report_type?: ReportType;
    status?: ReportStatus;
    from_date?: string;
    to_date?: string;
}

export interface ProjectionFilters {
    brand?: Brand;
    season_id?: string;
    supplier_id?: string;
    product_id?: string;
    projection_type?: ProjectionType;
}
