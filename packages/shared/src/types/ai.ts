// AI 어시스턴트 타입

export type VisualizationType = 'TABLE' | 'BAR_CHART' | 'LINE_CHART' | 'PIE_CHART' | 'NUMBER_CARD';

export interface AIQueryLog {
    id: string;
    user_id: string;
    query_text: string;
    generated_sql: string | null;
    result_summary: string | null;
    result_data: Record<string, unknown> | null;
    visualization_type: VisualizationType | null;
    row_count: number | null;
    execution_time_ms: number | null;
    is_favorite: boolean;
    shared_with: string[];
    is_error: boolean;
    error_message: string | null;
    created_at: string;
}

export interface AIQueryTemplate {
    id: string;
    template_name: string;
    description: string | null;
    query_text: string;
    target_roles: string[];
    category: string;
    sort_order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    created_by: string | null;
}
