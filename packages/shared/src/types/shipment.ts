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
