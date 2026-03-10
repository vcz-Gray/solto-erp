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
    record_type: RecordType;
    region: BSRegion;
    category: BSCategory;
    entity_type: EntityType | null;
    brand: Brand;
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
    approval_status: ApprovalStatus;
    submitted_by: string | null;
    submitted_at: string | null;
    processed_date: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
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
