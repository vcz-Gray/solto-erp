// 파생 필드 계산 유틸리티 (DB GENERATED 컬럼과 동일 로직, 클라이언트 미리보기용)

export function calcOpenQuantity(quantity: number, shippedQuantity: number): number {
    return quantity - shippedQuantity;
}

export function calcSellingTotal(quantity: number, sellingPrice: number | null): number | null {
    if (sellingPrice == null) return null;
    return Math.round(quantity * sellingPrice * 100) / 100;
}

export function calcBuyingTotal(quantity: number, buyingPrice: number | null): number | null {
    if (buyingPrice == null) return null;
    return Math.round(quantity * buyingPrice * 100) / 100;
}

export function calcMargin(sellingPrice: number | null, buyingPrice: number | null): number | null {
    if (sellingPrice == null || buyingPrice == null) return null;
    return Math.round((sellingPrice - buyingPrice) * 10000) / 10000;
}
