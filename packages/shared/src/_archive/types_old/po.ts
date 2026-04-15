// PO 관리 타입 정의

import type { Brand } from './master-data';

export type POStatus = 'RECEIVED' | 'PARSING' | 'PARSED' | 'CONFIRMED' | 'REJECTED';
export type ParseMethod = 'TEMPLATE' | 'LLM' | 'OCR' | 'MANUAL';
export type POSourceType = 'EMAIL' | 'UPLOAD' | 'RMS';
export type POFileFormat = 'PDF' | 'XLS' | 'XLSX' | 'CSV' | 'IMG';
export type ParseLineStatus = 'PARSED' | 'MODIFIED' | 'APPROVED' | 'REJECTED';
export type ParseAction = 'PARSED' | 'REPARSED' | 'MODIFIED' | 'APPROVED' | 'REJECTED';

export interface PurchaseOrder {
    id: string;
    po_number: string;
    supplier_id: string | null;
    season_id: string | null;
    brand: string;
    received_date: string;
    po_date: string | null;
    source_type: string | null;
    source_email_id: string | null;
    parse_method: string | null;
    parse_confidence: number | null;
    status: string | null;
    confirmed_by: string | null;
    confirmed_at: string | null;
    total_lines: number | null;
    total_quantity: number | null;
    currency: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface POParseLine {
    id: string;
    purchase_order_id: string;
    line_number: number;
    raw_description: string | null;
    raw_color: string | null;
    raw_quantity: string | null;
    raw_unit_price: string | null;
    raw_unit: string | null;
    raw_delivery_date: string | null;
    raw_destination: string | null;
    raw_item_code: string | null;
    parsed_description: string | null;
    parsed_color: string | null;
    parsed_quantity: number | null;
    parsed_unit_price: number | null;
    parsed_unit: string | null;
    parsed_delivery_date: string | null;
    parsed_destination: string | null;
    parsed_item_code: string | null;
    matched_product_id: string | null;
    matched_color_id: string | null;
    product_match_confidence: number | null;
    color_match_confidence: number | null;
    is_new_product: boolean;
    line_status: string;
    modified_by: string | null;
    modified_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface POParseTemplate {
    id: string;
    supplier_id: string;
    template_name: string;
    file_format: POFileFormat;
    data_start_row: number;
    header_row: number;
    field_mapping: FieldMapping;
    special_rules: SpecialRules;
    sample_file_path: string | null;
    is_active: boolean;
    version: number;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
}

export interface FieldMapping {
    po_number?: { column: number | string; row?: number };
    description?: { column: number | string };
    color?: { column: number | string };
    quantity?: { column: number | string };
    unit_price?: { column: number | string };
    unit?: { column: number | string };
    delivery_date?: { column: number | string };
    destination?: { column: number | string };
    item_code?: { column: number | string };
    [key: string]: { column: number | string; row?: number } | undefined;
}

export interface SpecialRules {
    multi_sheet?: { mode: 'all' | 'specific'; sheets?: string[] };
    merged_cells?: { repeat_parent: boolean };
    header_pattern?: string;
    end_condition?: { empty_rows: number };
}

export interface POParseHistory {
    id: string;
    purchase_order_id: string;
    action: string;
    parse_method: string | null;
    parse_duration_ms: number | null;
    total_lines: number | null;
    confidence_avg: number | null;
    changes: unknown;
    performed_by: string;
    performed_at: string;
}

export interface FileAttachment {
    id: string;
    entity_type: string;
    entity_id: string;
    storage_path: string;
    file_name: string;
    file_size: number;
    mime_type: string;
    version: number;
    parent_id: string | null;
    tags: string[] | null;
    uploaded_by: string;
    uploaded_at: string;
    deleted_at: string | null;
}

/** PO 목록 필터 */
export interface POFilters {
    status?: POStatus;
    brand?: Brand;
    supplier_id?: string;
    season_id?: string;
    parse_method?: ParseMethod;
    received_date_from?: string;
    received_date_to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortDirection?: 'asc' | 'desc';
}

/** 파일 목록 필터 */
export interface FileFilters {
    entity_type?: string;
    file_name?: string;
    mime_type?: string;
    uploaded_from?: string;
    uploaded_to?: string;
    page?: number;
    pageSize?: number;
}

/** PO 상세 (조인 데이터 포함) */
export interface PurchaseOrderDetail extends PurchaseOrder {
    supplier?: { name: string; short_name: string } | null;
    season?: { code: string } | null;
    parse_lines: POParseLine[];
    parse_history: POParseHistory[];
    files: FileAttachment[];
}

// --- 발주 필요 리스트, 오더정리파일, ECV (요구사항 2, 17, 23) ---

export interface ReorderItem {
    product_id: string;
    product_name: string;
    color_name: string | null;
    order_quantity: number;
    current_stock: number;
    shortage: number;
    moq: number | null;
    lead_time_days: number | null;
    recommended_order_qty: number;
    status: 'NEEDED' | 'SUFFICIENT' | 'UNVERIFIED';
}

export interface OrderSummaryData {
    order_line_id: string;
    po_number: string | null;
    item_name: string;
    color_name: string | null;
    quantity: number;
    unit_price: number | null;
    amount: number | null;
    delivery_date: string | null;
    status: string | null;
    plan_stage: string | null;
}

export interface ECVParseResult {
    upload_id: string;
    extracted_count: number;
    data: ECVExtractedRow[];
}

export interface ECVExtractedRow {
    item_name: string;
    color_name: string | null;
    quantity: number | null;
    unit_price: number | null;
    delivery_date: string | null;
}

export interface ECVUpload {
    id: string;
    file_name: string;
    file_id: string | null;
    status: 'PENDING' | 'PARSED' | 'FAILED';
    extracted_data: unknown | null;
    error_message: string | null;
    created_at: string | null;
    created_by: string | null;
}
