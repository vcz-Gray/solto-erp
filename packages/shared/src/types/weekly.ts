// 위클리 마스터 타입 정의

import type { Brand, UnitType } from './master-data';

export type OrderStatus = 'PENDING' | 'PRODUCING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
export type RowColor = 'WHITE' | 'ORANGE' | 'GRAY';
export type ShipMethod = 'AIR' | 'SEA' | 'TRUCK';
export type PhysicalTest = 'PASS' | 'FAIL' | 'PENDING';

export interface OrderLine {
    id: string;
    product_id: string | null;
    color_id: string | null;
    factory_id: string | null;
    season_id: string;
    brand: Brand;
    channel: string | null;
    order_type: string | null;
    supplier_name: string | null;
    po_number: string | null;
    quantity: number;
    shipped_quantity: number;
    open_quantity: number; // GENERATED
    unit: UnitType;
    selling_price: number | null;
    selling_total: number | null; // GENERATED
    buying_price: number | null;
    buying_total: number | null; // GENERATED
    base_price: number | null; // Coach 전용
    tooling_cost: number | null; // Coach 전용
    surcharge: number | null; // Coach 전용
    supplier_requested_etd: string | null;
    factory_confirmed_etd: string | null;
    actual_ship_date: string | null;
    destination: string | null;
    ship_method: ShipMethod | null;
    invoice_number: string | null;
    pi_sent: boolean;
    bs_processed: boolean;
    dev_status: string | null;
    physical_test: PhysicalTest | null;
    test_completed_date: string | null;
    plan_month: string | null; // Coach 전용
    plan_stage: string | null; // Coach 전용
    intro_blanket_details: string | null; // Coach 전용
    item_code: string | null; // Coach 전용
    order_priority: number | null; // Coach 전용
    lead_time: number | null; // Coach 전용
    payment_terms: string | null;
    division: string | null;
    comments: string | null;
    row_color: RowColor;
    status: OrderStatus;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface OrderLineFilters {
    brand?: Brand;
    season_id?: string;
    status?: OrderStatus;
    supplier_name?: string;
    po_number?: string;
    search?: string;
}

export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
    field: string;
    direction: SortDirection;
}
