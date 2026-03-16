export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
    // Allows to automatically instantiate createClient with right options
    // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
    __InternalSupabase: {
        PostgrestVersion: '14.4';
    };
    public: {
        Tables: {
            accounts_payable: {
                Row: {
                    amount: number;
                    amount_krw: number | null;
                    brand: string;
                    bs_id: string;
                    created_at: string | null;
                    created_by: string | null;
                    currency: string | null;
                    deleted_at: string | null;
                    due_date: string | null;
                    entity_type: string | null;
                    exchange_rate: number | null;
                    id: string;
                    notes: string | null;
                    paid_amount: number | null;
                    paid_date: string | null;
                    shipment_id: string | null;
                    status: string | null;
                    supplier_id: string;
                    transaction_type: string;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    amount: number;
                    amount_krw?: number | null;
                    brand: string;
                    bs_id: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    due_date?: string | null;
                    entity_type?: string | null;
                    exchange_rate?: number | null;
                    id?: string;
                    notes?: string | null;
                    paid_amount?: number | null;
                    paid_date?: string | null;
                    shipment_id?: string | null;
                    status?: string | null;
                    supplier_id: string;
                    transaction_type: string;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    amount?: number;
                    amount_krw?: number | null;
                    brand?: string;
                    bs_id?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    due_date?: string | null;
                    entity_type?: string | null;
                    exchange_rate?: number | null;
                    id?: string;
                    notes?: string | null;
                    paid_amount?: number | null;
                    paid_date?: string | null;
                    shipment_id?: string | null;
                    status?: string | null;
                    supplier_id?: string;
                    transaction_type?: string;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'accounts_payable_bs_id_fkey';
                        columns: ['bs_id'];
                        isOneToOne: false;
                        referencedRelation: 'buying_selling';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'accounts_payable_shipment_id_fkey';
                        columns: ['shipment_id'];
                        isOneToOne: false;
                        referencedRelation: 'shipments';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'accounts_payable_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            ai_insights: {
                Row: {
                    created_at: string | null;
                    details: Json | null;
                    id: string;
                    insight_date: string;
                    sent_at: string | null;
                    sent_via: string | null;
                    summary: string;
                    target_role: string;
                    title: string;
                };
                Insert: {
                    created_at?: string | null;
                    details?: Json | null;
                    id?: string;
                    insight_date: string;
                    sent_at?: string | null;
                    sent_via?: string | null;
                    summary: string;
                    target_role: string;
                    title: string;
                };
                Update: {
                    created_at?: string | null;
                    details?: Json | null;
                    id?: string;
                    insight_date?: string;
                    sent_at?: string | null;
                    sent_via?: string | null;
                    summary?: string;
                    target_role?: string;
                    title?: string;
                };
                Relationships: [];
            };
            ai_query_logs: {
                Row: {
                    created_at: string | null;
                    error_message: string | null;
                    execution_time_ms: number | null;
                    generated_sql: string | null;
                    id: string;
                    is_error: boolean | null;
                    is_favorite: boolean | null;
                    query_text: string;
                    result_data: Json | null;
                    result_summary: string | null;
                    row_count: number | null;
                    shared_with: Json | null;
                    user_id: string;
                    visualization_type: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    error_message?: string | null;
                    execution_time_ms?: number | null;
                    generated_sql?: string | null;
                    id?: string;
                    is_error?: boolean | null;
                    is_favorite?: boolean | null;
                    query_text: string;
                    result_data?: Json | null;
                    result_summary?: string | null;
                    row_count?: number | null;
                    shared_with?: Json | null;
                    user_id: string;
                    visualization_type?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    error_message?: string | null;
                    execution_time_ms?: number | null;
                    generated_sql?: string | null;
                    id?: string;
                    is_error?: boolean | null;
                    is_favorite?: boolean | null;
                    query_text?: string;
                    result_data?: Json | null;
                    result_summary?: string | null;
                    row_count?: number | null;
                    shared_with?: Json | null;
                    user_id?: string;
                    visualization_type?: string | null;
                };
                Relationships: [];
            };
            ai_query_templates: {
                Row: {
                    category: string;
                    created_at: string | null;
                    created_by: string | null;
                    description: string | null;
                    id: string;
                    is_active: boolean | null;
                    query_text: string;
                    sort_order: number | null;
                    target_roles: Json;
                    template_name: string;
                    updated_at: string | null;
                };
                Insert: {
                    category: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    description?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    query_text: string;
                    sort_order?: number | null;
                    target_roles?: Json;
                    template_name: string;
                    updated_at?: string | null;
                };
                Update: {
                    category?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    description?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    query_text?: string;
                    sort_order?: number | null;
                    target_roles?: Json;
                    template_name?: string;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            anomaly_logs: {
                Row: {
                    actual_value: string | null;
                    assigned_to: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deviation_percent: number | null;
                    expected_value: string | null;
                    field_name: string | null;
                    id: string;
                    message: string;
                    resolution_note: string | null;
                    resolved_at: string | null;
                    resolved_by: string | null;
                    rule_type: string;
                    severity: string;
                    source_id: string;
                    source_table: string;
                    status: string | null;
                };
                Insert: {
                    actual_value?: string | null;
                    assigned_to?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deviation_percent?: number | null;
                    expected_value?: string | null;
                    field_name?: string | null;
                    id?: string;
                    message: string;
                    resolution_note?: string | null;
                    resolved_at?: string | null;
                    resolved_by?: string | null;
                    rule_type: string;
                    severity: string;
                    source_id: string;
                    source_table: string;
                    status?: string | null;
                };
                Update: {
                    actual_value?: string | null;
                    assigned_to?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deviation_percent?: number | null;
                    expected_value?: string | null;
                    field_name?: string | null;
                    id?: string;
                    message?: string;
                    resolution_note?: string | null;
                    resolved_at?: string | null;
                    resolved_by?: string | null;
                    rule_type?: string;
                    severity?: string;
                    source_id?: string;
                    source_table?: string;
                    status?: string | null;
                };
                Relationships: [];
            };
            approval_histories: {
                Row: {
                    acted_at: string | null;
                    action: string;
                    actor_id: string;
                    bs_id: string;
                    comment: string | null;
                    delegate_for: string | null;
                    id: string;
                    is_delegate: boolean | null;
                    step: string;
                };
                Insert: {
                    acted_at?: string | null;
                    action: string;
                    actor_id: string;
                    bs_id: string;
                    comment?: string | null;
                    delegate_for?: string | null;
                    id?: string;
                    is_delegate?: boolean | null;
                    step: string;
                };
                Update: {
                    acted_at?: string | null;
                    action?: string;
                    actor_id?: string;
                    bs_id?: string;
                    comment?: string | null;
                    delegate_for?: string | null;
                    id?: string;
                    is_delegate?: boolean | null;
                    step?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'approval_histories_bs_id_fkey';
                        columns: ['bs_id'];
                        isOneToOne: false;
                        referencedRelation: 'buying_selling';
                        referencedColumns: ['id'];
                    },
                ];
            };
            audit_logs: {
                Row: {
                    action: string;
                    changed_fields: string[] | null;
                    created_at: string | null;
                    id: string;
                    ip_address: unknown;
                    new_data: Json | null;
                    old_data: Json | null;
                    record_id: string;
                    table_name: string;
                    user_agent: string | null;
                    user_id: string | null;
                    user_role: string | null;
                };
                Insert: {
                    action: string;
                    changed_fields?: string[] | null;
                    created_at?: string | null;
                    id?: string;
                    ip_address?: unknown;
                    new_data?: Json | null;
                    old_data?: Json | null;
                    record_id: string;
                    table_name: string;
                    user_agent?: string | null;
                    user_id?: string | null;
                    user_role?: string | null;
                };
                Update: {
                    action?: string;
                    changed_fields?: string[] | null;
                    created_at?: string | null;
                    id?: string;
                    ip_address?: unknown;
                    new_data?: Json | null;
                    old_data?: Json | null;
                    record_id?: string;
                    table_name?: string;
                    user_agent?: string | null;
                    user_id?: string | null;
                    user_role?: string | null;
                };
                Relationships: [];
            };
            buying_selling: {
                Row: {
                    approval_status: string | null;
                    brand: string;
                    buying_amount: number | null;
                    category: string;
                    created_at: string | null;
                    created_by: string | null;
                    currency: string | null;
                    deleted_at: string | null;
                    entity_type: string | null;
                    exchange_rate_id: string | null;
                    id: string;
                    krw_buying_amount: number | null;
                    krw_margin: number | null;
                    krw_selling_amount: number | null;
                    margin: number | null;
                    notes: string | null;
                    processed_date: string | null;
                    record_type: string;
                    region: string;
                    selling_amount: number | null;
                    shipment_id: string | null;
                    submitted_at: string | null;
                    submitted_by: string | null;
                    supplier_name: string | null;
                    total_lines: number | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    approval_status?: string | null;
                    brand: string;
                    buying_amount?: number | null;
                    category: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    entity_type?: string | null;
                    exchange_rate_id?: string | null;
                    id?: string;
                    krw_buying_amount?: number | null;
                    krw_margin?: number | null;
                    krw_selling_amount?: number | null;
                    margin?: number | null;
                    notes?: string | null;
                    processed_date?: string | null;
                    record_type: string;
                    region: string;
                    selling_amount?: number | null;
                    shipment_id?: string | null;
                    submitted_at?: string | null;
                    submitted_by?: string | null;
                    supplier_name?: string | null;
                    total_lines?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    approval_status?: string | null;
                    brand?: string;
                    buying_amount?: number | null;
                    category?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    entity_type?: string | null;
                    exchange_rate_id?: string | null;
                    id?: string;
                    krw_buying_amount?: number | null;
                    krw_margin?: number | null;
                    krw_selling_amount?: number | null;
                    margin?: number | null;
                    notes?: string | null;
                    processed_date?: string | null;
                    record_type?: string;
                    region?: string;
                    selling_amount?: number | null;
                    shipment_id?: string | null;
                    submitted_at?: string | null;
                    submitted_by?: string | null;
                    supplier_name?: string | null;
                    total_lines?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'buying_selling_exchange_rate_id_fkey';
                        columns: ['exchange_rate_id'];
                        isOneToOne: false;
                        referencedRelation: 'exchange_rates';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'buying_selling_shipment_id_fkey';
                        columns: ['shipment_id'];
                        isOneToOne: false;
                        referencedRelation: 'shipments';
                        referencedColumns: ['id'];
                    },
                ];
            };
            buying_selling_lines: {
                Row: {
                    bs_id: string;
                    buying_amount: number | null;
                    buying_unit_price: number | null;
                    color_name: string | null;
                    created_at: string | null;
                    id: string;
                    line_number: number | null;
                    margin: number | null;
                    order_line_id: string | null;
                    po_number: string | null;
                    product_name: string | null;
                    quantity: number | null;
                    selling_amount: number | null;
                    selling_unit_price: number | null;
                    shipment_line_id: string | null;
                    unit: string | null;
                };
                Insert: {
                    bs_id: string;
                    buying_amount?: number | null;
                    buying_unit_price?: number | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    id?: string;
                    line_number?: number | null;
                    margin?: number | null;
                    order_line_id?: string | null;
                    po_number?: string | null;
                    product_name?: string | null;
                    quantity?: number | null;
                    selling_amount?: number | null;
                    selling_unit_price?: number | null;
                    shipment_line_id?: string | null;
                    unit?: string | null;
                };
                Update: {
                    bs_id?: string;
                    buying_amount?: number | null;
                    buying_unit_price?: number | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    id?: string;
                    line_number?: number | null;
                    margin?: number | null;
                    order_line_id?: string | null;
                    po_number?: string | null;
                    product_name?: string | null;
                    quantity?: number | null;
                    selling_amount?: number | null;
                    selling_unit_price?: number | null;
                    shipment_line_id?: string | null;
                    unit?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'buying_selling_lines_bs_id_fkey';
                        columns: ['bs_id'];
                        isOneToOne: false;
                        referencedRelation: 'buying_selling';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'buying_selling_lines_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'buying_selling_lines_shipment_line_id_fkey';
                        columns: ['shipment_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'shipment_lines';
                        referencedColumns: ['id'];
                    },
                ];
            };
            calendar_events: {
                Row: {
                    all_day: boolean | null;
                    brand: string | null;
                    color: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    end_date: string | null;
                    entity_id: string | null;
                    entity_type: string | null;
                    event_type: string;
                    google_event_id: string | null;
                    id: string;
                    start_date: string;
                    team: string | null;
                    title: string;
                    updated_at: string | null;
                };
                Insert: {
                    all_day?: boolean | null;
                    brand?: string | null;
                    color?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    end_date?: string | null;
                    entity_id?: string | null;
                    entity_type?: string | null;
                    event_type: string;
                    google_event_id?: string | null;
                    id?: string;
                    start_date: string;
                    team?: string | null;
                    title: string;
                    updated_at?: string | null;
                };
                Update: {
                    all_day?: boolean | null;
                    brand?: string | null;
                    color?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    end_date?: string | null;
                    entity_id?: string | null;
                    entity_type?: string | null;
                    event_type?: string;
                    google_event_id?: string | null;
                    id?: string;
                    start_date?: string;
                    team?: string | null;
                    title?: string;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            color_aliases: {
                Row: {
                    alias_name: string;
                    color_id: string;
                    confidence: number | null;
                    created_at: string | null;
                    id: string;
                    supplier_id: string | null;
                    verified: boolean | null;
                    verified_at: string | null;
                    verified_by: string | null;
                };
                Insert: {
                    alias_name: string;
                    color_id: string;
                    confidence?: number | null;
                    created_at?: string | null;
                    id?: string;
                    supplier_id?: string | null;
                    verified?: boolean | null;
                    verified_at?: string | null;
                    verified_by?: string | null;
                };
                Update: {
                    alias_name?: string;
                    color_id?: string;
                    confidence?: number | null;
                    created_at?: string | null;
                    id?: string;
                    supplier_id?: string | null;
                    verified?: boolean | null;
                    verified_at?: string | null;
                    verified_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'color_aliases_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'color_aliases_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            color_comments: {
                Row: {
                    auto_parsed: boolean | null;
                    comment_date: string;
                    comment_type: string;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    development_record_id: string;
                    id: string;
                    is_confirmed: boolean | null;
                    parsed_summary: string | null;
                    raw_content: string | null;
                    source_email_from: string | null;
                    source_email_id: string | null;
                    source_email_subject: string | null;
                };
                Insert: {
                    auto_parsed?: boolean | null;
                    comment_date: string;
                    comment_type: string;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    development_record_id: string;
                    id?: string;
                    is_confirmed?: boolean | null;
                    parsed_summary?: string | null;
                    raw_content?: string | null;
                    source_email_from?: string | null;
                    source_email_id?: string | null;
                    source_email_subject?: string | null;
                };
                Update: {
                    auto_parsed?: boolean | null;
                    comment_date?: string;
                    comment_type?: string;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    development_record_id?: string;
                    id?: string;
                    is_confirmed?: boolean | null;
                    parsed_summary?: string | null;
                    raw_content?: string | null;
                    source_email_from?: string | null;
                    source_email_id?: string | null;
                    source_email_subject?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'color_comments_development_record_id_fkey';
                        columns: ['development_record_id'];
                        isOneToOne: false;
                        referencedRelation: 'development_records';
                        referencedColumns: ['id'];
                    },
                ];
            };
            colors: {
                Row: {
                    brand: string;
                    canonical_name: string;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    hex_code: string | null;
                    id: string;
                    p_code: string | null;
                    status: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    brand: string;
                    canonical_name: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    hex_code?: string | null;
                    id?: string;
                    p_code?: string | null;
                    status?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    brand?: string;
                    canonical_name?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    hex_code?: string | null;
                    id?: string;
                    p_code?: string | null;
                    status?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [];
            };
            comments: {
                Row: {
                    content: string;
                    created_at: string | null;
                    deleted_at: string | null;
                    entity_id: string;
                    entity_type: string;
                    id: string;
                    is_pinned: boolean | null;
                    parent_id: string | null;
                    updated_at: string | null;
                    user_id: string;
                };
                Insert: {
                    content: string;
                    created_at?: string | null;
                    deleted_at?: string | null;
                    entity_id: string;
                    entity_type: string;
                    id?: string;
                    is_pinned?: boolean | null;
                    parent_id?: string | null;
                    updated_at?: string | null;
                    user_id: string;
                };
                Update: {
                    content?: string;
                    created_at?: string | null;
                    deleted_at?: string | null;
                    entity_id?: string;
                    entity_type?: string;
                    id?: string;
                    is_pinned?: boolean | null;
                    parent_id?: string | null;
                    updated_at?: string | null;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'comments_parent_id_fkey';
                        columns: ['parent_id'];
                        isOneToOne: false;
                        referencedRelation: 'comments';
                        referencedColumns: ['id'];
                    },
                ];
            };
            comment_subscriptions: {
                Row: {
                    created_at: string | null;
                    entity_id: string;
                    entity_type: string;
                    id: string;
                    user_id: string;
                };
                Insert: {
                    created_at?: string | null;
                    entity_id: string;
                    entity_type: string;
                    id?: string;
                    user_id: string;
                };
                Update: {
                    created_at?: string | null;
                    entity_id?: string;
                    entity_type?: string;
                    id?: string;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'comment_subscriptions_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'user_profiles';
                        referencedColumns: ['id'];
                    },
                ];
            };
            daily_report_snapshots: {
                Row: {
                    created_at: string | null;
                    daily_report_id: string;
                    data_json: Json;
                    id: string;
                    record_count: number | null;
                    snapshot_type: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    daily_report_id: string;
                    data_json?: Json;
                    id?: string;
                    record_count?: number | null;
                    snapshot_type?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    daily_report_id?: string;
                    data_json?: Json;
                    id?: string;
                    record_count?: number | null;
                    snapshot_type?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'daily_report_snapshots_daily_report_id_fkey';
                        columns: ['daily_report_id'];
                        isOneToOne: false;
                        referencedRelation: 'daily_reports';
                        referencedColumns: ['id'];
                    },
                ];
            };
            daily_reports: {
                Row: {
                    brand: string | null;
                    created_at: string | null;
                    deleted_at: string | null;
                    excel_file_path: string | null;
                    generated_at: string | null;
                    html_content: string | null;
                    id: string;
                    notes: string | null;
                    report_date: string;
                    report_type: string | null;
                    season_id: string | null;
                    sent_at: string | null;
                    status: string | null;
                    summary_json: Json | null;
                    trigger_type: string | null;
                    triggered_by: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    brand?: string | null;
                    created_at?: string | null;
                    deleted_at?: string | null;
                    excel_file_path?: string | null;
                    generated_at?: string | null;
                    html_content?: string | null;
                    id?: string;
                    notes?: string | null;
                    report_date: string;
                    report_type?: string | null;
                    season_id?: string | null;
                    sent_at?: string | null;
                    status?: string | null;
                    summary_json?: Json | null;
                    trigger_type?: string | null;
                    triggered_by?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    brand?: string | null;
                    created_at?: string | null;
                    deleted_at?: string | null;
                    excel_file_path?: string | null;
                    generated_at?: string | null;
                    html_content?: string | null;
                    id?: string;
                    notes?: string | null;
                    report_date?: string;
                    report_type?: string | null;
                    season_id?: string | null;
                    sent_at?: string | null;
                    status?: string | null;
                    summary_json?: Json | null;
                    trigger_type?: string | null;
                    triggered_by?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'daily_reports_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            dashboard_layouts: {
                Row: {
                    created_at: string | null;
                    id: string;
                    is_default: boolean | null;
                    layout_name: string | null;
                    updated_at: string | null;
                    user_id: string;
                    widgets: Json;
                };
                Insert: {
                    created_at?: string | null;
                    id?: string;
                    is_default?: boolean | null;
                    layout_name?: string | null;
                    updated_at?: string | null;
                    user_id: string;
                    widgets?: Json;
                };
                Update: {
                    created_at?: string | null;
                    id?: string;
                    is_default?: boolean | null;
                    layout_name?: string | null;
                    updated_at?: string | null;
                    user_id?: string;
                    widgets?: Json;
                };
                Relationships: [];
            };
            delegate_approvers: {
                Row: {
                    created_at: string | null;
                    created_by: string | null;
                    delegate_id: string;
                    end_date: string;
                    id: string;
                    is_active: boolean | null;
                    original_approver_id: string;
                    reason: string | null;
                    start_date: string;
                };
                Insert: {
                    created_at?: string | null;
                    created_by?: string | null;
                    delegate_id: string;
                    end_date: string;
                    id?: string;
                    is_active?: boolean | null;
                    original_approver_id: string;
                    reason?: string | null;
                    start_date: string;
                };
                Update: {
                    created_at?: string | null;
                    created_by?: string | null;
                    delegate_id?: string;
                    end_date?: string;
                    id?: string;
                    is_active?: boolean | null;
                    original_approver_id?: string;
                    reason?: string | null;
                    start_date?: string;
                };
                Relationships: [];
            };
            design_images: {
                Row: {
                    brand: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    design_code: string | null;
                    embedding: string | null;
                    file_path: string;
                    has_repeat_file: boolean | null;
                    id: string;
                    metadata: Json | null;
                    pattern_type: string | null;
                    product_id: string | null;
                    season_id: string | null;
                    thumbnail_path: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    brand?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    design_code?: string | null;
                    embedding?: string | null;
                    file_path: string;
                    has_repeat_file?: boolean | null;
                    id?: string;
                    metadata?: Json | null;
                    pattern_type?: string | null;
                    product_id?: string | null;
                    season_id?: string | null;
                    thumbnail_path?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    brand?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    design_code?: string | null;
                    embedding?: string | null;
                    file_path?: string;
                    has_repeat_file?: boolean | null;
                    id?: string;
                    metadata?: Json | null;
                    pattern_type?: string | null;
                    product_id?: string | null;
                    season_id?: string | null;
                    thumbnail_path?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'design_images_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'design_images_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            development_records: {
                Row: {
                    assigned_to: string | null;
                    brand: string;
                    color_id: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    design_code: string | null;
                    dev_status: string | null;
                    fds_data: Json | null;
                    id: string;
                    item_name: string | null;
                    notes: string | null;
                    p_code: string | null;
                    product_id: string | null;
                    season_id: string | null;
                    t_code: string | null;
                    test_chemical: string | null;
                    test_physical: string | null;
                    test_report_ids: string[] | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    assigned_to?: string | null;
                    brand: string;
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    design_code?: string | null;
                    dev_status?: string | null;
                    fds_data?: Json | null;
                    id?: string;
                    item_name?: string | null;
                    notes?: string | null;
                    p_code?: string | null;
                    product_id?: string | null;
                    season_id?: string | null;
                    t_code?: string | null;
                    test_chemical?: string | null;
                    test_physical?: string | null;
                    test_report_ids?: string[] | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    assigned_to?: string | null;
                    brand?: string;
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    design_code?: string | null;
                    dev_status?: string | null;
                    fds_data?: Json | null;
                    id?: string;
                    item_name?: string | null;
                    notes?: string | null;
                    p_code?: string | null;
                    product_id?: string | null;
                    season_id?: string | null;
                    t_code?: string | null;
                    test_chemical?: string | null;
                    test_physical?: string | null;
                    test_report_ids?: string[] | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'development_records_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'development_records_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'development_records_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            email_logs: {
                Row: {
                    attachment_count: number | null;
                    body_preview: string | null;
                    category: string | null;
                    cc_addresses: string[] | null;
                    classification_confidence: number | null;
                    classification_method: string | null;
                    created_at: string | null;
                    direction: string;
                    from_address: string | null;
                    gmail_message_id: string | null;
                    has_attachments: boolean | null;
                    id: string;
                    is_processed: boolean | null;
                    linked_entity_id: string | null;
                    linked_entity_type: string | null;
                    processed_at: string | null;
                    processed_by: string | null;
                    received_at: string | null;
                    sent_at: string | null;
                    subject: string | null;
                    to_addresses: string[] | null;
                };
                Insert: {
                    attachment_count?: number | null;
                    body_preview?: string | null;
                    category?: string | null;
                    cc_addresses?: string[] | null;
                    classification_confidence?: number | null;
                    classification_method?: string | null;
                    created_at?: string | null;
                    direction: string;
                    from_address?: string | null;
                    gmail_message_id?: string | null;
                    has_attachments?: boolean | null;
                    id?: string;
                    is_processed?: boolean | null;
                    linked_entity_id?: string | null;
                    linked_entity_type?: string | null;
                    processed_at?: string | null;
                    processed_by?: string | null;
                    received_at?: string | null;
                    sent_at?: string | null;
                    subject?: string | null;
                    to_addresses?: string[] | null;
                };
                Update: {
                    attachment_count?: number | null;
                    body_preview?: string | null;
                    category?: string | null;
                    cc_addresses?: string[] | null;
                    classification_confidence?: number | null;
                    classification_method?: string | null;
                    created_at?: string | null;
                    direction?: string;
                    from_address?: string | null;
                    gmail_message_id?: string | null;
                    has_attachments?: boolean | null;
                    id?: string;
                    is_processed?: boolean | null;
                    linked_entity_id?: string | null;
                    linked_entity_type?: string | null;
                    processed_at?: string | null;
                    processed_by?: string | null;
                    received_at?: string | null;
                    sent_at?: string | null;
                    subject?: string | null;
                    to_addresses?: string[] | null;
                };
                Relationships: [];
            };
            email_rules: {
                Row: {
                    attachment_types: string[] | null;
                    body_keywords: string[] | null;
                    category: string;
                    created_at: string | null;
                    created_by: string | null;
                    id: string;
                    is_active: boolean | null;
                    priority: number | null;
                    rule_name: string;
                    sender_pattern: string | null;
                    subject_keywords: string[] | null;
                    updated_at: string | null;
                };
                Insert: {
                    attachment_types?: string[] | null;
                    body_keywords?: string[] | null;
                    category: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    priority?: number | null;
                    rule_name: string;
                    sender_pattern?: string | null;
                    subject_keywords?: string[] | null;
                    updated_at?: string | null;
                };
                Update: {
                    attachment_types?: string[] | null;
                    body_keywords?: string[] | null;
                    category?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    priority?: number | null;
                    rule_name?: string;
                    sender_pattern?: string | null;
                    subject_keywords?: string[] | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            exchange_rates: {
                Row: {
                    created_at: string | null;
                    created_by: string | null;
                    from_currency: string;
                    id: string;
                    is_default: boolean | null;
                    notes: string | null;
                    rate: number;
                    rate_date: string;
                    source: string | null;
                    to_currency: string;
                    updated_at: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    created_by?: string | null;
                    from_currency?: string;
                    id?: string;
                    is_default?: boolean | null;
                    notes?: string | null;
                    rate: number;
                    rate_date: string;
                    source?: string | null;
                    to_currency?: string;
                    updated_at?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    created_by?: string | null;
                    from_currency?: string;
                    id?: string;
                    is_default?: boolean | null;
                    notes?: string | null;
                    rate?: number;
                    rate_date?: string;
                    source?: string | null;
                    to_currency?: string;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            factories: {
                Row: {
                    capacity_monthly: number | null;
                    country: string | null;
                    created_at: string | null;
                    factory_type: string | null;
                    id: string;
                    location: string | null;
                    name: string;
                    specialties: string[] | null;
                    status: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    capacity_monthly?: number | null;
                    country?: string | null;
                    created_at?: string | null;
                    factory_type?: string | null;
                    id?: string;
                    location?: string | null;
                    name: string;
                    specialties?: string[] | null;
                    status?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    capacity_monthly?: number | null;
                    country?: string | null;
                    created_at?: string | null;
                    factory_type?: string | null;
                    id?: string;
                    location?: string | null;
                    name?: string;
                    specialties?: string[] | null;
                    status?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            factory_allocations: {
                Row: {
                    allocation_method: string | null;
                    allocation_rule: string | null;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    factory_id: string;
                    id: string;
                    notes: string | null;
                    order_line_id: string;
                    status: string | null;
                };
                Insert: {
                    allocation_method?: string | null;
                    allocation_rule?: string | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    factory_id: string;
                    id?: string;
                    notes?: string | null;
                    order_line_id: string;
                    status?: string | null;
                };
                Update: {
                    allocation_method?: string | null;
                    allocation_rule?: string | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    factory_id?: string;
                    id?: string;
                    notes?: string | null;
                    order_line_id?: string;
                    status?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'factory_allocations_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'factory_allocations_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                ];
            };
            file_attachments: {
                Row: {
                    deleted_at: string | null;
                    entity_id: string;
                    entity_type: string;
                    file_name: string;
                    file_size: number;
                    id: string;
                    mime_type: string;
                    parent_id: string | null;
                    storage_path: string;
                    tags: string[] | null;
                    uploaded_at: string;
                    uploaded_by: string;
                    version: number;
                };
                Insert: {
                    deleted_at?: string | null;
                    entity_id: string;
                    entity_type: string;
                    file_name: string;
                    file_size: number;
                    id?: string;
                    mime_type: string;
                    parent_id?: string | null;
                    storage_path: string;
                    tags?: string[] | null;
                    uploaded_at?: string;
                    uploaded_by: string;
                    version?: number;
                };
                Update: {
                    deleted_at?: string | null;
                    entity_id?: string;
                    entity_type?: string;
                    file_name?: string;
                    file_size?: number;
                    id?: string;
                    mime_type?: string;
                    parent_id?: string | null;
                    storage_path?: string;
                    tags?: string[] | null;
                    uploaded_at?: string;
                    uploaded_by?: string;
                    version?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: 'file_attachments_parent_id_fkey';
                        columns: ['parent_id'];
                        isOneToOne: false;
                        referencedRelation: 'file_attachments';
                        referencedColumns: ['id'];
                    },
                ];
            };
            hs_codes: {
                Row: {
                    code: string;
                    created_at: string | null;
                    created_by: string | null;
                    description_en: string | null;
                    description_ko: string | null;
                    id: string;
                    is_active: boolean | null;
                    product_type: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    code: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    description_en?: string | null;
                    description_ko?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    product_type?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    code?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    description_en?: string | null;
                    description_ko?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    product_type?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            i18n_terms: {
                Row: {
                    context: string | null;
                    en: string | null;
                    id: string;
                    ko: string | null;
                    term_key: string;
                    updated_at: string | null;
                    updated_by: string | null;
                    vi: string | null;
                };
                Insert: {
                    context?: string | null;
                    en?: string | null;
                    id?: string;
                    ko?: string | null;
                    term_key: string;
                    updated_at?: string | null;
                    updated_by?: string | null;
                    vi?: string | null;
                };
                Update: {
                    context?: string | null;
                    en?: string | null;
                    id?: string;
                    ko?: string | null;
                    term_key?: string;
                    updated_at?: string | null;
                    updated_by?: string | null;
                    vi?: string | null;
                };
                Relationships: [];
            };
            inventory_transactions: {
                Row: {
                    from_season_id: string | null;
                    id: string;
                    notes: string | null;
                    qty_meters: number;
                    reference_id: string | null;
                    reference_type: string | null;
                    sample_inventory_id: string;
                    to_season_id: string | null;
                    transacted_at: string | null;
                    transacted_by: string | null;
                    transaction_type: string;
                };
                Insert: {
                    from_season_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    qty_meters: number;
                    reference_id?: string | null;
                    reference_type?: string | null;
                    sample_inventory_id: string;
                    to_season_id?: string | null;
                    transacted_at?: string | null;
                    transacted_by?: string | null;
                    transaction_type: string;
                };
                Update: {
                    from_season_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    qty_meters?: number;
                    reference_id?: string | null;
                    reference_type?: string | null;
                    sample_inventory_id?: string;
                    to_season_id?: string | null;
                    transacted_at?: string | null;
                    transacted_by?: string | null;
                    transaction_type?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'inventory_transactions_from_season_id_fkey';
                        columns: ['from_season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'inventory_transactions_sample_inventory_id_fkey';
                        columns: ['sample_inventory_id'];
                        isOneToOne: false;
                        referencedRelation: 'sample_inventory';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'inventory_transactions_to_season_id_fkey';
                        columns: ['to_season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            label_templates: {
                Row: {
                    brand: string;
                    created_at: string | null;
                    created_by: string | null;
                    id: string;
                    is_active: boolean | null;
                    label_type: string;
                    layout_config: Json;
                    template_name: string;
                    updated_at: string | null;
                };
                Insert: {
                    brand: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    label_type: string;
                    layout_config?: Json;
                    template_name: string;
                    updated_at?: string | null;
                };
                Update: {
                    brand?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    label_type?: string;
                    layout_config?: Json;
                    template_name?: string;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            labels: {
                Row: {
                    attn: string | null;
                    batch_id: string | null;
                    color_name: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    file_path: string | null;
                    from_company: string | null;
                    id: string;
                    item_name: string | null;
                    label_date: string | null;
                    label_template_id: string | null;
                    po_number: string | null;
                    printed_at: string | null;
                    printed_by: string | null;
                    quantity: number | null;
                    source_id: string;
                    source_type: string;
                    status: string | null;
                    to_company: string | null;
                };
                Insert: {
                    attn?: string | null;
                    batch_id?: string | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    file_path?: string | null;
                    from_company?: string | null;
                    id?: string;
                    item_name?: string | null;
                    label_date?: string | null;
                    label_template_id?: string | null;
                    po_number?: string | null;
                    printed_at?: string | null;
                    printed_by?: string | null;
                    quantity?: number | null;
                    source_id: string;
                    source_type: string;
                    status?: string | null;
                    to_company?: string | null;
                };
                Update: {
                    attn?: string | null;
                    batch_id?: string | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    file_path?: string | null;
                    from_company?: string | null;
                    id?: string;
                    item_name?: string | null;
                    label_date?: string | null;
                    label_template_id?: string | null;
                    po_number?: string | null;
                    printed_at?: string | null;
                    printed_by?: string | null;
                    quantity?: number | null;
                    source_id?: string;
                    source_type?: string;
                    status?: string | null;
                    to_company?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'labels_label_template_id_fkey';
                        columns: ['label_template_id'];
                        isOneToOne: false;
                        referencedRelation: 'label_templates';
                        referencedColumns: ['id'];
                    },
                ];
            };
            monthly_closings: {
                Row: {
                    closing_month: number;
                    closing_year: number;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    entity_type: string | null;
                    id: string;
                    is_confirmed: boolean | null;
                    notes: string | null;
                    payable_balance: number | null;
                    payable_balance_krw: number | null;
                    receivable_balance: number | null;
                    receivable_balance_krw: number | null;
                    supplier_id: string;
                };
                Insert: {
                    closing_month: number;
                    closing_year: number;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    entity_type?: string | null;
                    id?: string;
                    is_confirmed?: boolean | null;
                    notes?: string | null;
                    payable_balance?: number | null;
                    payable_balance_krw?: number | null;
                    receivable_balance?: number | null;
                    receivable_balance_krw?: number | null;
                    supplier_id: string;
                };
                Update: {
                    closing_month?: number;
                    closing_year?: number;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    entity_type?: string | null;
                    id?: string;
                    is_confirmed?: boolean | null;
                    notes?: string | null;
                    payable_balance?: number | null;
                    payable_balance_krw?: number | null;
                    receivable_balance?: number | null;
                    receivable_balance_krw?: number | null;
                    supplier_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'monthly_closings_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            notification_settings: {
                Row: {
                    channel_email: boolean | null;
                    channel_in_app: boolean | null;
                    channel_kakao: boolean | null;
                    channel_slack: boolean | null;
                    created_at: string | null;
                    event_type: string;
                    id: string;
                    updated_at: string | null;
                    user_id: string;
                };
                Insert: {
                    channel_email?: boolean | null;
                    channel_in_app?: boolean | null;
                    channel_kakao?: boolean | null;
                    channel_slack?: boolean | null;
                    created_at?: string | null;
                    event_type: string;
                    id?: string;
                    updated_at?: string | null;
                    user_id: string;
                };
                Update: {
                    channel_email?: boolean | null;
                    channel_in_app?: boolean | null;
                    channel_kakao?: boolean | null;
                    channel_slack?: boolean | null;
                    created_at?: string | null;
                    event_type?: string;
                    id?: string;
                    updated_at?: string | null;
                    user_id?: string;
                };
                Relationships: [];
            };
            notifications: {
                Row: {
                    channel: string | null;
                    created_at: string | null;
                    deadline_alert_days: number | null;
                    deep_link: string | null;
                    entity_id: string | null;
                    entity_type: string | null;
                    id: string;
                    is_read: boolean | null;
                    message: string | null;
                    read_at: string | null;
                    title: string;
                    type: string;
                    user_id: string;
                };
                Insert: {
                    channel?: string | null;
                    created_at?: string | null;
                    deadline_alert_days?: number | null;
                    deep_link?: string | null;
                    entity_id?: string | null;
                    entity_type?: string | null;
                    id?: string;
                    is_read?: boolean | null;
                    message?: string | null;
                    read_at?: string | null;
                    title: string;
                    type: string;
                    user_id: string;
                };
                Update: {
                    channel?: string | null;
                    created_at?: string | null;
                    deadline_alert_days?: number | null;
                    deep_link?: string | null;
                    entity_id?: string | null;
                    entity_type?: string | null;
                    id?: string;
                    is_read?: boolean | null;
                    message?: string | null;
                    read_at?: string | null;
                    title?: string;
                    type?: string;
                    user_id?: string;
                };
                Relationships: [];
            };
            order_lines: {
                Row: {
                    actual_ship_date: string | null;
                    base_price: number | null;
                    brand: string;
                    bs_processed: boolean | null;
                    buying_price: number | null;
                    buying_total: number | null;
                    channel: string | null;
                    color_id: string | null;
                    comments: string | null;
                    confirm_expiry_date: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    destination: string | null;
                    dev_status: string | null;
                    division: string | null;
                    factory_confirmed_etd: string | null;
                    factory_id: string | null;
                    id: string;
                    intro_blanket_details: string | null;
                    invoice_number: string | null;
                    item_code: string | null;
                    lead_time: number | null;
                    open_quantity: number | null;
                    order_priority: number | null;
                    order_type: string | null;
                    payment_terms: string | null;
                    physical_test: string | null;
                    pi_sent: boolean | null;
                    plan_month: string | null;
                    plan_stage: string | null;
                    po_number: string | null;
                    product_id: string | null;
                    quantity: number;
                    row_color: string | null;
                    season_id: string;
                    selling_price: number | null;
                    selling_total: number | null;
                    ship_method: string | null;
                    shipped_quantity: number | null;
                    status: string | null;
                    supplier_name: string | null;
                    supplier_requested_etd: string | null;
                    surcharge: number | null;
                    test_completed_date: string | null;
                    tooling_cost: number | null;
                    unit: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    actual_ship_date?: string | null;
                    base_price?: number | null;
                    brand: string;
                    bs_processed?: boolean | null;
                    buying_price?: number | null;
                    buying_total?: number | null;
                    channel?: string | null;
                    color_id?: string | null;
                    comments?: string | null;
                    confirm_expiry_date?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    destination?: string | null;
                    dev_status?: string | null;
                    division?: string | null;
                    factory_confirmed_etd?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    intro_blanket_details?: string | null;
                    invoice_number?: string | null;
                    item_code?: string | null;
                    lead_time?: number | null;
                    open_quantity?: number | null;
                    order_priority?: number | null;
                    order_type?: string | null;
                    payment_terms?: string | null;
                    physical_test?: string | null;
                    pi_sent?: boolean | null;
                    plan_month?: string | null;
                    plan_stage?: string | null;
                    po_number?: string | null;
                    product_id?: string | null;
                    quantity?: number;
                    row_color?: string | null;
                    season_id: string;
                    selling_price?: number | null;
                    selling_total?: number | null;
                    ship_method?: string | null;
                    shipped_quantity?: number | null;
                    status?: string | null;
                    supplier_name?: string | null;
                    supplier_requested_etd?: string | null;
                    surcharge?: number | null;
                    test_completed_date?: string | null;
                    tooling_cost?: number | null;
                    unit?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    actual_ship_date?: string | null;
                    base_price?: number | null;
                    brand?: string;
                    bs_processed?: boolean | null;
                    buying_price?: number | null;
                    buying_total?: number | null;
                    channel?: string | null;
                    color_id?: string | null;
                    comments?: string | null;
                    confirm_expiry_date?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    destination?: string | null;
                    dev_status?: string | null;
                    division?: string | null;
                    factory_confirmed_etd?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    intro_blanket_details?: string | null;
                    invoice_number?: string | null;
                    item_code?: string | null;
                    lead_time?: number | null;
                    open_quantity?: number | null;
                    order_priority?: number | null;
                    order_type?: string | null;
                    payment_terms?: string | null;
                    physical_test?: string | null;
                    pi_sent?: boolean | null;
                    plan_month?: string | null;
                    plan_stage?: string | null;
                    po_number?: string | null;
                    product_id?: string | null;
                    quantity?: number;
                    row_color?: string | null;
                    season_id?: string;
                    selling_price?: number | null;
                    selling_total?: number | null;
                    ship_method?: string | null;
                    shipped_quantity?: number | null;
                    status?: string | null;
                    supplier_name?: string | null;
                    supplier_requested_etd?: string | null;
                    surcharge?: number | null;
                    test_completed_date?: string | null;
                    tooling_cost?: number | null;
                    unit?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'order_lines_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'order_lines_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'order_lines_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'order_lines_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            order_qty_changes: {
                Row: {
                    change_reason: string | null;
                    change_type: string;
                    changed_at: string | null;
                    changed_by: string | null;
                    id: string;
                    new_qty: number;
                    order_line_id: string;
                    previous_qty: number;
                };
                Insert: {
                    change_reason?: string | null;
                    change_type: string;
                    changed_at?: string | null;
                    changed_by?: string | null;
                    id?: string;
                    new_qty: number;
                    order_line_id: string;
                    previous_qty: number;
                };
                Update: {
                    change_reason?: string | null;
                    change_type?: string;
                    changed_at?: string | null;
                    changed_by?: string | null;
                    id?: string;
                    new_qty?: number;
                    order_line_id?: string;
                    previous_qty?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: 'order_qty_changes_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                ];
            };
            payment_records: {
                Row: {
                    amount: number;
                    amount_krw: number | null;
                    ap_id: string;
                    created_at: string | null;
                    created_by: string | null;
                    currency: string | null;
                    exchange_rate: number | null;
                    id: string;
                    notes: string | null;
                    payment_date: string;
                    payment_method: string | null;
                    payment_type: string;
                    reference_number: string | null;
                };
                Insert: {
                    amount: number;
                    amount_krw?: number | null;
                    ap_id: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    exchange_rate?: number | null;
                    id?: string;
                    notes?: string | null;
                    payment_date: string;
                    payment_method?: string | null;
                    payment_type: string;
                    reference_number?: string | null;
                };
                Update: {
                    amount?: number;
                    amount_krw?: number | null;
                    ap_id?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    exchange_rate?: number | null;
                    id?: string;
                    notes?: string | null;
                    payment_date?: string;
                    payment_method?: string | null;
                    payment_type?: string;
                    reference_number?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'payment_records_ap_id_fkey';
                        columns: ['ap_id'];
                        isOneToOne: false;
                        referencedRelation: 'accounts_payable';
                        referencedColumns: ['id'];
                    },
                ];
            };
            pending_factory_shipments: {
                Row: {
                    color_name: string | null;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string;
                    created_by: string | null;
                    factory_id: string | null;
                    id: string;
                    order_line_id: string | null;
                    po_number: string | null;
                    product_name: string | null;
                    quantity: number;
                    roll_count: number;
                    shipment_date: string | null;
                    status: string;
                    updated_at: string;
                    weight_kg: number | null;
                };
                Insert: {
                    color_name?: string | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string;
                    created_by?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    order_line_id?: string | null;
                    po_number?: string | null;
                    product_name?: string | null;
                    quantity?: number;
                    roll_count?: number;
                    shipment_date?: string | null;
                    status?: string;
                    updated_at?: string;
                    weight_kg?: number | null;
                };
                Update: {
                    color_name?: string | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string;
                    created_by?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    order_line_id?: string | null;
                    po_number?: string | null;
                    product_name?: string | null;
                    quantity?: number;
                    roll_count?: number;
                    shipment_date?: string | null;
                    status?: string;
                    updated_at?: string;
                    weight_kg?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'pending_factory_shipments_confirmed_by_fkey';
                        columns: ['confirmed_by'];
                        isOneToOne: false;
                        referencedRelation: 'user_profiles';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'pending_factory_shipments_created_by_fkey';
                        columns: ['created_by'];
                        isOneToOne: false;
                        referencedRelation: 'user_profiles';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'pending_factory_shipments_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'pending_factory_shipments_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                ];
            };
            pi_document_lines: {
                Row: {
                    color_name: string | null;
                    created_at: string | null;
                    delivery_date: string | null;
                    id: string;
                    line_number: number;
                    line_total: number | null;
                    order_line_id: string;
                    pi_document_id: string;
                    po_number: string | null;
                    product_name: string | null;
                    quantity: number;
                    unit: string | null;
                    unit_price: number | null;
                };
                Insert: {
                    color_name?: string | null;
                    created_at?: string | null;
                    delivery_date?: string | null;
                    id?: string;
                    line_number: number;
                    line_total?: number | null;
                    order_line_id: string;
                    pi_document_id: string;
                    po_number?: string | null;
                    product_name?: string | null;
                    quantity?: number;
                    unit?: string | null;
                    unit_price?: number | null;
                };
                Update: {
                    color_name?: string | null;
                    created_at?: string | null;
                    delivery_date?: string | null;
                    id?: string;
                    line_number?: number;
                    line_total?: number | null;
                    order_line_id?: string;
                    pi_document_id?: string;
                    po_number?: string | null;
                    product_name?: string | null;
                    quantity?: number;
                    unit?: string | null;
                    unit_price?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'pi_document_lines_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'pi_document_lines_pi_document_id_fkey';
                        columns: ['pi_document_id'];
                        isOneToOne: false;
                        referencedRelation: 'pi_documents';
                        referencedColumns: ['id'];
                    },
                ];
            };
            pi_documents: {
                Row: {
                    brand: string;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    currency: string | null;
                    deleted_at: string | null;
                    document_format: string | null;
                    file_path: string | null;
                    id: string;
                    notes: string | null;
                    payment_terms: string | null;
                    pi_number: string;
                    season_id: string | null;
                    status: string | null;
                    supplier_id: string | null;
                    total_amount: number | null;
                    total_lines: number | null;
                    total_quantity: number | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    brand: string;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    document_format?: string | null;
                    file_path?: string | null;
                    id?: string;
                    notes?: string | null;
                    payment_terms?: string | null;
                    pi_number: string;
                    season_id?: string | null;
                    status?: string | null;
                    supplier_id?: string | null;
                    total_amount?: number | null;
                    total_lines?: number | null;
                    total_quantity?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    brand?: string;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    document_format?: string | null;
                    file_path?: string | null;
                    id?: string;
                    notes?: string | null;
                    payment_terms?: string | null;
                    pi_number?: string;
                    season_id?: string | null;
                    status?: string | null;
                    supplier_id?: string | null;
                    total_amount?: number | null;
                    total_lines?: number | null;
                    total_quantity?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'pi_documents_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'pi_documents_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            pi_send_logs: {
                Row: {
                    created_at: string | null;
                    email_body_template: string | null;
                    email_subject: string | null;
                    error_message: string | null;
                    gmail_message_id: string | null;
                    id: string;
                    pi_document_id: string;
                    recipient_email: string | null;
                    send_status: string | null;
                    sent_at: string | null;
                    sent_by: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    email_body_template?: string | null;
                    email_subject?: string | null;
                    error_message?: string | null;
                    gmail_message_id?: string | null;
                    id?: string;
                    pi_document_id: string;
                    recipient_email?: string | null;
                    send_status?: string | null;
                    sent_at?: string | null;
                    sent_by?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    email_body_template?: string | null;
                    email_subject?: string | null;
                    error_message?: string | null;
                    gmail_message_id?: string | null;
                    id?: string;
                    pi_document_id?: string;
                    recipient_email?: string | null;
                    send_status?: string | null;
                    sent_at?: string | null;
                    sent_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'pi_send_logs_pi_document_id_fkey';
                        columns: ['pi_document_id'];
                        isOneToOne: false;
                        referencedRelation: 'pi_documents';
                        referencedColumns: ['id'];
                    },
                ];
            };
            po_parse_history: {
                Row: {
                    action: string;
                    changes: Json | null;
                    confidence_avg: number | null;
                    id: string;
                    parse_duration_ms: number | null;
                    parse_method: string | null;
                    performed_at: string;
                    performed_by: string;
                    purchase_order_id: string;
                    total_lines: number | null;
                };
                Insert: {
                    action: string;
                    changes?: Json | null;
                    confidence_avg?: number | null;
                    id?: string;
                    parse_duration_ms?: number | null;
                    parse_method?: string | null;
                    performed_at?: string;
                    performed_by: string;
                    purchase_order_id: string;
                    total_lines?: number | null;
                };
                Update: {
                    action?: string;
                    changes?: Json | null;
                    confidence_avg?: number | null;
                    id?: string;
                    parse_duration_ms?: number | null;
                    parse_method?: string | null;
                    performed_at?: string;
                    performed_by?: string;
                    purchase_order_id?: string;
                    total_lines?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'po_parse_history_purchase_order_id_fkey';
                        columns: ['purchase_order_id'];
                        isOneToOne: false;
                        referencedRelation: 'purchase_orders';
                        referencedColumns: ['id'];
                    },
                ];
            };
            po_parse_lines: {
                Row: {
                    color_match_confidence: number | null;
                    created_at: string;
                    id: string;
                    is_new_product: boolean;
                    line_number: number;
                    line_status: string;
                    matched_color_id: string | null;
                    matched_product_id: string | null;
                    modified_at: string | null;
                    modified_by: string | null;
                    parsed_color: string | null;
                    parsed_delivery_date: string | null;
                    parsed_description: string | null;
                    parsed_destination: string | null;
                    parsed_item_code: string | null;
                    parsed_quantity: number | null;
                    parsed_unit: string | null;
                    parsed_unit_price: number | null;
                    product_match_confidence: number | null;
                    purchase_order_id: string;
                    raw_color: string | null;
                    raw_delivery_date: string | null;
                    raw_description: string | null;
                    raw_destination: string | null;
                    raw_item_code: string | null;
                    raw_quantity: string | null;
                    raw_unit: string | null;
                    raw_unit_price: string | null;
                    updated_at: string;
                };
                Insert: {
                    color_match_confidence?: number | null;
                    created_at?: string;
                    id?: string;
                    is_new_product?: boolean;
                    line_number: number;
                    line_status?: string;
                    matched_color_id?: string | null;
                    matched_product_id?: string | null;
                    modified_at?: string | null;
                    modified_by?: string | null;
                    parsed_color?: string | null;
                    parsed_delivery_date?: string | null;
                    parsed_description?: string | null;
                    parsed_destination?: string | null;
                    parsed_item_code?: string | null;
                    parsed_quantity?: number | null;
                    parsed_unit?: string | null;
                    parsed_unit_price?: number | null;
                    product_match_confidence?: number | null;
                    purchase_order_id: string;
                    raw_color?: string | null;
                    raw_delivery_date?: string | null;
                    raw_description?: string | null;
                    raw_destination?: string | null;
                    raw_item_code?: string | null;
                    raw_quantity?: string | null;
                    raw_unit?: string | null;
                    raw_unit_price?: string | null;
                    updated_at?: string;
                };
                Update: {
                    color_match_confidence?: number | null;
                    created_at?: string;
                    id?: string;
                    is_new_product?: boolean;
                    line_number?: number;
                    line_status?: string;
                    matched_color_id?: string | null;
                    matched_product_id?: string | null;
                    modified_at?: string | null;
                    modified_by?: string | null;
                    parsed_color?: string | null;
                    parsed_delivery_date?: string | null;
                    parsed_description?: string | null;
                    parsed_destination?: string | null;
                    parsed_item_code?: string | null;
                    parsed_quantity?: number | null;
                    parsed_unit?: string | null;
                    parsed_unit_price?: number | null;
                    product_match_confidence?: number | null;
                    purchase_order_id?: string;
                    raw_color?: string | null;
                    raw_delivery_date?: string | null;
                    raw_description?: string | null;
                    raw_destination?: string | null;
                    raw_item_code?: string | null;
                    raw_quantity?: string | null;
                    raw_unit?: string | null;
                    raw_unit_price?: string | null;
                    updated_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'po_parse_lines_matched_color_id_fkey';
                        columns: ['matched_color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'po_parse_lines_matched_product_id_fkey';
                        columns: ['matched_product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'po_parse_lines_purchase_order_id_fkey';
                        columns: ['purchase_order_id'];
                        isOneToOne: false;
                        referencedRelation: 'purchase_orders';
                        referencedColumns: ['id'];
                    },
                ];
            };
            po_parse_templates: {
                Row: {
                    created_at: string;
                    created_by: string | null;
                    data_start_row: number;
                    field_mapping: Json;
                    file_format: string;
                    header_row: number;
                    id: string;
                    is_active: boolean;
                    sample_file_path: string | null;
                    special_rules: Json;
                    supplier_id: string;
                    template_name: string;
                    updated_at: string;
                    updated_by: string | null;
                    version: number;
                };
                Insert: {
                    created_at?: string;
                    created_by?: string | null;
                    data_start_row: number;
                    field_mapping?: Json;
                    file_format: string;
                    header_row: number;
                    id?: string;
                    is_active?: boolean;
                    sample_file_path?: string | null;
                    special_rules?: Json;
                    supplier_id: string;
                    template_name: string;
                    updated_at?: string;
                    updated_by?: string | null;
                    version?: number;
                };
                Update: {
                    created_at?: string;
                    created_by?: string | null;
                    data_start_row?: number;
                    field_mapping?: Json;
                    file_format?: string;
                    header_row?: number;
                    id?: string;
                    is_active?: boolean;
                    sample_file_path?: string | null;
                    special_rules?: Json;
                    supplier_id?: string;
                    template_name?: string;
                    updated_at?: string;
                    updated_by?: string | null;
                    version?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: 'po_parse_templates_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            process_stage_masters: {
                Row: {
                    created_at: string | null;
                    created_by: string | null;
                    description: string | null;
                    id: string;
                    is_active: boolean | null;
                    is_default: boolean | null;
                    product_type: string | null;
                    stage_name: string;
                    stage_order: number;
                    updated_at: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    created_by?: string | null;
                    description?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    is_default?: boolean | null;
                    product_type?: string | null;
                    stage_name: string;
                    stage_order: number;
                    updated_at?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    created_by?: string | null;
                    description?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    is_default?: boolean | null;
                    product_type?: string | null;
                    stage_name?: string;
                    stage_order?: number;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            product_aliases: {
                Row: {
                    alias_name: string;
                    confidence: number | null;
                    created_at: string | null;
                    id: string;
                    product_id: string;
                    supplier_id: string | null;
                    verified: boolean | null;
                    verified_at: string | null;
                    verified_by: string | null;
                };
                Insert: {
                    alias_name: string;
                    confidence?: number | null;
                    created_at?: string | null;
                    id?: string;
                    product_id: string;
                    supplier_id?: string | null;
                    verified?: boolean | null;
                    verified_at?: string | null;
                    verified_by?: string | null;
                };
                Update: {
                    alias_name?: string;
                    confidence?: number | null;
                    created_at?: string | null;
                    id?: string;
                    product_id?: string;
                    supplier_id?: string | null;
                    verified?: boolean | null;
                    verified_at?: string | null;
                    verified_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'product_aliases_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'product_aliases_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            production_stage_history: {
                Row: {
                    changed_at: string;
                    changed_by: string | null;
                    created_at: string;
                    from_stage_id: string | null;
                    id: string;
                    notes: string | null;
                    production_tracking_id: string;
                    to_stage_id: string | null;
                };
                Insert: {
                    changed_at?: string;
                    changed_by?: string | null;
                    created_at?: string;
                    from_stage_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    production_tracking_id: string;
                    to_stage_id?: string | null;
                };
                Update: {
                    changed_at?: string;
                    changed_by?: string | null;
                    created_at?: string;
                    from_stage_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    production_tracking_id?: string;
                    to_stage_id?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'production_stage_history_changed_by_fkey';
                        columns: ['changed_by'];
                        isOneToOne: false;
                        referencedRelation: 'user_profiles';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_stage_history_from_stage_id_fkey';
                        columns: ['from_stage_id'];
                        isOneToOne: false;
                        referencedRelation: 'process_stage_masters';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_stage_history_production_tracking_id_fkey';
                        columns: ['production_tracking_id'];
                        isOneToOne: false;
                        referencedRelation: 'production_tracking';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_stage_history_to_stage_id_fkey';
                        columns: ['to_stage_id'];
                        isOneToOne: false;
                        referencedRelation: 'process_stage_masters';
                        referencedColumns: ['id'];
                    },
                ];
            };
            production_stage_logs: {
                Row: {
                    changed_at: string | null;
                    changed_by: string | null;
                    from_stage_id: string | null;
                    id: string;
                    notes: string | null;
                    production_tracking_id: string;
                    source: string | null;
                    to_stage_id: string;
                };
                Insert: {
                    changed_at?: string | null;
                    changed_by?: string | null;
                    from_stage_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    production_tracking_id: string;
                    source?: string | null;
                    to_stage_id: string;
                };
                Update: {
                    changed_at?: string | null;
                    changed_by?: string | null;
                    from_stage_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    production_tracking_id?: string;
                    source?: string | null;
                    to_stage_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'production_stage_logs_from_stage_id_fkey';
                        columns: ['from_stage_id'];
                        isOneToOne: false;
                        referencedRelation: 'process_stage_masters';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_stage_logs_production_tracking_id_fkey';
                        columns: ['production_tracking_id'];
                        isOneToOne: false;
                        referencedRelation: 'production_tracking';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_stage_logs_to_stage_id_fkey';
                        columns: ['to_stage_id'];
                        isOneToOne: false;
                        referencedRelation: 'process_stage_masters';
                        referencedColumns: ['id'];
                    },
                ];
            };
            production_tracking: {
                Row: {
                    batch_input_date: string | null;
                    batch_number: number;
                    batch_qty: number | null;
                    created_at: string | null;
                    created_by: string | null;
                    current_stage_id: string | null;
                    expected_completion_date: string | null;
                    factory_id: string | null;
                    factory_report_id: string | null;
                    id: string;
                    notes: string | null;
                    order_line_id: string | null;
                    stage_completed_at: string | null;
                    stage_started_at: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    batch_input_date?: string | null;
                    batch_number?: number;
                    batch_qty?: number | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    current_stage_id?: string | null;
                    expected_completion_date?: string | null;
                    factory_id?: string | null;
                    factory_report_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    order_line_id?: string | null;
                    stage_completed_at?: string | null;
                    stage_started_at?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    batch_input_date?: string | null;
                    batch_number?: number;
                    batch_qty?: number | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    current_stage_id?: string | null;
                    expected_completion_date?: string | null;
                    factory_id?: string | null;
                    factory_report_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    order_line_id?: string | null;
                    stage_completed_at?: string | null;
                    stage_started_at?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'production_tracking_current_stage_id_fkey';
                        columns: ['current_stage_id'];
                        isOneToOne: false;
                        referencedRelation: 'process_stage_masters';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_tracking_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'production_tracking_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                ];
            };
            products: {
                Row: {
                    backing_type: string | null;
                    brand: string;
                    canonical_name: string;
                    coach_t_code: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    id: string;
                    internal_code: string;
                    is_double_sided: boolean | null;
                    moq: number | null;
                    product_type: string;
                    status: string | null;
                    thickness_mm: number | null;
                    unit: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                    width_cm: number | null;
                };
                Insert: {
                    backing_type?: string | null;
                    brand: string;
                    canonical_name: string;
                    coach_t_code?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    id?: string;
                    internal_code: string;
                    is_double_sided?: boolean | null;
                    moq?: number | null;
                    product_type: string;
                    status?: string | null;
                    thickness_mm?: number | null;
                    unit?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                    width_cm?: number | null;
                };
                Update: {
                    backing_type?: string | null;
                    brand?: string;
                    canonical_name?: string;
                    coach_t_code?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    id?: string;
                    internal_code?: string;
                    is_double_sided?: boolean | null;
                    moq?: number | null;
                    product_type?: string;
                    status?: string | null;
                    thickness_mm?: number | null;
                    unit?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                    width_cm?: number | null;
                };
                Relationships: [];
            };
            projections: {
                Row: {
                    brand: string;
                    color_id: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    id: string;
                    notes: string | null;
                    plan_month: string | null;
                    plan_stage: string | null;
                    product_id: string | null;
                    projected_amount: number | null;
                    projected_quantity: number;
                    projection_type: string | null;
                    season_id: string;
                    source_file: string | null;
                    supplier_id: string | null;
                    unit: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    brand: string;
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    id?: string;
                    notes?: string | null;
                    plan_month?: string | null;
                    plan_stage?: string | null;
                    product_id?: string | null;
                    projected_amount?: number | null;
                    projected_quantity?: number;
                    projection_type?: string | null;
                    season_id: string;
                    source_file?: string | null;
                    supplier_id?: string | null;
                    unit?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    brand?: string;
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    id?: string;
                    notes?: string | null;
                    plan_month?: string | null;
                    plan_stage?: string | null;
                    product_id?: string | null;
                    projected_amount?: number | null;
                    projected_quantity?: number;
                    projection_type?: string | null;
                    season_id?: string;
                    source_file?: string | null;
                    supplier_id?: string | null;
                    unit?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'projections_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'projections_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'projections_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'projections_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            purchase_orders: {
                Row: {
                    brand: string;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string;
                    created_by: string | null;
                    currency: string | null;
                    deleted_at: string | null;
                    id: string;
                    notes: string | null;
                    parse_confidence: number | null;
                    parse_method: string | null;
                    po_date: string | null;
                    po_number: string;
                    received_date: string;
                    season_id: string | null;
                    source_email_id: string | null;
                    source_type: string;
                    status: string;
                    supplier_id: string | null;
                    total_lines: number | null;
                    total_quantity: number | null;
                    updated_at: string;
                    updated_by: string | null;
                };
                Insert: {
                    brand: string;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    id?: string;
                    notes?: string | null;
                    parse_confidence?: number | null;
                    parse_method?: string | null;
                    po_date?: string | null;
                    po_number: string;
                    received_date?: string;
                    season_id?: string | null;
                    source_email_id?: string | null;
                    source_type: string;
                    status?: string;
                    supplier_id?: string | null;
                    total_lines?: number | null;
                    total_quantity?: number | null;
                    updated_at?: string;
                    updated_by?: string | null;
                };
                Update: {
                    brand?: string;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    id?: string;
                    notes?: string | null;
                    parse_confidence?: number | null;
                    parse_method?: string | null;
                    po_date?: string | null;
                    po_number?: string;
                    received_date?: string;
                    season_id?: string | null;
                    source_email_id?: string | null;
                    source_type?: string;
                    status?: string;
                    supplier_id?: string | null;
                    total_lines?: number | null;
                    total_quantity?: number | null;
                    updated_at?: string;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'purchase_orders_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'purchase_orders_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            repeat_patterns: {
                Row: {
                    analysis_result: Json | null;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    design_image_id: string;
                    generation_type: string | null;
                    id: string;
                    notes: string | null;
                    original_file_path: string;
                    preview_image_path: string | null;
                    rejection_reason: string | null;
                    repeat_file_path: string | null;
                    status: string | null;
                    updated_at: string | null;
                    version: number | null;
                };
                Insert: {
                    analysis_result?: Json | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    design_image_id: string;
                    generation_type?: string | null;
                    id?: string;
                    notes?: string | null;
                    original_file_path: string;
                    preview_image_path?: string | null;
                    rejection_reason?: string | null;
                    repeat_file_path?: string | null;
                    status?: string | null;
                    updated_at?: string | null;
                    version?: number | null;
                };
                Update: {
                    analysis_result?: Json | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    design_image_id?: string;
                    generation_type?: string | null;
                    id?: string;
                    notes?: string | null;
                    original_file_path?: string;
                    preview_image_path?: string | null;
                    rejection_reason?: string | null;
                    repeat_file_path?: string | null;
                    status?: string | null;
                    updated_at?: string | null;
                    version?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'repeat_patterns_design_image_id_fkey';
                        columns: ['design_image_id'];
                        isOneToOne: false;
                        referencedRelation: 'design_images';
                        referencedColumns: ['id'];
                    },
                ];
            };
            report_send_logs: {
                Row: {
                    created_at: string | null;
                    daily_report_id: string | null;
                    error_message: string | null;
                    gmail_message_id: string | null;
                    id: string;
                    recipient_email: string;
                    recipient_type: string | null;
                    send_status: string | null;
                    sent_at: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    daily_report_id?: string | null;
                    error_message?: string | null;
                    gmail_message_id?: string | null;
                    id?: string;
                    recipient_email: string;
                    recipient_type?: string | null;
                    send_status?: string | null;
                    sent_at?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    daily_report_id?: string | null;
                    error_message?: string | null;
                    gmail_message_id?: string | null;
                    id?: string;
                    recipient_email?: string;
                    recipient_type?: string | null;
                    send_status?: string | null;
                    sent_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'report_send_logs_daily_report_id_fkey';
                        columns: ['daily_report_id'];
                        isOneToOne: false;
                        referencedRelation: 'daily_reports';
                        referencedColumns: ['id'];
                    },
                ];
            };
            report_settings: {
                Row: {
                    created_at: string | null;
                    email_subject_template: string | null;
                    id: string;
                    included_sections: Json | null;
                    is_active: boolean | null;
                    recipients_cc: Json | null;
                    recipients_to: Json | null;
                    report_type: string;
                    schedule_time: string;
                    schedule_timezone: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    email_subject_template?: string | null;
                    id?: string;
                    included_sections?: Json | null;
                    is_active?: boolean | null;
                    recipients_cc?: Json | null;
                    recipients_to?: Json | null;
                    report_type: string;
                    schedule_time?: string;
                    schedule_timezone?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    email_subject_template?: string | null;
                    id?: string;
                    included_sections?: Json | null;
                    is_active?: boolean | null;
                    recipients_cc?: Json | null;
                    recipients_to?: Json | null;
                    report_type?: string;
                    schedule_time?: string;
                    schedule_timezone?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [];
            };
            sample_inventory: {
                Row: {
                    color_id: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    factory_id: string | null;
                    id: string;
                    min_threshold_meters: number | null;
                    notes: string | null;
                    product_id: string | null;
                    qty_meters: number;
                    season_id: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                    usage_type: string | null;
                    usage_meters: number | null;
                };
                Insert: {
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    min_threshold_meters?: number | null;
                    notes?: string | null;
                    product_id?: string | null;
                    qty_meters?: number;
                    season_id?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                    usage_type?: string | null;
                    usage_meters?: number | null;
                };
                Update: {
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    min_threshold_meters?: number | null;
                    notes?: string | null;
                    product_id?: string | null;
                    qty_meters?: number;
                    season_id?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                    usage_type?: string | null;
                    usage_meters?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'sample_inventory_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'sample_inventory_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'sample_inventory_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'sample_inventory_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            seasons: {
                Row: {
                    brand: string;
                    code: string;
                    created_at: string | null;
                    fy_code: string | null;
                    id: string;
                    season_type: string;
                    status: string | null;
                    updated_at: string | null;
                    year: number;
                };
                Insert: {
                    brand: string;
                    code: string;
                    created_at?: string | null;
                    fy_code?: string | null;
                    id?: string;
                    season_type: string;
                    status?: string | null;
                    updated_at?: string | null;
                    year: number;
                };
                Update: {
                    brand?: string;
                    code?: string;
                    created_at?: string | null;
                    fy_code?: string | null;
                    id?: string;
                    season_type?: string;
                    status?: string | null;
                    updated_at?: string | null;
                    year?: number;
                };
                Relationships: [];
            };
            shipment_lines: {
                Row: {
                    buying_amount: number | null;
                    buying_unit_price: number | null;
                    color_name: string | null;
                    created_at: string | null;
                    hs_code: string | null;
                    id: string;
                    line_number: number;
                    notes: string | null;
                    order_line_id: string;
                    po_number: string | null;
                    product_name: string | null;
                    roll_count: number | null;
                    selling_amount: number | null;
                    selling_unit_price: number | null;
                    shipment_id: string;
                    shipped_quantity: number;
                    unit: string | null;
                    updated_at: string | null;
                    weight_kg: number | null;
                };
                Insert: {
                    buying_amount?: number | null;
                    buying_unit_price?: number | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    hs_code?: string | null;
                    id?: string;
                    line_number: number;
                    notes?: string | null;
                    order_line_id: string;
                    po_number?: string | null;
                    product_name?: string | null;
                    roll_count?: number | null;
                    selling_amount?: number | null;
                    selling_unit_price?: number | null;
                    shipment_id: string;
                    shipped_quantity?: number;
                    unit?: string | null;
                    updated_at?: string | null;
                    weight_kg?: number | null;
                };
                Update: {
                    buying_amount?: number | null;
                    buying_unit_price?: number | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    hs_code?: string | null;
                    id?: string;
                    line_number?: number;
                    notes?: string | null;
                    order_line_id?: string;
                    po_number?: string | null;
                    product_name?: string | null;
                    roll_count?: number | null;
                    selling_amount?: number | null;
                    selling_unit_price?: number | null;
                    shipment_id?: string;
                    shipped_quantity?: number;
                    unit?: string | null;
                    updated_at?: string | null;
                    weight_kg?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'shipment_lines_order_line_id_fkey';
                        columns: ['order_line_id'];
                        isOneToOne: false;
                        referencedRelation: 'order_lines';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'shipment_lines_shipment_id_fkey';
                        columns: ['shipment_id'];
                        isOneToOne: false;
                        referencedRelation: 'shipments';
                        referencedColumns: ['id'];
                    },
                ];
            };
            shipments: {
                Row: {
                    brand: string;
                    cancel_reason: string | null;
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    currency: string | null;
                    deleted_at: string | null;
                    destination: string | null;
                    document_type: string | null;
                    factory_id: string | null;
                    id: string;
                    invoice_number: string | null;
                    notes: string | null;
                    origin: string | null;
                    payment_terms: string | null;
                    season_id: string | null;
                    ship_method: string | null;
                    shipment_date: string | null;
                    shipment_type: string | null;
                    status: string | null;
                    supplier_id: string | null;
                    total_buying_amount: number | null;
                    total_lines: number | null;
                    total_quantity: number | null;
                    total_rolls: number | null;
                    total_selling_amount: number | null;
                    total_weight_kg: number | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    brand: string;
                    cancel_reason?: string | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    destination?: string | null;
                    document_type?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    invoice_number?: string | null;
                    notes?: string | null;
                    origin?: string | null;
                    payment_terms?: string | null;
                    season_id?: string | null;
                    ship_method?: string | null;
                    shipment_date?: string | null;
                    shipment_type?: string | null;
                    status?: string | null;
                    supplier_id?: string | null;
                    total_buying_amount?: number | null;
                    total_lines?: number | null;
                    total_quantity?: number | null;
                    total_rolls?: number | null;
                    total_selling_amount?: number | null;
                    total_weight_kg?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    brand?: string;
                    cancel_reason?: string | null;
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    currency?: string | null;
                    deleted_at?: string | null;
                    destination?: string | null;
                    document_type?: string | null;
                    factory_id?: string | null;
                    id?: string;
                    invoice_number?: string | null;
                    notes?: string | null;
                    origin?: string | null;
                    payment_terms?: string | null;
                    season_id?: string | null;
                    ship_method?: string | null;
                    shipment_date?: string | null;
                    shipment_type?: string | null;
                    status?: string | null;
                    supplier_id?: string | null;
                    total_buying_amount?: number | null;
                    total_lines?: number | null;
                    total_quantity?: number | null;
                    total_rolls?: number | null;
                    total_selling_amount?: number | null;
                    total_weight_kg?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'shipments_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'shipments_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'shipments_supplier_id_fkey';
                        columns: ['supplier_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            suppliers: {
                Row: {
                    brand_domain: string[] | null;
                    contact_email: string | null;
                    contact_name: string | null;
                    country: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    group_id: string | null;
                    id: string;
                    name: string;
                    payment_terms: string | null;
                    po_format: string | null;
                    region: string | null;
                    sap_vendor_no: string | null;
                    short_name: string;
                    status: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    brand_domain?: string[] | null;
                    contact_email?: string | null;
                    contact_name?: string | null;
                    country?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    group_id?: string | null;
                    id?: string;
                    name: string;
                    payment_terms?: string | null;
                    po_format?: string | null;
                    region?: string | null;
                    sap_vendor_no?: string | null;
                    short_name: string;
                    status?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    brand_domain?: string[] | null;
                    contact_email?: string | null;
                    contact_name?: string | null;
                    country?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    group_id?: string | null;
                    id?: string;
                    name?: string;
                    payment_terms?: string | null;
                    po_format?: string | null;
                    region?: string | null;
                    sap_vendor_no?: string | null;
                    short_name?: string;
                    status?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'suppliers_group_id_fkey';
                        columns: ['group_id'];
                        isOneToOne: false;
                        referencedRelation: 'suppliers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            test_result_items: {
                Row: {
                    created_at: string | null;
                    id: string;
                    item_name: string;
                    measured_value: string | null;
                    result: string | null;
                    sort_order: number | null;
                    standard_value: string | null;
                    test_result_id: string;
                    unit: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    id?: string;
                    item_name: string;
                    measured_value?: string | null;
                    result?: string | null;
                    sort_order?: number | null;
                    standard_value?: string | null;
                    test_result_id: string;
                    unit?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    id?: string;
                    item_name?: string;
                    measured_value?: string | null;
                    result?: string | null;
                    sort_order?: number | null;
                    standard_value?: string | null;
                    test_result_id?: string;
                    unit?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'test_result_items_test_result_id_fkey';
                        columns: ['test_result_id'];
                        isOneToOne: false;
                        referencedRelation: 'test_results';
                        referencedColumns: ['id'];
                    },
                ];
            };
            test_results: {
                Row: {
                    color_id: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    dev_chart_updated: boolean | null;
                    factory_id: string | null;
                    id: string;
                    notes: string | null;
                    ocr_data: Json | null;
                    overall_result: string | null;
                    pdf_path: string;
                    product_id: string;
                    season_id: string | null;
                    test_date: string | null;
                    test_institution: string;
                    test_type: string;
                    updated_at: string | null;
                };
                Insert: {
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    dev_chart_updated?: boolean | null;
                    factory_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    ocr_data?: Json | null;
                    overall_result?: string | null;
                    pdf_path: string;
                    product_id: string;
                    season_id?: string | null;
                    test_date?: string | null;
                    test_institution: string;
                    test_type: string;
                    updated_at?: string | null;
                };
                Update: {
                    color_id?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    dev_chart_updated?: boolean | null;
                    factory_id?: string | null;
                    id?: string;
                    notes?: string | null;
                    ocr_data?: Json | null;
                    overall_result?: string | null;
                    pdf_path?: string;
                    product_id?: string;
                    season_id?: string | null;
                    test_date?: string | null;
                    test_institution?: string;
                    test_type?: string;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'test_results_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'test_results_factory_id_fkey';
                        columns: ['factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'test_results_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'test_results_season_id_fkey';
                        columns: ['season_id'];
                        isOneToOne: false;
                        referencedRelation: 'seasons';
                        referencedColumns: ['id'];
                    },
                ];
            };
            todos: {
                Row: {
                    completed_at: string | null;
                    created_at: string | null;
                    deep_link: string | null;
                    description: string | null;
                    due_date: string | null;
                    id: string;
                    priority: string | null;
                    snoozed_until: string | null;
                    source: string | null;
                    source_id: string | null;
                    source_rule: string | null;
                    status: string | null;
                    title: string;
                    updated_at: string | null;
                    user_id: string;
                };
                Insert: {
                    completed_at?: string | null;
                    created_at?: string | null;
                    deep_link?: string | null;
                    description?: string | null;
                    due_date?: string | null;
                    id?: string;
                    priority?: string | null;
                    snoozed_until?: string | null;
                    source?: string | null;
                    source_id?: string | null;
                    source_rule?: string | null;
                    status?: string | null;
                    title: string;
                    updated_at?: string | null;
                    user_id: string;
                };
                Update: {
                    completed_at?: string | null;
                    created_at?: string | null;
                    deep_link?: string | null;
                    description?: string | null;
                    due_date?: string | null;
                    id?: string;
                    priority?: string | null;
                    snoozed_until?: string | null;
                    source?: string | null;
                    source_id?: string | null;
                    source_rule?: string | null;
                    status?: string | null;
                    title?: string;
                    updated_at?: string | null;
                    user_id?: string;
                };
                Relationships: [];
            };
            token_dictionary: {
                Row: {
                    canonical_form: string | null;
                    category: string;
                    created_at: string | null;
                    id: string;
                    is_active: boolean | null;
                    priority: number | null;
                    synonyms: string[] | null;
                    token: string;
                    updated_at: string | null;
                };
                Insert: {
                    canonical_form?: string | null;
                    category: string;
                    created_at?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    priority?: number | null;
                    synonyms?: string[] | null;
                    token: string;
                    updated_at?: string | null;
                };
                Update: {
                    canonical_form?: string | null;
                    category?: string;
                    created_at?: string | null;
                    id?: string;
                    is_active?: boolean | null;
                    priority?: number | null;
                    synonyms?: string[] | null;
                    token?: string;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            transfer_groups: {
                Row: {
                    base_color_name: string | null;
                    base_item_name: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    group_name: string;
                    id: string;
                    notes: string | null;
                    p_code: string | null;
                    quality_variants: Json | null;
                    updated_at: string | null;
                };
                Insert: {
                    base_color_name?: string | null;
                    base_item_name?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    group_name: string;
                    id?: string;
                    notes?: string | null;
                    p_code?: string | null;
                    quality_variants?: Json | null;
                    updated_at?: string | null;
                };
                Update: {
                    base_color_name?: string | null;
                    base_item_name?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    group_name?: string;
                    id?: string;
                    notes?: string | null;
                    p_code?: string | null;
                    quality_variants?: Json | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            transfer_orders: {
                Row: {
                    color_id: string | null;
                    completed_at: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    expected_completion_date: string | null;
                    id: string;
                    notes: string | null;
                    order_number: string;
                    order_status: string;
                    ordered_at: string;
                    p_code: string | null;
                    plate_count: number | null;
                    product_id: string | null;
                    psd_file_path: string | null;
                    psd_parsed_data: Json | null;
                    quantity: number;
                    separation_count: number | null;
                    transfer_paper_id: string | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    color_id?: string | null;
                    completed_at?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    expected_completion_date?: string | null;
                    id?: string;
                    notes?: string | null;
                    order_number: string;
                    order_status?: string;
                    ordered_at?: string;
                    p_code?: string | null;
                    plate_count?: number | null;
                    product_id?: string | null;
                    psd_file_path?: string | null;
                    psd_parsed_data?: Json | null;
                    quantity: number;
                    separation_count?: number | null;
                    transfer_paper_id?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    color_id?: string | null;
                    completed_at?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    expected_completion_date?: string | null;
                    id?: string;
                    notes?: string | null;
                    order_number?: string;
                    order_status?: string;
                    ordered_at?: string;
                    p_code?: string | null;
                    plate_count?: number | null;
                    product_id?: string | null;
                    psd_file_path?: string | null;
                    psd_parsed_data?: Json | null;
                    quantity?: number;
                    separation_count?: number | null;
                    transfer_paper_id?: string | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'transfer_orders_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'transfer_orders_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'transfer_orders_transfer_paper_id_fkey';
                        columns: ['transfer_paper_id'];
                        isOneToOne: false;
                        referencedRelation: 'transfer_papers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            transfer_papers: {
                Row: {
                    color_id: string | null;
                    color_name: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    fg_stock: number;
                    film_stock: number;
                    group_id: string | null;
                    id: string;
                    is_core_color: boolean | null;
                    item_name: string | null;
                    min_threshold_fg: number | null;
                    min_threshold_film: number | null;
                    notes: string | null;
                    p_code: string | null;
                    plan_type: string | null;
                    plate_count: number | null;
                    product_id: string | null;
                    psd_parsed_data: Json | null;
                    roll_number: string;
                    separation_count: number | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    color_id?: string | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    fg_stock?: number;
                    film_stock?: number;
                    group_id?: string | null;
                    id?: string;
                    is_core_color?: boolean | null;
                    item_name?: string | null;
                    min_threshold_fg?: number | null;
                    min_threshold_film?: number | null;
                    notes?: string | null;
                    p_code?: string | null;
                    plan_type?: string | null;
                    plate_count?: number | null;
                    product_id?: string | null;
                    psd_parsed_data?: Json | null;
                    roll_number: string;
                    separation_count?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    color_id?: string | null;
                    color_name?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    fg_stock?: number;
                    film_stock?: number;
                    group_id?: string | null;
                    id?: string;
                    is_core_color?: boolean | null;
                    item_name?: string | null;
                    min_threshold_fg?: number | null;
                    min_threshold_film?: number | null;
                    notes?: string | null;
                    p_code?: string | null;
                    plan_type?: string | null;
                    plate_count?: number | null;
                    product_id?: string | null;
                    psd_parsed_data?: Json | null;
                    roll_number?: string;
                    separation_count?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'transfer_papers_color_id_fkey';
                        columns: ['color_id'];
                        isOneToOne: false;
                        referencedRelation: 'colors';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'transfer_papers_group_id_fkey';
                        columns: ['group_id'];
                        isOneToOne: false;
                        referencedRelation: 'transfer_groups';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'transfer_papers_product_id_fkey';
                        columns: ['product_id'];
                        isOneToOne: false;
                        referencedRelation: 'products';
                        referencedColumns: ['id'];
                    },
                ];
            };
            transfer_shipment_lines: {
                Row: {
                    created_at: string | null;
                    id: string;
                    notes: string | null;
                    quantity: number;
                    stock_type: string;
                    transfer_paper_id: string | null;
                    transfer_shipment_id: string;
                };
                Insert: {
                    created_at?: string | null;
                    id?: string;
                    notes?: string | null;
                    quantity: number;
                    stock_type: string;
                    transfer_paper_id?: string | null;
                    transfer_shipment_id: string;
                };
                Update: {
                    created_at?: string | null;
                    id?: string;
                    notes?: string | null;
                    quantity?: number;
                    stock_type?: string;
                    transfer_paper_id?: string | null;
                    transfer_shipment_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'transfer_shipment_lines_transfer_paper_id_fkey';
                        columns: ['transfer_paper_id'];
                        isOneToOne: false;
                        referencedRelation: 'transfer_papers';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'transfer_shipment_lines_transfer_shipment_id_fkey';
                        columns: ['transfer_shipment_id'];
                        isOneToOne: false;
                        referencedRelation: 'transfer_shipments';
                        referencedColumns: ['id'];
                    },
                ];
            };
            transfer_shipments: {
                Row: {
                    confirmed_at: string | null;
                    confirmed_by: string | null;
                    created_at: string | null;
                    created_by: string | null;
                    deleted_at: string | null;
                    destination_factory_id: string | null;
                    destination_type: string;
                    document_file_paths: Json | null;
                    document_type: string | null;
                    id: string;
                    invoice_number: string | null;
                    notes: string | null;
                    ship_method: string | null;
                    shipment_date: string;
                    shipment_number: string;
                    status: string;
                    total_quantity: number | null;
                    total_rolls: number | null;
                    updated_at: string | null;
                    updated_by: string | null;
                };
                Insert: {
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    destination_factory_id?: string | null;
                    destination_type: string;
                    document_file_paths?: Json | null;
                    document_type?: string | null;
                    id?: string;
                    invoice_number?: string | null;
                    notes?: string | null;
                    ship_method?: string | null;
                    shipment_date?: string;
                    shipment_number: string;
                    status?: string;
                    total_quantity?: number | null;
                    total_rolls?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    confirmed_at?: string | null;
                    confirmed_by?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    deleted_at?: string | null;
                    destination_factory_id?: string | null;
                    destination_type?: string;
                    document_file_paths?: Json | null;
                    document_type?: string | null;
                    id?: string;
                    invoice_number?: string | null;
                    notes?: string | null;
                    ship_method?: string | null;
                    shipment_date?: string;
                    shipment_number?: string;
                    status?: string;
                    total_quantity?: number | null;
                    total_rolls?: number | null;
                    updated_at?: string | null;
                    updated_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'transfer_shipments_destination_factory_id_fkey';
                        columns: ['destination_factory_id'];
                        isOneToOne: false;
                        referencedRelation: 'factories';
                        referencedColumns: ['id'];
                    },
                ];
            };
            transfer_stock_transactions: {
                Row: {
                    created_at: string;
                    id: string;
                    notes: string | null;
                    order_id: string | null;
                    quantity: number;
                    stock_type: string;
                    transacted_by: string | null;
                    transaction_type: string;
                    transfer_paper_id: string;
                };
                Insert: {
                    created_at?: string;
                    id?: string;
                    notes?: string | null;
                    order_id?: string | null;
                    quantity: number;
                    stock_type: string;
                    transacted_by?: string | null;
                    transaction_type: string;
                    transfer_paper_id: string;
                };
                Update: {
                    created_at?: string;
                    id?: string;
                    notes?: string | null;
                    order_id?: string | null;
                    quantity?: number;
                    stock_type?: string;
                    transacted_by?: string | null;
                    transaction_type?: string;
                    transfer_paper_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'transfer_stock_transactions_transacted_by_fkey';
                        columns: ['transacted_by'];
                        isOneToOne: false;
                        referencedRelation: 'user_profiles';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'transfer_stock_transactions_transfer_paper_id_fkey';
                        columns: ['transfer_paper_id'];
                        isOneToOne: false;
                        referencedRelation: 'transfer_papers';
                        referencedColumns: ['id'];
                    },
                ];
            };
            usage_stats: {
                Row: {
                    created_at: string | null;
                    event_type: string;
                    feature_name: string | null;
                    id: string;
                    metadata: Json | null;
                    page_path: string | null;
                    user_id: string;
                };
                Insert: {
                    created_at?: string | null;
                    event_type: string;
                    feature_name?: string | null;
                    id?: string;
                    metadata?: Json | null;
                    page_path?: string | null;
                    user_id: string;
                };
                Update: {
                    created_at?: string | null;
                    event_type?: string;
                    feature_name?: string | null;
                    id?: string;
                    metadata?: Json | null;
                    page_path?: string | null;
                    user_id?: string;
                };
                Relationships: [];
            };
            user_profiles: {
                Row: {
                    created_at: string | null;
                    email: string;
                    full_name: string;
                    id: string;
                    is_active: boolean | null;
                    last_login_at: string | null;
                    phone: string | null;
                    position: string | null;
                    rejection_reason: string | null;
                    requested_role: string | null;
                    role: string;
                    team: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    created_at?: string | null;
                    email: string;
                    full_name: string;
                    id: string;
                    is_active?: boolean | null;
                    last_login_at?: string | null;
                    phone?: string | null;
                    position?: string | null;
                    rejection_reason?: string | null;
                    requested_role?: string | null;
                    role?: string;
                    team?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    created_at?: string | null;
                    email?: string;
                    full_name?: string;
                    id?: string;
                    is_active?: boolean | null;
                    last_login_at?: string | null;
                    phone?: string | null;
                    position?: string | null;
                    rejection_reason?: string | null;
                    requested_role?: string | null;
                    role?: string;
                    team?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            code_masters: {
                Row: {
                    id: string;
                    group_code: string;
                    code: string;
                    label_ko: string;
                    label_en: string | null;
                    sort_order: number;
                    is_active: boolean;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    group_code: string;
                    code: string;
                    label_ko: string;
                    label_en?: string | null;
                    sort_order?: number;
                    is_active?: boolean;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    group_code?: string;
                    code?: string;
                    label_ko?: string;
                    label_en?: string | null;
                    sort_order?: number;
                    is_active?: boolean;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            system_notices: {
                Row: {
                    id: string;
                    title: string;
                    content: string;
                    is_active: boolean;
                    priority: number;
                    created_at: string | null;
                    created_by: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    title: string;
                    content: string;
                    is_active?: boolean;
                    priority?: number;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    title?: string;
                    content?: string;
                    is_active?: boolean;
                    priority?: number;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            system_settings: {
                Row: {
                    key: string;
                    value: string;
                    description: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    key: string;
                    value?: string;
                    description?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    key?: string;
                    value?: string;
                    description?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            transaction_statements: {
                Row: {
                    id: string;
                    statement_number: string;
                    target: string;
                    season_id: string | null;
                    total_amount: number;
                    status: string;
                    created_at: string | null;
                    created_by: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    statement_number: string;
                    target: string;
                    season_id?: string | null;
                    total_amount?: number;
                    status?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    statement_number?: string;
                    target?: string;
                    season_id?: string | null;
                    total_amount?: number;
                    status?: string;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            transaction_statement_lines: {
                Row: {
                    id: string;
                    statement_id: string;
                    shipment_line_id: string | null;
                    product_name: string;
                    color_name: string | null;
                    quantity: number;
                    unit_price: number;
                    amount: number;
                    created_at: string | null;
                };
                Insert: {
                    id?: string;
                    statement_id: string;
                    shipment_line_id?: string | null;
                    product_name: string;
                    color_name?: string | null;
                    quantity: number;
                    unit_price: number;
                    amount: number;
                    created_at?: string | null;
                };
                Update: {
                    id?: string;
                    statement_id?: string;
                    shipment_line_id?: string | null;
                    product_name?: string;
                    color_name?: string | null;
                    quantity?: number;
                    unit_price?: number;
                    amount?: number;
                    created_at?: string | null;
                };
                Relationships: [];
            };
            booking_details: {
                Row: {
                    id: string;
                    booking_type: string;
                    booking_number: string | null;
                    status: string;
                    total_rolls: number | null;
                    total_weight: number | null;
                    created_at: string | null;
                    created_by: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    booking_type: string;
                    booking_number?: string | null;
                    status?: string;
                    total_rolls?: number | null;
                    total_weight?: number | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    booking_type?: string;
                    booking_number?: string | null;
                    status?: string;
                    total_rolls?: number | null;
                    total_weight?: number | null;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            booking_detail_lines: {
                Row: {
                    id: string;
                    booking_id: string;
                    order_line_id: string | null;
                    product_name: string;
                    color_name: string | null;
                    quantity: number;
                    rolls: number | null;
                    weight: number | null;
                    etd: string | null;
                    destination: string | null;
                    ship_method: string | null;
                    created_at: string | null;
                };
                Insert: {
                    id?: string;
                    booking_id: string;
                    order_line_id?: string | null;
                    product_name: string;
                    color_name?: string | null;
                    quantity: number;
                    rolls?: number | null;
                    weight?: number | null;
                    etd?: string | null;
                    destination?: string | null;
                    ship_method?: string | null;
                    created_at?: string | null;
                };
                Update: {
                    id?: string;
                    booking_id?: string;
                    order_line_id?: string | null;
                    product_name?: string;
                    color_name?: string | null;
                    quantity?: number;
                    rolls?: number | null;
                    weight?: number | null;
                    etd?: string | null;
                    destination?: string | null;
                    ship_method?: string | null;
                    created_at?: string | null;
                };
                Relationships: [];
            };
            bs_color_rules: {
                Row: {
                    id: string;
                    category: string;
                    supplier_type: string | null;
                    color: string;
                    sort_position: number;
                    is_active: boolean;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    category: string;
                    supplier_type?: string | null;
                    color: string;
                    sort_position?: number;
                    is_active?: boolean;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    category?: string;
                    supplier_type?: string | null;
                    color?: string;
                    sort_position?: number;
                    is_active?: boolean;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            ecv_uploads: {
                Row: {
                    id: string;
                    file_id: string | null;
                    file_name: string;
                    status: 'PARSED' | 'PENDING' | 'FAILED';
                    extracted_data: Json | null;
                    error_message: string | null;
                    created_at: string | null;
                    created_by: string | null;
                };
                Insert: {
                    id?: string;
                    file_id?: string | null;
                    file_name: string;
                    status?: 'PARSED' | 'PENDING' | 'FAILED';
                    extracted_data?: Json | null;
                    error_message?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                };
                Update: {
                    id?: string;
                    file_id?: string | null;
                    file_name?: string;
                    status?: 'PARSED' | 'PENDING' | 'FAILED';
                    extracted_data?: Json | null;
                    error_message?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                };
                Relationships: [];
            };
            comment_classifications: {
                Row: {
                    id: string;
                    color_comment_id: string;
                    classification: string;
                    confidence: number;
                    auto_confirmed: boolean;
                    korean_summary: string | null;
                    action_items: Json | null;
                    dev_chart_updated: boolean;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    color_comment_id: string;
                    classification: string;
                    confidence: number;
                    auto_confirmed?: boolean;
                    korean_summary?: string | null;
                    action_items?: Json | null;
                    dev_chart_updated?: boolean;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    color_comment_id?: string;
                    classification?: string;
                    confidence?: number;
                    auto_confirmed?: boolean;
                    korean_summary?: string | null;
                    action_items?: Json | null;
                    dev_chart_updated?: boolean;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            label_typo_checks: {
                Row: {
                    id: string;
                    label_id: string;
                    typos: Json;
                    status: string;
                    created_at: string | null;
                };
                Insert: {
                    id?: string;
                    label_id: string;
                    typos: Json;
                    status: string;
                    created_at?: string | null;
                };
                Update: {
                    id?: string;
                    label_id?: string;
                    typos?: Json;
                    status?: string;
                    created_at?: string | null;
                };
                Relationships: [];
            };
            weekly_mail_logs: {
                Row: {
                    id: string;
                    brand: string;
                    week_start: string;
                    week_end: string;
                    subject: string;
                    body_html: string;
                    recipients: Json | null;
                    summary_data: Json | null;
                    status: string;
                    gmail_message_id: string | null;
                    sent_at: string | null;
                    created_at: string | null;
                    created_by: string | null;
                };
                Insert: {
                    id?: string;
                    brand: string;
                    week_start: string;
                    week_end: string;
                    subject: string;
                    body_html: string;
                    recipients?: Json | null;
                    summary_data?: Json | null;
                    status?: string;
                    gmail_message_id?: string | null;
                    sent_at?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                };
                Update: {
                    id?: string;
                    brand?: string;
                    week_start?: string;
                    week_end?: string;
                    subject?: string;
                    body_html?: string;
                    recipients?: Json | null;
                    summary_data?: Json | null;
                    status?: string;
                    gmail_message_id?: string | null;
                    sent_at?: string | null;
                    created_at?: string | null;
                    created_by?: string | null;
                };
                Relationships: [];
            };
            gmail_label_rules: {
                Row: {
                    id: string;
                    rule_name: string;
                    sender_filter: string | null;
                    domain_filter: string | null;
                    keyword_filter: string | null;
                    gmail_label_id: string;
                    gmail_label_name: string;
                    is_active: boolean;
                    created_at: string | null;
                    created_by: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    rule_name: string;
                    sender_filter?: string | null;
                    domain_filter?: string | null;
                    keyword_filter?: string | null;
                    gmail_label_id: string;
                    gmail_label_name: string;
                    is_active?: boolean;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    rule_name?: string;
                    sender_filter?: string | null;
                    domain_filter?: string | null;
                    keyword_filter?: string | null;
                    gmail_label_id?: string;
                    gmail_label_name?: string;
                    is_active?: boolean;
                    created_at?: string | null;
                    created_by?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
            user_oauth_tokens: {
                Row: {
                    id: string;
                    user_id: string;
                    provider: string;
                    access_token: string;
                    refresh_token: string | null;
                    expires_at: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    provider: string;
                    access_token: string;
                    refresh_token?: string | null;
                    expires_at?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    id?: string;
                    user_id?: string;
                    provider?: string;
                    access_token?: string;
                    refresh_token?: string | null;
                    expires_at?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [];
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            get_user_role: { Args: never; Returns: string };
            is_active_user: { Args: never; Returns: boolean };
        };
        Enums: {
            [_ in never]: never;
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
    DefaultSchemaTableNameOrOptions extends
        | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
        | { schema: keyof DatabaseWithoutInternals },
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
              DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
        : never = never,
> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
          DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
          Row: infer R;
      }
        ? R
        : never
    : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
            DefaultSchema['Views'])
      ? (DefaultSchema['Tables'] &
            DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
            Row: infer R;
        }
          ? R
          : never
      : never;

export type TablesInsert<
    DefaultSchemaTableNameOrOptions extends
        | keyof DefaultSchema['Tables']
        | { schema: keyof DatabaseWithoutInternals },
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
        : never = never,
> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
          Insert: infer I;
      }
        ? I
        : never
    : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
      ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
            Insert: infer I;
        }
          ? I
          : never
      : never;

export type TablesUpdate<
    DefaultSchemaTableNameOrOptions extends
        | keyof DefaultSchema['Tables']
        | { schema: keyof DatabaseWithoutInternals },
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
        : never = never,
> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
          Update: infer U;
      }
        ? U
        : never
    : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
      ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
            Update: infer U;
        }
          ? U
          : never
      : never;

export type Enums<
    DefaultSchemaEnumNameOrOptions extends
        | keyof DefaultSchema['Enums']
        | { schema: keyof DatabaseWithoutInternals },
    EnumName extends DefaultSchemaEnumNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
        : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
    : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
      ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
      : never;

export type CompositeTypes<
    PublicCompositeTypeNameOrOptions extends
        | keyof DefaultSchema['CompositeTypes']
        | { schema: keyof DatabaseWithoutInternals },
    CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
        : never = never,
> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
    : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
      ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
      : never;

export const Constants = {
    public: {
        Enums: {},
    },
} as const;
