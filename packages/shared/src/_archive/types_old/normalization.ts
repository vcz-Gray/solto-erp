// Description 정규화 엔진 타입 정의

export type TokenCategory =
    | 'BRAND_PREFIX'
    | 'PRODUCT_TYPE'
    | 'QUALITY'
    | 'THICKNESS'
    | 'WIDTH'
    | 'SIDED'
    | 'BACKING'
    | 'PATTERN'
    | 'MODIFIER'
    | 'SEPARATOR';

export interface Token {
    id: string;
    token: string;
    category: TokenCategory;
    canonical_form: string | null;
    synonyms: string[];
    priority: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface TokenSet {
    original: string;
    tokens: string[];
    classified: { token: string; category: TokenCategory }[];
}

export interface NormalizationResult {
    input: string;
    tokenSet: TokenSet;
    matches: NormalizationMatch[];
    bestMatch: NormalizationMatch | null;
    action: 'auto_alias' | 'candidate_list' | 'manual_queue';
}

export interface NormalizationMatch {
    product_id: string;
    product_name: string;
    internal_code: string;
    confidence: number;
}

export interface ConfirmationItem {
    id: string;
    alias_id: string;
    original_description: string;
    matched_product_name: string;
    matched_internal_code: string;
    confidence: number;
    supplier_name: string | null;
    po_number: string | null;
    created_at: string;
}
