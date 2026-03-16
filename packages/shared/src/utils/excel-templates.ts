/**
 * 엑셀 내보내기 유틸 — 팀별 양식 템플릿 기반
 * SheetJS(xlsx) 사용
 */
import * as XLSX from 'xlsx';

export interface ExcelColumn {
    key: string;
    header: string;
    width: number;
    format?: 'number' | 'currency' | 'percent' | 'date' | 'text';
}

export interface ExcelTemplate {
    columns: ExcelColumn[];
    sheetName: string;
    includeSum?: boolean;
    sumColumns?: string[];
}

// --- 14개 템플릿 정의 ---

const TEMPLATES: Record<string, ExcelTemplate> = {
    TRANSACTION_STATEMENT: {
        sheetName: '거래명세표',
        columns: [
            { key: 'line_number', header: '번호', width: 8, format: 'number' },
            { key: 'item_name', header: '아이템명', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'roll_count', header: '롤수', width: 8, format: 'number' },
            { key: 'meters', header: '미터', width: 10, format: 'number' },
            { key: 'unit_price', header: '단가', width: 12, format: 'currency' },
            { key: 'amount', header: '금액', width: 15, format: 'currency' },
        ],
        includeSum: true,
        sumColumns: ['quantity', 'roll_count', 'meters', 'amount'],
    },
    REORDER_LIST: {
        sheetName: '발주필요리스트',
        columns: [
            { key: 'product_name', header: '아이템명', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'order_quantity', header: '필요수량', width: 12, format: 'number' },
            { key: 'current_stock', header: '현재재고', width: 12, format: 'number' },
            { key: 'shortage', header: '부족수량', width: 12, format: 'number' },
            { key: 'recommended_order_qty', header: '추천발주량', width: 12, format: 'number' },
            { key: 'moq', header: 'MOQ', width: 10, format: 'number' },
            { key: 'lead_time_days', header: '리드타임(일)', width: 12, format: 'number' },
        ],
        includeSum: true,
        sumColumns: ['order_quantity', 'shortage', 'recommended_order_qty'],
    },
    ORDER_SUMMARY: {
        sheetName: '오더정리파일',
        columns: [
            { key: 'po_number', header: 'PO#', width: 18 },
            { key: 'item_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'unit_price', header: '단가', width: 12, format: 'currency' },
            { key: 'amount', header: '금액', width: 15, format: 'currency' },
            { key: 'delivery_date', header: '납기', width: 12, format: 'date' },
            { key: 'status', header: '상태', width: 12 },
        ],
        includeSum: true,
        sumColumns: ['quantity', 'amount'],
    },
    SUBMISSION_FORM: {
        sheetName: 'Submission Form',
        columns: [
            { key: 'item_name', header: 'Item Name', width: 25 },
            { key: 'color_name', header: 'Color', width: 15 },
            { key: 't_code', header: 'T-Code', width: 12 },
            { key: 'fabric_info', header: 'Fabric Info', width: 20 },
            { key: 'supplier_name', header: 'Supplier', width: 20 },
            { key: 'quantity', header: 'Quantity', width: 10, format: 'number' },
        ],
    },
    BOOKING_DETAIL: {
        sheetName: '부킹디테일',
        columns: [
            { key: 'etd', header: '출고예정일', width: 12, format: 'date' },
            { key: 'item_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'roll_count', header: '롤수', width: 8, format: 'number' },
            { key: 'weight_kg', header: '무게(kg)', width: 10, format: 'number' },
            { key: 'destination', header: '도착지', width: 15 },
            { key: 'ship_method', header: '운송방법', width: 12 },
        ],
        includeSum: true,
        sumColumns: ['quantity', 'roll_count', 'weight_kg'],
    },
    TRANSFER_QUANTITY: {
        sheetName: '전사지수량정리',
        columns: [
            { key: 'roll_number', header: '전사지코드', width: 15 },
            { key: 'product_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'needed_qty', header: '필요수량', width: 12, format: 'number' },
            { key: 'current_stock', header: '현재재고', width: 12, format: 'number' },
            { key: 'shortage', header: '부족수량', width: 12, format: 'number' },
        ],
        includeSum: true,
        sumColumns: ['needed_qty', 'current_stock', 'shortage'],
    },
    PSD_RESULT: {
        sheetName: 'PSD추출결과',
        columns: [
            { key: 'product_name', header: '아이템명', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'plate_count', header: '도수', width: 10, format: 'number' },
            { key: 'separation_count', header: '분판수', width: 10, format: 'number' },
            { key: 'extracted_at', header: '추출일시', width: 18, format: 'date' },
        ],
    },
    ECV_DATA: {
        sheetName: 'ECV데이터',
        columns: [
            { key: 'item_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'unit_price', header: '단가', width: 12, format: 'currency' },
            { key: 'delivery_date', header: '납기', width: 12, format: 'date' },
        ],
    },
    SHIPMENT_LIST: {
        sheetName: '출고예정리스트',
        columns: [
            { key: 'product_name', header: '아이템명', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'order_quantity', header: '오더수량', width: 12, format: 'number' },
            { key: 'open_quantity', header: '미출고', width: 12, format: 'number' },
            { key: 'etd', header: 'ETD', width: 12, format: 'date' },
            { key: 'factory_name', header: '공장명', width: 15 },
            { key: 'deadline_status', header: '납기상태', width: 12 },
        ],
        includeSum: true,
        sumColumns: ['order_quantity', 'open_quantity'],
    },
    BS_BY_SUPPLIER: {
        sheetName: '업체별B&S',
        columns: [
            { key: 'invoice_number', header: '인보이스#', width: 18 },
            { key: 'product_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'buying_unit_price', header: '매입단가', width: 12, format: 'currency' },
            { key: 'buying_amount', header: '매입금액', width: 15, format: 'currency' },
            { key: 'selling_unit_price', header: '매출단가', width: 12, format: 'currency' },
            { key: 'selling_amount', header: '매출금액', width: 15, format: 'currency' },
            { key: 'margin', header: '마진', width: 12, format: 'currency' },
        ],
        includeSum: true,
        sumColumns: ['buying_amount', 'selling_amount', 'margin'],
    },
    SAMPLE_USAGE: {
        sheetName: '용도별사용량',
        columns: [
            { key: 'usage_type', header: '용도', width: 12 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'usage_meters', header: '사용미터', width: 12, format: 'number' },
            { key: 'remaining_stock', header: '잔여재고', width: 12, format: 'number' },
            { key: 'season_code', header: '시즌', width: 10 },
        ],
        includeSum: true,
        sumColumns: ['usage_meters'],
    },
    PACKING_LIST: {
        sheetName: '패킹리스트',
        columns: [
            { key: 'roll_number', header: '롤번호', width: 15 },
            { key: 'item_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'meters', header: '미터수', width: 12, format: 'number' },
            { key: 'weight_kg', header: '무게(kg)', width: 10, format: 'number' },
        ],
        includeSum: true,
        sumColumns: ['meters', 'weight_kg'],
    },
    VN_INVOICE: {
        sheetName: 'VN인보이스',
        columns: [
            { key: 'invoice_number', header: '인보이스#', width: 18 },
            { key: 'supplier_name', header: 'SP명', width: 20 },
            { key: 'product_name', header: '아이템', width: 25 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'unit_price', header: '단가', width: 12, format: 'currency' },
            { key: 'amount', header: '금액', width: 15, format: 'currency' },
        ],
        includeSum: true,
        sumColumns: ['quantity', 'amount'],
    },
    WEEKLY_INVOICE: {
        sheetName: '위클리인보이스',
        columns: [
            { key: 'invoice_number', header: '인보이스#', width: 18 },
            { key: 'supplier_name', header: 'SP명', width: 20 },
            { key: 'product_name', header: '아이템', width: 25 },
            { key: 'color_name', header: '칼라', width: 15 },
            { key: 'quantity', header: '수량', width: 10, format: 'number' },
            { key: 'unit_price', header: '단가', width: 12, format: 'currency' },
            { key: 'amount', header: '금액', width: 15, format: 'currency' },
        ],
        includeSum: true,
        sumColumns: ['quantity', 'amount'],
    },
};

/** 템플릿 기반 엑셀 Blob 생성 */
export function exportToExcelWithTemplate(
    data: Record<string, unknown>[],
    templateId: string,
    filename: string,
): Blob {
    const template = TEMPLATES[templateId];
    if (!template) throw new Error(`Unknown template: ${templateId}`);

    const wb = XLSX.utils.book_new();
    const headers = template.columns.map((c) => c.header);
    const rows = data.map((row) =>
        template.columns.map((col) => {
            const val = row[col.key];
            if (val === null || val === undefined) return '';
            return val;
        }),
    );

    // 합계행
    if (template.includeSum && template.sumColumns && data.length > 0) {
        const sumRow = template.columns.map((col) => {
            if (template.sumColumns?.includes(col.key)) {
                return data.reduce((sum, row) => {
                    const v = row[col.key];
                    return sum + (typeof v === 'number' ? v : 0);
                }, 0);
            }
            return col === template.columns[0] ? '합계' : '';
        });
        rows.push(sumRow);
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

    // 열 너비
    ws['!cols'] = template.columns.map((c) => ({ wch: c.width }));

    XLSX.utils.book_append_sheet(wb, ws, template.sheetName);
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Blob([buf], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
}

/** 다운로드 트리거 (브라우저 전용) */
export function downloadExcelBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

export { TEMPLATES as EXCEL_TEMPLATES };
