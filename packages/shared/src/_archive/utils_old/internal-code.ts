// internal_code 자동 생성: {BRAND}-{TYPE_ABBR}-{SEQ}

import type { Brand, ProductType } from '../types/master-data';

const TYPE_ABBR: Record<ProductType, string> = {
    SIGNATURE: 'SIG',
    PRINT: 'PRT',
    SOLID: 'SLD',
    METALLIC: 'MTL',
    FLOATER: 'FLT',
    SAFFIANO: 'SAF',
};

export function generateInternalCode(
    brand: Brand,
    productType: ProductType,
    sequence: number,
): string {
    const abbr = TYPE_ABBR[productType];
    const seq = String(sequence).padStart(4, '0');
    return `${brand}-${abbr}-${seq}`;
}

export function parseInternalCode(code: string): {
    brand: string;
    typeAbbr: string;
    sequence: number;
} | null {
    const match = code.match(/^(MK|COACH|KS)-(SIG|PRT|SLD|MTL|FLT|SAF)-(\d{4})$/);
    if (!match) return null;
    return { brand: match[1]!, typeAbbr: match[2]!, sequence: parseInt(match[3]!, 10) };
}
