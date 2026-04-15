// 도안 이미지 + 테스트 OCR + 리핏 패턴 타입

export type DesignBrand = 'MK' | 'COACH' | 'KS';
export type TestType = 'PHYSICAL' | 'CHEMICAL';
export type TestInstitution = 'SGS' | 'FACTORY';
export type DesignTestResult = 'PASS' | 'FAIL';
export type RepeatStatus = 'ANALYZING' | 'GENERATING' | 'PREVIEW' | 'CONFIRMED' | 'REJECTED';
export type RepeatGenerationType = 'AUTO' | 'OUTSOURCE';

export interface DesignImage {
    id: string;
    file_path: string;
    thumbnail_path: string | null;
    embedding: string | null;
    season_id: string | null;
    product_id: string | null;
    design_code: string | null;
    brand: DesignBrand | null;
    pattern_type: string | null;
    metadata: Record<string, unknown> | null;
    has_repeat_file: boolean;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    deleted_at: string | null;
}

export interface TestResultRecord {
    id: string;
    product_id: string;
    color_id: string | null;
    season_id: string | null;
    test_type: TestType;
    test_institution: TestInstitution;
    factory_id: string | null;
    pdf_path: string;
    ocr_data: Record<string, unknown> | null;
    overall_result: DesignTestResult | null;
    test_date: string | null;
    notes: string | null;
    dev_chart_updated: boolean;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    deleted_at: string | null;
}

export interface TestResultItem {
    id: string;
    test_result_id: string;
    item_name: string;
    measured_value: string | null;
    standard_value: string | null;
    unit: string | null;
    result: DesignTestResult | null;
    sort_order: number | null;
    created_at: string;
}

export interface RepeatPattern {
    id: string;
    design_image_id: string;
    original_file_path: string;
    repeat_file_path: string | null;
    preview_image_path: string | null;
    status: string | null;
    version: number | null;
    generation_type: string | null;
    analysis_result: unknown;
    confirmed_by: string | null;
    confirmed_at: string | null;
    rejection_reason: string | null;
    notes: string | null;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
    deleted_at: string | null;
}

// --- 도안 비교 결과 (요구사항 7) ---

export interface CompareResult {
    diffPercentage: number;
    changedRegions: number;
    overlayDataUrl: string;
    diffDataUrl: string;
}
