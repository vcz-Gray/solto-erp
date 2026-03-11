// 마스터 데이터 타입 정의

export type Brand = 'MK' | 'COACH' | 'KS';
export type ProductType = 'SIGNATURE' | 'PRINT' | 'SOLID' | 'METALLIC' | 'FLOATER' | 'SAFFIANO';
export type UnitType = 'M' | 'YD' | 'KG';
export type ActiveStatus = 'ACTIVE' | 'INACTIVE';
export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DEVELOPING';
export type SeasonType = 'Spring' | 'Fall' | 'Trans' | 'Resort' | 'Holiday';
export type SeasonStatus = 'ACTIVE' | 'CLOSED';
export type FactoryType = '원단' | '전사지' | '가공';
export type POFormat = 'PDF' | 'XLS' | 'XLSX' | 'EMAIL' | 'IMG';

export interface Product {
    id: string;
    internal_code: string;
    canonical_name: string;
    brand: Brand;
    product_type: ProductType;
    thickness_mm: number | null;
    width_cm: number | null;
    backing_type: string | null;
    is_double_sided: boolean;
    coach_t_code: string | null;
    moq: number | null;
    unit: UnitType;
    status: ProductStatus;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface ProductAlias {
    id: string;
    product_id: string;
    supplier_id: string | null;
    alias_name: string;
    confidence: number | null;
    verified: boolean | null;
    verified_by: string | null;
    verified_at: string | null;
    created_at: string | null;
}

export interface Color {
    id: string;
    canonical_name: string;
    p_code: string | null;
    hex_code: string | null;
    brand: Brand;
    status: ActiveStatus;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface ColorAlias {
    id: string;
    color_id: string;
    supplier_id: string | null;
    alias_name: string;
    confidence: number;
    verified: boolean;
    verified_by: string | null;
    verified_at: string | null;
    created_at: string;
}

export interface Supplier {
    id: string;
    name: string;
    short_name: string;
    country: string | null;
    region: string | null;
    brand_domain: string[] | null;
    po_format: string | null;
    payment_terms: string | null;
    contact_email: string | null;
    contact_name: string | null;
    sap_vendor_no: string | null;
    group_id: string | null;
    status: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface Factory {
    id: string;
    name: string;
    location: string | null;
    country: string | null;
    factory_type: FactoryType | null;
    capacity_monthly: number | null;
    specialties: string[] | null;
    status: ActiveStatus;
    created_at: string;
    updated_at: string;
}

export interface Season {
    id: string;
    code: string;
    brand: string;
    year: number;
    season_type: string;
    fy_code: string | null;
    status: string | null;
    created_at: string | null;
    updated_at: string | null;
}
