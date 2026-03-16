// B&S 장부 + 결재 워크플로우 타입 정의

import type { Brand } from './master-data';

export type RecordType = 'OFFICIAL' | 'INTERNAL';
export type BSRegion = 'KOREA' | 'VIETNAM';
export type BSCategory = 'BULK' | 'SAMPLE';
export type EntityType = 'PERSONAL' | 'CORPORATE';
export type ApprovalStatus = 'DRAFT' | 'SUBMITTED' | 'MANAGER_APPROVED' | 'APPROVED' | 'REJECTED';
export type ApprovalStep = 'SUBMIT' | 'MANAGER_REVIEW' | 'EXECUTIVE_REVIEW';
export type ApprovalAction = 'APPROVE' | 'REJECT';

export interface ExchangeRate {
    id: string;
    rate_date: string;
    from_currency: string;
    to_currency: string;
    rate: number;
    source: 'MANUAL' | 'API' | 'DEFAULT' | null;
    is_default: boolean;
    notes: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
}

export interface BSRecord {
    id: string;
    shipment_id: string | null;
    record_type: string;
    region: string;
    category: string;
    entity_type: string | null;
    brand: string;
    supplier_name: string | null;
    total_lines: number;
    buying_amount: number;
    selling_amount: number;
    margin: number;
    currency: string;
    exchange_rate_id: string | null;
    krw_buying_amount: number | null;
    krw_selling_amount: number | null;
    krw_margin: number | null;
    approval_status: string;
    submitted_by: string | null;
    submitted_at: string | null;
    processed_date: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface BSLine {
    id: string;
    bs_id: string;
    shipment_line_id: string | null;
    order_line_id: string | null;
    line_number: number;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    unit: string;
    buying_unit_price: number | null;
    selling_unit_price: number | null;
    buying_amount: number | null;
    selling_amount: number | null;
    margin: number | null;
    po_number: string | null;
    created_at: string;
}

export interface ApprovalHistory {
    id: string;
    bs_id: string;
    step: ApprovalStep;
    action: ApprovalAction;
    actor_id: string;
    is_delegate: boolean;
    delegate_for: string | null;
    comment: string | null;
    acted_at: string;
}

export interface DelegateApprover {
    id: string;
    original_approver_id: string;
    delegate_id: string;
    start_date: string;
    end_date: string;
    reason: string | null;
    is_active: boolean;
    created_at: string;
    created_by: string | null;
}

export interface BSFilters {
    record_type?: RecordType;
    region?: BSRegion;
    category?: BSCategory;
    brand?: Brand;
    approval_status?: ApprovalStatus;
    supplier_name?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortDirection?: 'asc' | 'desc';
}

export interface BSDetail extends BSRecord {
    shipment?: { invoice_number: string | null };
    lines: BSLine[];
    approval_histories: ApprovalHistory[];
}

export interface ExchangeRateFilters {
    date_from?: string;
    date_to?: string;
    page?: number;
    pageSize?: number;
}

// --- 업체별 B&S, 색상 규칙, VN B&S, B&S sorting (요구사항 14, 15, 24, 34) ---

export interface BSBySupplierSummary {
    supplier_name: string;
    record_count: number;
    total_buying: number;
    total_selling: number;
    total_margin: number;
    outstanding_amount: number;
}

export interface BSColorRule {
    id: string;
    category: string;
    supplier_type: string | null;
    color: string;
    sort_position: number;
    is_active: boolean;
    created_at: string | null;
    updated_at: string | null;
}

export interface VNBSPreview {
    supplier_name: string;
    lines: VNBSPreviewLine[];
    total_buying: number;
    total_selling: number;
    total_margin: number;
}

export interface VNBSPreviewLine {
    shipment_line_id: string;
    product_name: string;
    color_name: string | null;
    quantity: number;
    buying_unit_price: number;
    selling_unit_price: number;
    buying_amount: number;
    selling_amount: number;
}

export interface VNBSConfirmInput {
    supplier_name: string;
    lines: Array<{
        shipment_line_id: string;
        product_name: string;
        color_name: string | null;
        quantity: number;
        buying_unit_price: number;
        selling_unit_price: number;
    }>;
}

export interface BSSortingPreview {
    invoice_number: string | null;
    supplier_name: string | null;
    shipment_date: string | null;
    lines: BSSortingLine[];
    total_buying: number;
    total_selling: number;
}

export interface BSSortingLine {
    shipment_line_id: string;
    product_name: string;
    color_name: string | null;
    quantity: number;
    buying_amount: number;
    selling_amount: number;
}

export interface BSSortingConfirm {
    invoice_number: string | null;
    supplier_name: string | null;
    lines: Array<{
        shipment_line_id: string;
        product_name: string;
        color_name: string | null;
        quantity: number;
        buying_unit_price: number;
        selling_unit_price: number;
    }>;
}
