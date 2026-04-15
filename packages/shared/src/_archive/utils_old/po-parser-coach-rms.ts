/**
 * SPEC-02 Task 7.1: Coach RMS RMPO-Confirm PO 53열 파싱 템플릿
 * T코드/P코드/SAP Vendor# 기반 자동 매칭 로직
 */

export interface CoachRMSRow {
    rms_po_number: string;
    t_code: string;
    p_code: string;
    sap_vendor: string;
    style_number: string;
    color_code: string;
    color_name: string;
    material_description: string;
    quantity: number;
    unit: string;
    unit_price: number;
    currency: string;
    delivery_date: string;
    factory_name: string;
    destination: string;
    season: string;
    division: string;
}

export interface CoachRMSParseResult {
    rows: CoachRMSRow[];
    errors: string[];
    totalRows: number;
    parsedRows: number;
}

/** Coach RMS 53열 컬럼 매핑 (0-indexed) */
const COLUMN_MAP = {
    rms_po_number: 0,
    t_code: 3,
    p_code: 4,
    sap_vendor: 6,
    style_number: 10,
    color_code: 12,
    color_name: 13,
    material_description: 15,
    quantity: 25,
    unit: 26,
    unit_price: 28,
    currency: 29,
    delivery_date: 35,
    factory_name: 40,
    destination: 45,
    season: 48,
    division: 50,
} as const;

function parseExcelDate(value: unknown): string {
    if (!value) return '';
    if (typeof value === 'number') {
        const date = new Date((value - 25569) * 86400 * 1000);
        return date.toISOString().split('T')[0] || '';
    }
    return String(value);
}

/**
 * Coach RMS 53열 Excel 데이터를 파싱
 * @param sheetData - xlsx sheet_to_json(header:1) 결과
 * @param headerRow - 헤더 행 번호 (0-indexed, 기본 0)
 * @param dataStartRow - 데이터 시작 행 (0-indexed, 기본 1)
 */
export function parseCoachRMS(
    sheetData: (string | number | null)[][],
    headerRow = 0,
    dataStartRow = 1,
): CoachRMSParseResult {
    const errors: string[] = [];
    const rows: CoachRMSRow[] = [];

    if (!sheetData || sheetData.length <= dataStartRow) {
        return { rows: [], errors: ['데이터가 없습니다'], totalRows: 0, parsedRows: 0 };
    }

    // 헤더 검증: 53열 이상인지 확인
    const header = sheetData[headerRow];
    if (!header || header.length < 50) {
        errors.push(`헤더 열 수 부족: ${header?.length || 0}열 (최소 50열 필요)`);
    }

    const totalRows = sheetData.length - dataStartRow;

    for (let i = dataStartRow; i < sheetData.length; i++) {
        const row = sheetData[i];
        if (!row) continue;

        // 빈 행 스킵
        const poNum = row[COLUMN_MAP.rms_po_number];
        if (!poNum || String(poNum).trim() === '') continue;

        try {
            const qty = Number(row[COLUMN_MAP.quantity]) || 0;
            const price = Number(row[COLUMN_MAP.unit_price]) || 0;

            if (qty <= 0) {
                errors.push(`행 ${i + 1}: 수량이 0 이하`);
                continue;
            }

            rows.push({
                rms_po_number: String(poNum).trim(),
                t_code: String(row[COLUMN_MAP.t_code] || '').trim(),
                p_code: String(row[COLUMN_MAP.p_code] || '').trim(),
                sap_vendor: String(row[COLUMN_MAP.sap_vendor] || '').trim(),
                style_number: String(row[COLUMN_MAP.style_number] || '').trim(),
                color_code: String(row[COLUMN_MAP.color_code] || '').trim(),
                color_name: String(row[COLUMN_MAP.color_name] || '').trim(),
                material_description: String(row[COLUMN_MAP.material_description] || '').trim(),
                quantity: qty,
                unit: String(row[COLUMN_MAP.unit] || 'YD').trim(),
                unit_price: price,
                currency: String(row[COLUMN_MAP.currency] || 'USD').trim(),
                delivery_date: parseExcelDate(row[COLUMN_MAP.delivery_date]),
                factory_name: String(row[COLUMN_MAP.factory_name] || '').trim(),
                destination: String(row[COLUMN_MAP.destination] || '').trim(),
                season: String(row[COLUMN_MAP.season] || '').trim(),
                division: String(row[COLUMN_MAP.division] || '').trim(),
            });
        } catch {
            errors.push(`행 ${i + 1}: 파싱 오류`);
        }
    }

    return { rows, errors, totalRows, parsedRows: rows.length };
}

/**
 * T코드/P코드 기반 자동 매칭
 * T코드 → 제품 매칭, P코드 → 칼라 매칭
 */
export function matchByTCodePCode(
    tCode: string,
    pCode: string,
    productMap: Map<string, string>,
    colorMap: Map<string, string>,
): { productId: string | null; colorId: string | null; confidence: number } {
    let productId: string | null = null;
    let colorId: string | null = null;
    let confidence = 0;

    if (tCode && productMap.has(tCode)) {
        productId = productMap.get(tCode) || null;
        confidence += 0.5;
    }

    if (pCode && colorMap.has(pCode)) {
        colorId = colorMap.get(pCode) || null;
        confidence += 0.5;
    }

    return { productId, colorId, confidence };
}
