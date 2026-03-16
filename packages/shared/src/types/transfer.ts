// 전사지 관리 + 라벨 타입 정의

export type TransferOrderStatus = 'ORDERED' | 'PRODUCING' | 'COMPLETED';
export type TransferShipmentStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
export type StockType = 'FG' | 'FILM';
export type DestinationType = 'EXPORT' | 'DOMESTIC';
export type LabelSourceType = 'ORDER_LINE' | 'DEVELOPMENT_RECORD';
export type LabelType = 'SAMPLE' | 'BULK';
export type LabelStatus = 'GENERATED' | 'PRINTED';

export interface TransferGroup {
    id: string;
    group_name: string;
    base_item_name: string | null;
    base_color_name: string | null;
    p_code: string | null;
    quality_variants: unknown[];
    notes: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
}

export interface TransferPaper {
    id: string;
    roll_number: string;
    product_id: string | null;
    color_id: string | null;
    color_name: string | null;
    item_name: string | null;
    p_code: string | null;
    plan_type: string | null;
    plate_count: number | null;
    psd_parsed_data: unknown | null;
    separation_count: number | null;
    fg_stock: number;
    film_stock: number;
    is_core_color: boolean | null;
    min_threshold_fg: number | null;
    min_threshold_film: number | null;
    group_id: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface TransferOrder {
    id: string;
    order_number: string;
    transfer_paper_id: string | null;
    product_id: string | null;
    color_id: string | null;
    p_code: string | null;
    quantity: number;
    plate_count: number | null;
    separation_count: number | null;
    psd_file_path: string | null;
    psd_parsed_data: unknown;
    order_status: string;
    ordered_at: string;
    expected_completion_date: string | null;
    completed_at: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface TransferShipment {
    id: string;
    shipment_number: string;
    destination_factory_id: string | null;
    destination_type: DestinationType;
    shipment_date: string;
    ship_method: string | null;
    total_rolls: number | null;
    total_quantity: number | null;
    document_type: string | null;
    invoice_number: string | null;
    document_file_paths: string[];
    status: TransferShipmentStatus;
    confirmed_by: string | null;
    confirmed_at: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface TransferShipmentLine {
    id: string;
    transfer_shipment_id: string;
    transfer_paper_id: string | null;
    quantity: number;
    stock_type: StockType;
    notes: string | null;
    created_at: string;
}

export interface LabelTemplate {
    id: string;
    template_name: string;
    brand: string;
    label_type: LabelType;
    layout_config: Record<string, unknown>;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    created_by: string | null;
}

export interface Label {
    id: string;
    label_template_id: string | null;
    batch_id: string | null;
    source_type: LabelSourceType;
    source_id: string;
    to_company: string | null;
    attn: string | null;
    from_company: string | null;
    po_number: string | null;
    item_name: string | null;
    color_name: string | null;
    quantity: number | null;
    label_date: string | null;
    file_path: string | null;
    status: LabelStatus | null;
    printed_at: string | null;
    printed_by: string | null;
    created_at: string;
    created_by: string | null;
}

export interface TransferFilters {
    search?: string;
    is_core_color?: boolean;
    low_stock?: boolean;
    group_id?: string;
}

export interface TransferOrderFilters {
    order_status?: TransferOrderStatus;
    from_date?: string;
    to_date?: string;
}

// --- 전사지 수량 정리, VN 재고, 위클리 입력, PSD 추출 (요구사항 25~27, 20) ---

export type PlanType = 'CONNIE' | 'RESERVATION' | 'RMPO' | 'OTHER_PLAN' | 'BLANKET';

export interface TransferQuantityItem {
    transfer_paper_id: string | null;
    roll_number: string | null;
    product_name: string;
    color_name: string | null;
    needed_qty: number;
    current_stock: number;
    shortage: number;
    order_line_ids: string[];
}

export interface TransferQuantityConfirm {
    transfer_paper_id: string;
    fg_stock: number;
    film_stock: number;
}

export interface VNStockTransaction {
    id: string;
    transfer_paper_id: string;
    roll_number: string;
    fg_before: number;
    fg_after: number;
    film_before: number;
    film_after: number;
    imported_at: string;
    imported_by: string | null;
}

export interface VNStockImportResult {
    updated: number;
    skipped: number;
    errors: Array<{ roll_number: string; reason: string }>;
}

export interface WeeklyTransferPreview {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    quantity: number;
    transfer_paper_id: string | null;
    roll_number: string | null;
    matched: boolean;
}

export interface WeeklyTransferConfirm {
    order_line_id: string;
    transfer_paper_id: string;
    quantity: number;
}

export interface PSDExportData {
    transfer_paper_id: string;
    roll_number: string;
    product_name: string | null;
    color_name: string | null;
    plate_count: number | null;
    separation_count: number | null;
    psd_parsed_data: Record<string, unknown> | null;
    extracted_at: string | null;
}
