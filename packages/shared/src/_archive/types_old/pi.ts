// PI 관리 타입 정의

import type { Brand } from './master-data';

export type PIStatus = 'DRAFT' | 'CONFIRMED' | 'SENT' | 'RESENT';
export type PIDocumentFormat = 'PDF' | 'EXCEL' | 'BOTH';
export type PISendStatus = 'PENDING' | 'SENT' | 'FAILED' | 'BOUNCED';

export interface PIDocument {
    id: string;
    pi_number: string;
    supplier_id: string | null;
    season_id: string | null;
    brand: string;
    document_format: string | null;
    file_path: string | null;
    total_lines: number | null;
    total_quantity: number | null;
    total_amount: number | null;
    currency: string | null;
    payment_terms: string | null;
    status: string | null;
    confirmed_by: string | null;
    confirmed_at: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface PIDocumentLine {
    id: string;
    pi_document_id: string;
    order_line_id: string;
    line_number: number;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    unit: string | null;
    unit_price: number | null;
    line_total: number | null;
    po_number: string | null;
    delivery_date: string | null;
    created_at: string | null;
}

export interface PISendLog {
    id: string;
    pi_document_id: string;
    recipient_email: string | null;
    email_subject: string | null;
    email_body_template: string | null;
    gmail_message_id: string | null;
    send_status: string | null;
    error_message: string | null;
    sent_at: string | null;
    sent_by: string | null;
    created_at: string | null;
}

/** PI 대상 그룹 (업체별 그룹핑 결과) */
export interface PITargetGroup {
    supplier_name: string;
    supplier_id: string | null;
    brand: Brand;
    contact_email: string | null;
    payment_terms: string | null;
    line_count: number;
    total_quantity: number;
    total_amount: number;
    order_lines: PITargetLine[];
}

export interface PITargetLine {
    id: string;
    po_number: string | null;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    unit: string;
    selling_price: number | null;
    line_total: number;
    supplier_requested_etd: string | null;
    season_id: string;
}

/** PI 이력 필터 */
export interface PIFilters {
    status?: PIStatus;
    brand?: Brand;
    supplier_id?: string;
    season_id?: string;
    created_from?: string;
    created_to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortDirection?: 'asc' | 'desc';
}

/** PI 발송 로그 필터 */
export interface PISendLogFilters {
    send_status?: PISendStatus;
    sent_from?: string;
    sent_to?: string;
    page?: number;
    pageSize?: number;
}

/** PI 상세 (조인 데이터 포함) */
export interface PIDocumentDetail extends PIDocument {
    supplier?: { name: string; short_name: string; contact_email: string | null } | null;
    season?: { code: string } | null;
    lines: PIDocumentLine[];
    send_logs: PISendLog[];
}
