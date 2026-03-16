// 개발 관리 타입 정의

import type { Brand } from './master-data';

export type DevStatus = 'DEVELOPING' | 'SAMPLE' | 'CONFIRM_PENDING' | 'CONFIRMED' | 'PRODUCTION';
export type CommentType = 'APPROVE' | 'REJECT' | 'REVISE';
export type TestResult = 'PASS' | 'FAIL' | 'PENDING';
export type ChangeType = 'ADD' | 'CANCEL' | 'MODIFY';
export type TransactionType = 'IN' | 'OUT' | 'CARRYOVER' | 'ADJUSTMENT';

export interface DevelopmentRecord {
    id: string;
    product_id: string | null;
    color_id: string | null;
    season_id: string | null;
    brand: string;
    item_name: string | null;
    t_code: string | null;
    p_code: string | null;
    design_code: string | null;
    dev_status: DevStatus;
    assigned_to: string | null;
    fds_data: Record<string, unknown> | null;
    test_physical: TestResult | null;
    test_chemical: TestResult | null;
    test_report_ids: string[] | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface ColorComment {
    id: string;
    development_record_id: string;
    comment_type: CommentType;
    comment_date: string;
    source_email_id: string | null;
    source_email_subject: string | null;
    source_email_from: string | null;
    raw_content: string | null;
    parsed_summary: string | null;
    auto_parsed: boolean;
    confirmed_by: string | null;
    confirmed_at: string | null;
    is_confirmed: boolean;
    created_at: string;
    created_by: string | null;
}

export interface ProcessStage {
    id: string;
    stage_name: string;
    stage_order: number;
    product_type: string | null;
    description: string | null;
    is_default: boolean;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface ProductionTracking {
    id: string;
    order_line_id: string | null;
    factory_id: string | null;
    batch_number: number;
    batch_qty: number | null;
    batch_input_date: string | null;
    current_stage_id: string | null;
    stage_started_at: string | null;
    stage_completed_at: string | null;
    expected_completion_date: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export interface SampleInventory {
    id: string;
    product_id: string | null;
    color_id: string | null;
    factory_id: string | null;
    season_id: string | null;
    qty_meters: number;
    remaining_meters?: number | null;
    min_threshold?: number | null;
    min_threshold_meters: number | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface InventoryTransaction {
    id: string;
    sample_inventory_id: string;
    transaction_type: TransactionType;
    qty_meters: number;
    reference_type: string | null;
    reference_id: string | null;
    from_season_id: string | null;
    to_season_id: string | null;
    notes: string | null;
    transacted_at: string;
    transacted_by: string | null;
}

export interface DevFilters {
    brand?: Brand;
    season_id?: string;
    dev_status?: DevStatus;
    assigned_to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
}

// --- 코멘트 분류 + 한국어 요약 (요구사항 3, 4, 5) ---

export type CommentClassification = 'APPROVED' | 'REJECTED' | 'PENDING' | 'UNCLASSIFIABLE';

export interface ClassificationResult {
    classification: CommentClassification;
    confidence: number;
    reason: string;
}

export interface KoreanSummaryResult {
    summary: string;
    actionItems: string[];
}

export interface ClassificationQueueItem {
    id: string;
    color_comment_id: string;
    classification: string;
    confidence: number;
    auto_confirmed: boolean;
    korean_summary: string | null;
    action_items: unknown | null;
    dev_chart_updated: boolean;
    raw_content: string | null;
    comment_type: string | null;
    development_record_id: string | null;
    dev_status: string | null;
    item_name: string | null;
    created_at: string | null;
}
