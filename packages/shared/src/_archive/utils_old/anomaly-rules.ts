// SPEC-10 Task 6: 이상 데이터 규칙 엔진
export interface AnomalyRule {
    id: string;
    name: string;
    description: string;
    category: 'QUANTITY' | 'PRICE' | 'DELIVERY' | 'DUPLICATE' | 'DESCRIPTION' | 'INVENTORY';
    severity: 'HIGH' | 'MEDIUM' | 'LOW';
    check: (data: Record<string, unknown>) => AnomalyResult | null;
}

export interface AnomalyResult {
    rule_id: string;
    rule_name: string;
    severity: string;
    message: string;
    entity_type: string;
    entity_id: string;
    details: Record<string, unknown>;
}

export const ANOMALY_RULES: AnomalyRule[] = [
    {
        id: 'QTY_EXTREME_HIGH',
        name: '수량 이상 (과다)',
        description: '수량 > 10,000',
        category: 'QUANTITY',
        severity: 'HIGH',
        check: (d) => {
            const qty = Number(d.quantity) || 0;
            if (qty > 10000)
                return {
                    rule_id: 'QTY_EXTREME_HIGH',
                    rule_name: '수량 이상 (과다)',
                    severity: 'HIGH',
                    message: `수량 ${qty}이(가) 10,000을 초과합니다`,
                    entity_type: (d.entity_type as string) || 'order_line',
                    entity_id: (d.id as string) || '',
                    details: { quantity: qty, threshold: 10000 },
                };
            return null;
        },
    },
    {
        id: 'QTY_ZERO',
        name: '수량 이상 (0)',
        description: '수량 = 0',
        category: 'QUANTITY',
        severity: 'MEDIUM',
        check: (d) => {
            const qty = Number(d.quantity) || 0;
            if (qty === 0 && d.status !== 'CANCELLED')
                return {
                    rule_id: 'QTY_ZERO',
                    rule_name: '수량 이상 (0)',
                    severity: 'MEDIUM',
                    message: '수량이 0입니다',
                    entity_type: (d.entity_type as string) || 'order_line',
                    entity_id: (d.id as string) || '',
                    details: { quantity: 0 },
                };
            return null;
        },
    },
    {
        id: 'PRICE_DEVIATION',
        name: '단가 이상 (편차)',
        description: '이전 단가 대비 ±10%',
        category: 'PRICE',
        severity: 'HIGH',
        check: (d) => {
            const current = Number(d.selling_price) || 0;
            const previous = Number(d.previous_selling_price) || 0;
            if (previous > 0 && current > 0) {
                const deviation = Math.abs((current - previous) / previous);
                if (deviation > 0.1)
                    return {
                        rule_id: 'PRICE_DEVIATION',
                        rule_name: '단가 이상 (편차)',
                        severity: 'HIGH',
                        message: `단가 변동 ${(deviation * 100).toFixed(1)}% (${previous} → ${current})`,
                        entity_type: 'order_line',
                        entity_id: (d.id as string) || '',
                        details: { current, previous, deviation: (deviation * 100).toFixed(1) },
                    };
            }
            return null;
        },
    },
    {
        id: 'NEGATIVE_MARGIN',
        name: '역마진',
        description: 'Buying > Selling',
        category: 'PRICE',
        severity: 'HIGH',
        check: (d) => {
            const buying = Number(d.buying_price) || 0;
            const selling = Number(d.selling_price) || 0;
            if (buying > 0 && selling > 0 && buying > selling)
                return {
                    rule_id: 'NEGATIVE_MARGIN',
                    rule_name: '역마진',
                    severity: 'HIGH',
                    message: `Buying(${buying}) > Selling(${selling}) 역마진 발생`,
                    entity_type: 'order_line',
                    entity_id: (d.id as string) || '',
                    details: { buying, selling, margin: selling - buying },
                };
            return null;
        },
    },
    {
        id: 'DELIVERY_TOO_SOON',
        name: '납기 이상 (촉박)',
        description: '납기 < PO발행일+14일',
        category: 'DELIVERY',
        severity: 'MEDIUM',
        check: (d) => {
            const delivery = d.supplier_requested_etd as string;
            const poDate = (d.po_date as string) || (d.created_at as string);
            if (delivery && poDate) {
                const diff =
                    (new Date(delivery).getTime() - new Date(poDate).getTime()) /
                    (1000 * 60 * 60 * 24);
                if (diff < 14)
                    return {
                        rule_id: 'DELIVERY_TOO_SOON',
                        rule_name: '납기 이상 (촉박)',
                        severity: 'MEDIUM',
                        message: `납기까지 ${Math.round(diff)}일 (14일 미만)`,
                        entity_type: 'order_line',
                        entity_id: (d.id as string) || '',
                        details: {
                            delivery_date: delivery,
                            po_date: poDate,
                            days: Math.round(diff),
                        },
                    };
            }
            return null;
        },
    },
    {
        id: 'DUPLICATE_PO',
        name: '중복 PO',
        description: '동일 PO번호 중복',
        category: 'DUPLICATE',
        severity: 'MEDIUM',
        check: (d) => {
            if (d.is_duplicate)
                return {
                    rule_id: 'DUPLICATE_PO',
                    rule_name: '중복 PO',
                    severity: 'MEDIUM',
                    message: `PO번호 ${d.po_number} 중복 감지`,
                    entity_type: 'purchase_order',
                    entity_id: (d.id as string) || '',
                    details: { po_number: d.po_number, duplicate_count: d.duplicate_count },
                };
            return null;
        },
    },
    {
        id: 'DESC_UNMATCHED',
        name: 'Description 미매칭',
        description: '제품/칼라 미매칭',
        category: 'DESCRIPTION',
        severity: 'LOW',
        check: (d) => {
            if (!d.product_id && d.raw_description)
                return {
                    rule_id: 'DESC_UNMATCHED',
                    rule_name: 'Description 미매칭',
                    severity: 'LOW',
                    message: `"${(d.raw_description as string).slice(0, 50)}" 제품 미매칭`,
                    entity_type: 'po_parse_line',
                    entity_id: (d.id as string) || '',
                    details: { raw_description: d.raw_description },
                };
            return null;
        },
    },
];

export function runAnomalyCheck(data: Record<string, unknown>[]): AnomalyResult[] {
    const results: AnomalyResult[] = [];
    for (const item of data) {
        for (const rule of ANOMALY_RULES) {
            const result = rule.check(item);
            if (result) results.push(result);
        }
    }
    return results;
}
