// 대시보드 + 이상 데이터 감지 타입 정의

export type AnomalyRuleType =
    | 'QUANTITY'
    | 'PRICE'
    | 'DELIVERY'
    | 'DUPLICATE_PO'
    | 'DESCRIPTION_MISMATCH'
    | 'STOCK_SHORTAGE';
export type AnomalySeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type AnomalyStatus = 'PENDING' | 'CONFIRMED' | 'FIXED' | 'IGNORED';
export type TodoPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TodoStatus = 'PENDING' | 'SNOOZED' | 'COMPLETED' | 'DELETED';
export type TodoSource = 'MANUAL' | 'SYSTEM';
export type UsageEventType = 'PAGE_VIEW' | 'FEATURE_USE' | 'LOGIN';

export interface DashboardWidget {
    id: string;
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    visible: boolean;
}

export interface DashboardLayout {
    id: string;
    user_id: string;
    layout_name: string;
    widgets: DashboardWidget[];
    is_default: boolean;
    created_at: string;
    updated_at: string;
}

export interface AnomalyLog {
    id: string;
    rule_type: AnomalyRuleType;
    severity: AnomalySeverity;
    source_table: string;
    source_id: string;
    field_name: string | null;
    expected_value: string | null;
    actual_value: string | null;
    deviation_percent: number | null;
    message: string;
    status: AnomalyStatus;
    resolved_by: string | null;
    resolved_at: string | null;
    resolution_note: string | null;
    assigned_to: string | null;
    created_at: string | null;
    created_by: string | null;
    detected_at: string | null;
    entity_type: string | null;
    entity_id: string | null;
    description: string | null;
}

export interface TodoItem {
    id: string;
    user_id: string;
    title: string;
    description: string | null;
    due_date: string | null;
    priority: string;
    status: string;
    source: string;
    source_rule: string | null;
    source_id: string | null;
    deep_link: string | null;
    snoozed_until: string | null;
    completed_at: string | null;
    created_at: string | null;
    updated_at: string | null;
    auto_generated?: boolean;
}

export interface AnomalyFilters {
    rule_type?: AnomalyRuleType;
    severity?: AnomalySeverity;
    status?: AnomalyStatus;
    assigned_to?: string;
    from_date?: string;
    to_date?: string;
}

// --- 재고 초과 분석 (요구사항 1) ---

export type StockExcessStatus = 'EXCESS' | 'SHORTAGE' | 'BALANCED' | 'NO_INVENTORY';

export interface StockExcessItem {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    order_quantity: number;
    current_stock: number;
    excess_quantity: number;
    excess_ratio: number;
    status: StockExcessStatus;
    factory_name: string | null;
    season_code: string | null;
}

export interface StockExcessFilters {
    season_id?: string;
    brand?: string;
    factory_id?: string;
    min_excess_ratio?: number;
    max_excess_ratio?: number;
}
