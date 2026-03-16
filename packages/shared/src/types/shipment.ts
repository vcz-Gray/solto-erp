// 출고/선적 관리 타입 정의

import type { Brand } from './master-data';
import type { ShipMethod } from './weekly';

export type ShipmentStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
export type ShipmentType = 'EXPORT' | 'DOMESTIC' | 'SAMPLE';
export type DocumentType = 'CI_PL' | 'TRANSACTION_STATEMENT';

export interface Shipment {
    id: string;
    factory_id: string | null;
    supplier_id: string | null;
    season_id: string | null;
    brand: string;
    invoice_number: string | null;
    shipment_date: string | null;
    ship_method: string | null;
    destination: string | null;
    origin: string | null;
    payment_terms: string | null;
    total_lines: number | null;
    total_quantity: number | null;
    total_rolls: number | null;
    total_weight_kg: number | null;
    total_buying_amount: number | null;
    total_selling_amount: number | null;
    currency: string | null;
    shipment_type: string | null;
    document_type: string | null;
    status: string | null;
    confirmed_by: string | null;
    confirmed_at: string | null;
    cancel_reason: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface ShipmentLine {
    id: string;
    shipment_id: string;
    order_line_id: string;
    line_number: number;
    product_name: string | null;
    color_name: string | null;
    shipped_quantity: number;
    unit: string | null;
    roll_count: number | null;
    weight_kg: number | null;
    buying_unit_price: number | null;
    selling_unit_price: number | null;
    buying_amount: number | null;
    selling_amount: number | null;
    hs_code: string | null;
    po_number: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface HSCode {
    id: string;
    code: string;
    description_ko: string | null;
    description_en: string | null;
    product_type: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

/** 출고 대상 오더 라인 (미출고 잔량 > 0) */
export interface ShipmentTargetLine {
    id: string;
    po_number: string | null;
    supplier_name: string | null;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    shipped_quantity: number;
    open_quantity: number;
    unit: string;
    buying_price: number | null;
    selling_price: number | null;
    supplier_requested_etd: string | null;
    factory_id: string | null;
    season_id: string;
    brand: Brand;
}

/** 출고 등록 입력 라인 */
export interface ShipmentLineInput {
    order_line_id: string;
    shipped_quantity: number;
    roll_count: number;
    weight_kg?: number;
}

/** 출고 필터 */
export interface ShipmentFilters {
    status?: ShipmentStatus;
    brand?: Brand;
    factory_id?: string;
    supplier_id?: string;
    season_id?: string;
    shipment_type?: ShipmentType;
    date_from?: string;
    date_to?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortDirection?: 'asc' | 'desc';
}

/** 출고 상세 (조인 데이터 포함) */
export interface ShipmentDetail extends Shipment {
    factory?: { name: string } | null;
    supplier?: { name: string; short_name: string } | null;
    season?: { code: string } | null;
    lines: ShipmentLine[];
}

// --- 위클리 인보이스, 자재 선별, VN 인보이스, 거래명세표, 출고예정, 부킹, 패킹 (요구사항 9~33) ---

export interface InvoicePreview {
    supplier_name: string;
    invoice_number: string;
    lines: InvoicePreviewLine[];
    total_amount: number;
    total_lines: number;
}

export interface InvoicePreviewLine {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    quantity: number;
    unit_price: number;
    amount: number;
}

export interface InvoiceConfirmInput {
    supplier_name: string;
    invoice_number: string;
    lines: Array<{
        order_line_id: string;
        quantity: number;
        unit_price: number;
    }>;
}

export interface MaterialSelection {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    open_quantity: number;
    unit: string | null;
    buying_price: number | null;
    selling_price: number | null;
    etd: string | null;
    priority: number | null;
    selected: boolean;
}

export interface VNInvoicePreview {
    supplier_name: string;
    invoice_number: string;
    lines: InvoicePreviewLine[];
    total_amount: number;
}

export interface VNInvoiceConfirmInput {
    invoice_number: string;
    supplier_name: string;
    lines: Array<{ order_line_id: string; quantity: number; unit_price: number }>;
}

export interface TransactionStatementPreview {
    target: 'SIMONE' | 'PUNGKOOK';
    statement_number: string;
    statement_date: string;
    lines: TransactionStatementLine[];
    total_amount: number;
    total_quantity: number;
    total_rolls: number;
}

export interface TransactionStatementLine {
    shipment_line_id: string;
    item_name: string;
    color_name: string | null;
    quantity: number;
    roll_count: number | null;
    meters: number | null;
    unit_price: number;
    amount: number;
}

export interface TransactionStatementConfirm {
    target: 'SIMONE' | 'PUNGKOOK';
    statement_date: string;
    lines: Array<{
        shipment_line_id: string;
        item_name: string;
        color_name: string | null;
        quantity: number;
        roll_count: number | null;
        meters: number | null;
        unit_price: number;
        amount: number;
    }>;
}

export interface ShipmentListItem {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    order_quantity: number;
    open_quantity: number;
    etd: string | null;
    factory_name: string | null;
    deadline_status: 'ON_TIME' | 'SOON' | 'OVERDUE' | 'UNSET';
}

export interface BookingDetailPreview {
    booking_type: 'PUNGKOOK' | 'FORWARDER';
    booking_date: string;
    lines: BookingDetailLine[];
    total_quantity: number;
    total_rolls: number;
    estimated_weight: number;
}

export interface BookingDetailLine {
    order_line_id: string;
    item_name: string;
    color_name: string | null;
    quantity: number;
    roll_count: number | null;
    weight_kg: number | null;
    etd: string | null;
    destination: string | null;
    ship_method: string | null;
}

export interface BookingDetailConfirm {
    booking_type: 'PUNGKOOK' | 'FORWARDER';
    booking_date: string;
    factory_id: string | null;
    forwarder_name: string | null;
    destination: string | null;
    ship_method: string | null;
    lines: Array<{
        order_line_id: string;
        item_name: string;
        color_name: string | null;
        quantity: number;
        roll_count: number | null;
        weight_kg: number | null;
        etd: string | null;
    }>;
}

export interface PackingContractPreview {
    shipment_id: string;
    invoice_number: string | null;
    packing_lines: PackingLine[];
    contract: ContractInfo;
    total_rolls: number;
    total_quantity: number;
    total_weight: number;
}

export interface PackingLine {
    roll_number: string | null;
    item_name: string;
    color_name: string | null;
    meters: number;
    weight_kg: number | null;
}

export interface ContractInfo {
    items: Array<{
        item_name: string;
        color_name: string | null;
        quantity: number;
        unit_price: number;
        amount: number;
    }>;
    payment_terms: string | null;
    total_amount: number;
}
