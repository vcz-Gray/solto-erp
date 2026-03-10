/**
 * 데일리 리포트 생성 엔진
 * SPEC-08 Task 4.1
 */

export interface DailyReportData {
    report_date: string;
    brand: string;
    sections: ReportSection[];
    summary: string;
}

export interface ReportSection {
    title: string;
    type: 'table' | 'kpi' | 'list';
    data: Record<string, unknown>[];
    columns?: string[];
}

export interface ShipmentSummary {
    total_shipments: number;
    total_quantity: number;
    total_rolls: number;
    total_buying: number;
    total_selling: number;
    by_factory: Array<{ factory_name: string; quantity: number; rolls: number }>;
}

export interface OrderSummary {
    new_po_count: number;
    new_po_quantity: number;
    open_balance_quantity: number;
    deadline_approaching: number;
}

export interface AnomalySummary {
    total_anomalies: number;
    unresolved: number;
    by_type: Array<{ type: string; count: number }>;
}

/** 리포트 섹션 빌드: 당일 출고 현황 */
export function buildShipmentSection(data: ShipmentSummary): ReportSection {
    return {
        title: '당일 출고 현황',
        type: 'kpi',
        data: [
            { label: '출고 건수', value: data.total_shipments },
            { label: '출고 수량', value: `${data.total_quantity.toLocaleString()} YD` },
            { label: '총 롤 수', value: data.total_rolls },
            { label: '매입 합계', value: `$${data.total_buying.toLocaleString()}` },
            { label: '매출 합계', value: `$${data.total_selling.toLocaleString()}` },
        ],
        columns: ['label', 'value'],
    };
}

/** 리포트 섹션 빌드: PO 접수 현황 */
export function buildOrderSection(data: OrderSummary): ReportSection {
    return {
        title: 'PO 접수 현황',
        type: 'kpi',
        data: [
            { label: '신규 PO', value: data.new_po_count },
            { label: '신규 수량', value: `${data.new_po_quantity.toLocaleString()} YD` },
            { label: '미출고 잔량', value: `${data.open_balance_quantity.toLocaleString()} YD` },
            { label: '납기 임박 (D-7)', value: data.deadline_approaching },
        ],
        columns: ['label', 'value'],
    };
}

/** 리포트 섹션 빌드: 이상 데이터 요약 */
export function buildAnomalySection(data: AnomalySummary): ReportSection {
    return {
        title: '이상 데이터 요약',
        type: 'list',
        data: [
            { label: '총 감지 건수', value: data.total_anomalies },
            { label: '미처리 건수', value: data.unresolved },
            ...data.by_type.map((t) => ({ label: t.type, value: t.count })),
        ],
        columns: ['label', 'value'],
    };
}

/** CEO 리포트 섹션 빌드 */
export function buildCEOSection(data: {
    total_buying_krw: number;
    total_selling_krw: number;
    margin_krw: number;
    overdue_count: number;
    overdue_amount_krw: number;
    pending_approvals: number;
}): ReportSection {
    return {
        title: 'CEO 요약',
        type: 'kpi',
        data: [
            { label: '총 매입 (KRW)', value: `₩${data.total_buying_krw.toLocaleString()}` },
            { label: '총 매출 (KRW)', value: `₩${data.total_selling_krw.toLocaleString()}` },
            { label: '마진 (KRW)', value: `₩${data.margin_krw.toLocaleString()}` },
            { label: '연체 건수', value: data.overdue_count },
            { label: '연체 금액 (KRW)', value: `₩${data.overdue_amount_krw.toLocaleString()}` },
            { label: '결재 대기', value: data.pending_approvals },
        ],
        columns: ['label', 'value'],
    };
}

/** 리포트 전체 조합 */
export function buildDailyReport(params: {
    date: string;
    brand: string;
    shipment: ShipmentSummary;
    orders: OrderSummary;
    anomalies: AnomalySummary;
    ceo?: Parameters<typeof buildCEOSection>[0];
}): DailyReportData {
    const sections: ReportSection[] = [
        buildShipmentSection(params.shipment),
        buildOrderSection(params.orders),
        buildAnomalySection(params.anomalies),
    ];

    if (params.ceo) {
        sections.unshift(buildCEOSection(params.ceo));
    }

    const summary = [
        `${params.date} ${params.brand} 데일리 리포트`,
        `출고 ${params.shipment.total_shipments}건 (${params.shipment.total_quantity.toLocaleString()} YD)`,
        `신규 PO ${params.orders.new_po_count}건`,
        `미출고 잔량 ${params.orders.open_balance_quantity.toLocaleString()} YD`,
        params.anomalies.unresolved > 0
            ? `이상 데이터 ${params.anomalies.unresolved}건 미처리`
            : '이상 데이터 없음',
    ].join(' | ');

    return {
        report_date: params.date,
        brand: params.brand,
        sections,
        summary,
    };
}
