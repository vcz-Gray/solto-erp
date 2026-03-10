// SPEC-13 Task 3: 공장 오더 자동 배분 규칙 엔진

export interface AllocationInput {
    order_line_id: string;
    product_name: string;
    quantity: number;
    delivery_days: number; // PO 발행일로부터 납기까지 일수
    product_type: string; // SIGNATURE, PRINT, PLAIN 등
    is_3rd_party: boolean; // 3자가공 여부
}

export interface AllocationResult {
    order_line_id: string;
    recommended_factory: string; // factory code
    factory_name: string;
    reason: string;
    confidence: number; // 0-100
}

// 공장 코드 매핑
const FACTORIES = {
    YUSUNG: { code: 'YUSUNG', name: '유성', types: ['SIGNATURE', 'PLAIN'] },
    C1: { code: 'C1', name: 'C1', types: ['SIGNATURE', 'PLAIN'] },
    VIETNAM: { code: 'VIETNAM', name: '베트남', types: ['PRINT', 'PLAIN', 'SIGNATURE'] },
    CNS: { code: 'CNS', name: 'CNS', types: ['3RD_PARTY'] },
} as const;

export function allocateFactory(input: AllocationInput): AllocationResult {
    const { order_line_id, product_type, quantity, delivery_days, is_3rd_party } = input;

    // Rule 1: 3자가공 → CNS
    if (is_3rd_party) {
        return {
            order_line_id,
            recommended_factory: FACTORIES.CNS.code,
            factory_name: FACTORIES.CNS.name,
            reason: '3자가공 → CNS',
            confidence: 95,
        };
    }

    // Rule 2: 시그니처 → 유성 or C1
    if (product_type === 'SIGNATURE') {
        // 대량이면 유성, 소량이면 C1
        if (quantity > 3000) {
            return {
                order_line_id,
                recommended_factory: FACTORIES.YUSUNG.code,
                factory_name: FACTORIES.YUSUNG.name,
                reason: '시그니처 대량(>3,000) → 유성',
                confidence: 85,
            };
        }
        return {
            order_line_id,
            recommended_factory: FACTORIES.C1.code,
            factory_name: FACTORIES.C1.name,
            reason: '시그니처 소량 → C1',
            confidence: 80,
        };
    }

    // Rule 3: 프린트 → 베트남
    if (product_type === 'PRINT') {
        return {
            order_line_id,
            recommended_factory: FACTORIES.VIETNAM.code,
            factory_name: FACTORIES.VIETNAM.name,
            reason: '프린트 → 베트남',
            confidence: 90,
        };
    }

    // Rule 4: 대량(>5,000야드) → 베트남
    if (quantity > 5000) {
        return {
            order_line_id,
            recommended_factory: FACTORIES.VIETNAM.code,
            factory_name: FACTORIES.VIETNAM.name,
            reason: '대량(>5,000) → 베트남',
            confidence: 80,
        };
    }

    // Rule 5: 긴급(납기 <14일) → 가용 공장 (유성 우선)
    if (delivery_days < 14) {
        return {
            order_line_id,
            recommended_factory: FACTORIES.YUSUNG.code,
            factory_name: FACTORIES.YUSUNG.name,
            reason: '긴급(납기 <14일) → 유성 (가용 공장)',
            confidence: 70,
        };
    }

    // Default: 유성
    return {
        order_line_id,
        recommended_factory: FACTORIES.YUSUNG.code,
        factory_name: FACTORIES.YUSUNG.name,
        reason: '기본 배분 → 유성',
        confidence: 60,
    };
}

export function allocateMultiple(inputs: AllocationInput[]): AllocationResult[] {
    return inputs.map(allocateFactory);
}
