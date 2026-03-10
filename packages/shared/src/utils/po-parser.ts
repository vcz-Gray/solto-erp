/**
 * PO 템플릿 기반 파싱 엔진
 * Excel/CSV 파일을 POParseTemplate의 field_mapping에 따라 파싱
 */
import type { FieldMapping, SpecialRules } from '../types/po';

export interface ParsedPOLine {
    line_number: number;
    raw_description: string | null;
    raw_color: string | null;
    raw_quantity: string | null;
    raw_unit_price: string | null;
    raw_unit: string | null;
    raw_delivery_date: string | null;
    raw_destination: string | null;
    raw_item_code: string | null;
    parsed_description: string | null;
    parsed_color: string | null;
    parsed_quantity: number | null;
    parsed_unit_price: number | null;
    parsed_unit: string | null;
    parsed_delivery_date: string | null;
    parsed_destination: string | null;
    parsed_item_code: string | null;
}

export interface ParseResult {
    po_number: string | null;
    lines: ParsedPOLine[];
    total_lines: number;
    total_quantity: number;
    confidence: number;
    errors: string[];
}

/**
 * 2D 배열(시트 데이터)을 템플릿 매핑에 따라 파싱
 * @param sheetData - 2D 배열 (행 x 열)
 * @param fieldMapping - 필드→컬럼 매핑
 * @param dataStartRow - 데이터 시작 행 (1-based)
 * @param headerRow - 헤더 행 (1-based)
 * @param specialRules - 특수 규칙
 */
export function parseSheetWithTemplate(
    sheetData: (string | number | null)[][],
    fieldMapping: FieldMapping,
    dataStartRow: number,
    headerRow: number,
    specialRules?: SpecialRules,
): ParseResult {
    const errors: string[] = [];
    const lines: ParsedPOLine[] = [];

    if (!sheetData || sheetData.length === 0) {
        return {
            po_number: null,
            lines: [],
            total_lines: 0,
            total_quantity: 0,
            confidence: 0,
            errors: ['빈 시트'],
        };
    }

    // PO 번호 추출 (특정 셀에서)
    let poNumber: string | null = null;
    if (fieldMapping.po_number) {
        const col = resolveColumn(fieldMapping.po_number.column);
        const row = (fieldMapping.po_number.row || 1) - 1;
        if (row >= 0 && row < sheetData.length) {
            poNumber = cellToString(sheetData[row]?.[col]);
        }
    }

    // 종료 조건
    const emptyRowLimit = specialRules?.end_condition?.empty_rows || 3;
    let consecutiveEmpty = 0;

    // 데이터 행 순회
    const startIdx = dataStartRow - 1; // 0-based
    let lineNum = 0;

    for (let i = startIdx; i < sheetData.length; i++) {
        const row = sheetData[i];
        if (!row) continue;

        // 빈 행 체크
        const hasData = row.some((cell) => cell != null && String(cell).trim() !== '');
        if (!hasData) {
            consecutiveEmpty++;
            if (consecutiveEmpty >= emptyRowLimit) break;
            continue;
        }
        consecutiveEmpty = 0;
        lineNum++;

        const rawDesc = extractField(row, fieldMapping.description);
        const rawColor = extractField(row, fieldMapping.color);
        const rawQty = extractField(row, fieldMapping.quantity);
        const rawPrice = extractField(row, fieldMapping.unit_price);
        const rawUnit = extractField(row, fieldMapping.unit);
        const rawDate = extractField(row, fieldMapping.delivery_date);
        const rawDest = extractField(row, fieldMapping.destination);
        const rawCode = extractField(row, fieldMapping.item_code);

        const parsedQty = parseNumber(rawQty);
        const parsedPrice = parseNumber(rawPrice);

        lines.push({
            line_number: lineNum,
            raw_description: rawDesc,
            raw_color: rawColor,
            raw_quantity: rawQty,
            raw_unit_price: rawPrice,
            raw_unit: rawUnit,
            raw_delivery_date: rawDate,
            raw_destination: rawDest,
            raw_item_code: rawCode,
            parsed_description: rawDesc?.trim() || null,
            parsed_color: rawColor?.trim() || null,
            parsed_quantity: parsedQty,
            parsed_unit_price: parsedPrice,
            parsed_unit: rawUnit?.trim()?.toUpperCase() || null,
            parsed_delivery_date: parseDate(rawDate),
            parsed_destination: rawDest?.trim() || null,
            parsed_item_code: rawCode?.trim() || null,
        });
    }

    // 신뢰도 계산
    let validFields = 0;
    let totalFields = 0;
    for (const line of lines) {
        totalFields += 4; // description, color, quantity, unit_price
        if (line.parsed_description) validFields++;
        if (line.parsed_color) validFields++;
        if (line.parsed_quantity != null) validFields++;
        if (line.parsed_unit_price != null) validFields++;
    }
    const confidence = totalFields > 0 ? Math.round((validFields / totalFields) * 100) : 0;

    const totalQty = lines.reduce((sum, l) => sum + (l.parsed_quantity || 0), 0);

    return {
        po_number: poNumber,
        lines,
        total_lines: lines.length,
        total_quantity: totalQty,
        confidence,
        errors,
    };
}

/** 컬럼 참조를 인덱스로 변환 (A→0, B→1, ... 또는 숫자 그대로) */
function resolveColumn(col: number | string): number {
    if (typeof col === 'number') return col;
    // 엑셀 컬럼 문자 → 인덱스 (A=0, B=1, ...)
    const upper = col.toUpperCase();
    let idx = 0;
    for (let i = 0; i < upper.length; i++) {
        idx = idx * 26 + (upper.charCodeAt(i) - 64);
    }
    return idx - 1;
}

/** 필드 매핑에서 셀 값 추출 */
function extractField(
    row: (string | number | null)[],
    mapping?: { column: number | string; row?: number },
): string | null {
    if (!mapping) return null;
    const col = resolveColumn(mapping.column);
    if (col < 0 || col >= row.length) return null;
    return cellToString(row[col]);
}

/** 셀 값을 문자열로 변환 */
function cellToString(cell: string | number | null | undefined): string | null {
    if (cell == null) return null;
    const s = String(cell).trim();
    return s || null;
}

/** 문자열을 숫자로 파싱 (콤마 제거 등) */
function parseNumber(s: string | null): number | null {
    if (!s) return null;
    const cleaned = s.replace(/[,\s]/g, '');
    const n = Number(cleaned);
    return isNaN(n) ? null : n;
}

/** 날짜 문자열 파싱 → YYYY-MM-DD */
function parseDate(s: string | null): string | null {
    if (!s) return null;
    const trimmed = s.trim();

    // YYYY-MM-DD or YYYY/MM/DD
    const isoMatch = trimmed.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (isoMatch) {
        return `${isoMatch[1]}-${isoMatch[2]!.padStart(2, '0')}-${isoMatch[3]!.padStart(2, '0')}`;
    }

    // MM/DD/YYYY
    const usMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
    if (usMatch) {
        return `${usMatch[3]}-${usMatch[1]!.padStart(2, '0')}-${usMatch[2]!.padStart(2, '0')}`;
    }

    // Excel serial date number
    const num = Number(trimmed);
    if (!isNaN(num) && num > 30000 && num < 60000) {
        const date = new Date((num - 25569) * 86400 * 1000);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0] || null;
        }
    }

    return null;
}
