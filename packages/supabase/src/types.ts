// Database 타입 정의 — Supabase CLI gen types 대체

type R = {
    foreignKeyName: string;
    columns: string[];
    isOneToOne: boolean;
    referencedRelation: string;
    referencedColumns: string[];
};

export type Database = {
    public: {
        Tables: {
            user_profiles: {
                Row: {
                    id: string;
                    full_name: string;
                    role: string;
                    team: string | null;
                    position: string | null;
                    email: string;
                    phone: string | null;
                    is_active: boolean;
                    requested_role: string | null;
                    rejection_reason: string | null;
                    last_login_at: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id: string;
                    full_name: string;
                    email: string;
                    role?: string;
                    team?: string | null;
                    position?: string | null;
                    phone?: string | null;
                    is_active?: boolean;
                    requested_role?: string | null;
                    rejection_reason?: string | null;
                    updated_at?: string;
                };
                Update: {
                    full_name?: string;
                    role?: string;
                    team?: string | null;
                    position?: string | null;
                    email?: string;
                    phone?: string | null;
                    is_active?: boolean;
                    requested_role?: string | null;
                    rejection_reason?: string | null;
                    updated_at?: string;
                };
                Relationships: R[];
            };
            products: {
                Row: {
                    id: string;
                    internal_code: string;
                    canonical_name: string;
                    brand: string;
                    product_type: string;
                    thickness_mm: number | null;
                    width_cm: number | null;
                    backing_type: string | null;
                    is_double_sided: boolean;
                    coach_t_code: string | null;
                    moq: number | null;
                    unit: string;
                    status: string;
                    created_at: string;
                    updated_at: string;
                    created_by: string | null;
                    updated_by: string | null;
                    deleted_at: string | null;
                };
                Insert: {
                    id?: string;
                    internal_code: string;
                    canonical_name: string;
                    brand: string;
                    product_type: string;
                    thickness_mm?: number | null;
                    width_cm?: number | null;
                    backing_type?: string | null;
                    is_double_sided?: boolean;
                    coach_t_code?: string | null;
                    moq?: number | null;
                    unit?: string;
                    status?: string;
                    created_by?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    internal_code?: string;
                    canonical_name?: string;
                    brand?: string;
                    product_type?: string;
                    thickness_mm?: number | null;
                    width_cm?: number | null;
                    backing_type?: string | null;
                    is_double_sided?: boolean;
                    coach_t_code?: string | null;
                    moq?: number | null;
                    unit?: string;
                    status?: string;
                    updated_by?: string | null;
                    deleted_at?: string | null;
                };
                Relationships: R[];
            };
            product_aliases: {
                Row: {
                    id: string;
                    product_id: string;
                    supplier_id: string | null;
                    alias_name: string;
                    confidence: number;
                    verified: boolean;
                    verified_by: string | null;
                    verified_at: string | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    product_id: string;
                    supplier_id?: string | null;
                    alias_name: string;
                    confidence?: number;
                    verified?: boolean;
                    verified_by?: string | null;
                    verified_at?: string | null;
                };
                Update: {
                    product_id?: string;
                    supplier_id?: string | null;
                    alias_name?: string;
                    confidence?: number;
                    verified?: boolean;
                    verified_by?: string | null;
                    verified_at?: string | null;
                };
                Relationships: R[];
            };
            colors: {
                Row: {
                    id: string;
                    canonical_name: string;
                    p_code: string | null;
                    hex_code: string | null;
                    brand: string;
                    status: string;
                    created_at: string;
                    updated_at: string;
                    created_by: string | null;
                    updated_by: string | null;
                    deleted_at: string | null;
                };
                Insert: {
                    id?: string;
                    canonical_name: string;
                    p_code?: string | null;
                    hex_code?: string | null;
                    brand: string;
                    status?: string;
                    created_by?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    canonical_name?: string;
                    p_code?: string | null;
                    hex_code?: string | null;
                    brand?: string;
                    status?: string;
                    updated_by?: string | null;
                    deleted_at?: string | null;
                };
                Relationships: R[];
            };
            color_aliases: {
                Row: {
                    id: string;
                    color_id: string;
                    supplier_id: string | null;
                    alias_name: string;
                    confidence: number;
                    verified: boolean;
                    verified_by: string | null;
                    verified_at: string | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    color_id: string;
                    supplier_id?: string | null;
                    alias_name: string;
                    confidence?: number;
                    verified?: boolean;
                };
                Update: {
                    color_id?: string;
                    supplier_id?: string | null;
                    alias_name?: string;
                    confidence?: number;
                    verified?: boolean;
                    verified_by?: string | null;
                    verified_at?: string | null;
                };
                Relationships: R[];
            };
            suppliers: {
                Row: {
                    id: string;
                    name: string;
                    short_name: string;
                    country: string | null;
                    region: string | null;
                    brand_domain: string[];
                    po_format: string | null;
                    payment_terms: string | null;
                    contact_email: string | null;
                    contact_name: string | null;
                    sap_vendor_no: string | null;
                    group_id: string | null;
                    status: string;
                    created_at: string;
                    updated_at: string;
                    created_by: string | null;
                    updated_by: string | null;
                    deleted_at: string | null;
                };
                Insert: {
                    id?: string;
                    name: string;
                    short_name: string;
                    country?: string | null;
                    region?: string | null;
                    brand_domain?: string[];
                    po_format?: string | null;
                    payment_terms?: string | null;
                    contact_email?: string | null;
                    contact_name?: string | null;
                    sap_vendor_no?: string | null;
                    group_id?: string | null;
                    status?: string;
                    created_by?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    name?: string;
                    short_name?: string;
                    country?: string | null;
                    region?: string | null;
                    brand_domain?: string[];
                    po_format?: string | null;
                    payment_terms?: string | null;
                    contact_email?: string | null;
                    contact_name?: string | null;
                    sap_vendor_no?: string | null;
                    group_id?: string | null;
                    status?: string;
                    updated_by?: string | null;
                    deleted_at?: string | null;
                };
                Relationships: R[];
            };
            factories: {
                Row: {
                    id: string;
                    name: string;
                    location: string | null;
                    country: string | null;
                    factory_type: string | null;
                    capacity_monthly: number | null;
                    specialties: string[] | null;
                    status: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    location?: string | null;
                    country?: string | null;
                    factory_type?: string | null;
                    capacity_monthly?: number | null;
                    specialties?: string[] | null;
                    status?: string;
                };
                Update: {
                    name?: string;
                    location?: string | null;
                    country?: string | null;
                    factory_type?: string | null;
                    capacity_monthly?: number | null;
                    specialties?: string[] | null;
                    status?: string;
                };
                Relationships: R[];
            };
            seasons: {
                Row: {
                    id: string;
                    code: string;
                    brand: string;
                    year: number;
                    season_type: string;
                    fy_code: string | null;
                    status: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    code: string;
                    brand: string;
                    year: number;
                    season_type: string;
                    fy_code?: string | null;
                    status?: string;
                };
                Update: {
                    code?: string;
                    brand?: string;
                    year?: number;
                    season_type?: string;
                    fy_code?: string | null;
                    status?: string;
                };
                Relationships: R[];
            };
            order_lines: {
                Row: {
                    id: string;
                    product_id: string | null;
                    color_id: string | null;
                    factory_id: string | null;
                    season_id: string;
                    brand: string;
                    channel: string | null;
                    order_type: string | null;
                    supplier_name: string | null;
                    po_number: string | null;
                    quantity: number;
                    shipped_quantity: number;
                    open_quantity: number;
                    unit: string;
                    selling_price: number | null;
                    selling_total: number | null;
                    buying_price: number | null;
                    buying_total: number | null;
                    base_price: number | null;
                    tooling_cost: number | null;
                    surcharge: number | null;
                    supplier_requested_etd: string | null;
                    factory_confirmed_etd: string | null;
                    actual_ship_date: string | null;
                    destination: string | null;
                    ship_method: string | null;
                    invoice_number: string | null;
                    pi_sent: boolean;
                    bs_processed: boolean;
                    dev_status: string | null;
                    physical_test: string | null;
                    test_completed_date: string | null;
                    plan_month: string | null;
                    plan_stage: string | null;
                    intro_blanket_details: string | null;
                    item_code: string | null;
                    order_priority: number | null;
                    lead_time: number | null;
                    payment_terms: string | null;
                    division: string | null;
                    comments: string | null;
                    row_color: string;
                    status: string;
                    created_at: string;
                    updated_at: string;
                    created_by: string | null;
                    updated_by: string | null;
                    deleted_at: string | null;
                };
                Insert: {
                    id?: string;
                    season_id: string;
                    brand: string;
                    product_id?: string | null;
                    color_id?: string | null;
                    factory_id?: string | null;
                    quantity?: number;
                    shipped_quantity?: number;
                    unit?: string;
                    selling_price?: number | null;
                    buying_price?: number | null;
                    supplier_name?: string | null;
                    po_number?: string | null;
                    [key: string]: unknown;
                };
                Update: Record<string, unknown>;
                Relationships: R[];
            };
            token_dictionary: {
                Row: {
                    id: string;
                    token: string;
                    category: string;
                    canonical_form: string | null;
                    synonyms: string[];
                    priority: number;
                    is_active: boolean;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    token: string;
                    category: string;
                    canonical_form?: string | null;
                    synonyms?: string[];
                    priority?: number;
                    is_active?: boolean;
                };
                Update: {
                    token?: string;
                    category?: string;
                    canonical_form?: string | null;
                    synonyms?: string[];
                    priority?: number;
                    is_active?: boolean;
                };
                Relationships: R[];
            };
            audit_logs: {
                Row: {
                    id: string;
                    table_name: string;
                    record_id: string;
                    action: string;
                    old_data: Record<string, unknown> | null;
                    new_data: Record<string, unknown> | null;
                    changed_fields: string[] | null;
                    user_id: string | null;
                    user_role: string | null;
                    ip_address: string | null;
                    user_agent: string | null;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    table_name: string;
                    record_id: string;
                    action: string;
                    old_data?: Record<string, unknown> | null;
                    new_data?: Record<string, unknown> | null;
                    changed_fields?: string[] | null;
                    user_id?: string | null;
                    user_role?: string | null;
                };
                Update: Record<string, unknown>;
                Relationships: R[];
            };
            i18n_terms: {
                Row: {
                    id: string;
                    term_key: string;
                    ko: string | null;
                    en: string | null;
                    vi: string | null;
                    context: string | null;
                    updated_by: string | null;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    term_key: string;
                    ko?: string | null;
                    en?: string | null;
                    vi?: string | null;
                    context?: string | null;
                    updated_by?: string | null;
                };
                Update: {
                    term_key?: string;
                    ko?: string | null;
                    en?: string | null;
                    vi?: string | null;
                    context?: string | null;
                    updated_by?: string | null;
                };
                Relationships: R[];
            };
        };
        Views: Record<string, never>;
        Functions: {
            get_user_role: { Args: Record<string, never>; Returns: string };
            is_active_user: { Args: Record<string, never>; Returns: boolean };
        };
        Enums: Record<string, never>;
    };
};
