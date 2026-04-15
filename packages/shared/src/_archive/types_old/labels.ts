// 라벨 확장 타입 — Submission form, 오타 검출

export interface SubmissionFormData {
    item_name: string;
    color_name: string;
    t_code: string | null;
    fabric_info: string;
    supplier_name: string;
    quantity: number;
    fields: Record<string, string>;
}

export interface TypoCheckResult {
    typos: TypoItem[];
    status: 'CLEAN' | 'WARNING' | 'ERROR';
}

export interface TypoItem {
    original: string;
    suggested: string;
    type: 'SPELLING' | 'CODE_MISMATCH' | 'MISSING';
    field: string;
}

export interface LabelFieldMap {
    item_name: string;
    color_name: string;
    po_number: string | null;
    from_company: string | null;
    to_company: string | null;
    [key: string]: string | null;
}

export interface MasterDataMap {
    products: Array<{ id: string; canonical_name: string }>;
    colors: Array<{ id: string; canonical_name: string }>;
    suppliers: Array<{ id: string; name: string }>;
}
