import type { ColumnDef } from '@tanstack/react-table';
import type { OrderLineRow } from '@/actions/order-lines';

/** MK 위클리 마스터 32열 컬럼 정의 */
export const mkColumns: ColumnDef<OrderLineRow, unknown>[] = [
    { accessorKey: 'supplier_name', header: '업체명', size: 120 },
    { accessorKey: 'po_number', header: 'PO번호', size: 120 },
    { accessorKey: 'item_code', header: '아이템코드', size: 100 },
    { accessorKey: 'brand', header: '브랜드', size: 60 },
    { accessorKey: 'channel', header: '채널', size: 70 },
    { accessorKey: 'order_type', header: '오더유형', size: 80 },
    { accessorKey: 'division', header: '디비전', size: 80 },
    { accessorKey: 'plan_month', header: '계획월', size: 70 },
    { accessorKey: 'plan_stage', header: '계획단계', size: 80 },
    { accessorKey: 'intro_blanket_details', header: 'Intro/Blanket', size: 100 },
    { accessorKey: 'quantity', header: '수량', size: 70 },
    { accessorKey: 'shipped_quantity', header: '출고수량', size: 80 },
    { accessorKey: 'open_quantity', header: '잔량', size: 70 },
    { accessorKey: 'unit', header: '단위', size: 50 },
    { accessorKey: 'selling_price', header: '판매단가', size: 80 },
    { accessorKey: 'selling_total', header: '판매합계', size: 90 },
    { accessorKey: 'buying_price', header: '매입단가', size: 80 },
    { accessorKey: 'buying_total', header: '매입합계', size: 90 },
    { accessorKey: 'destination', header: '목적지', size: 100 },
    { accessorKey: 'ship_method', header: '선적방법', size: 80 },
    { accessorKey: 'supplier_requested_etd', header: '요청ETD', size: 90 },
    { accessorKey: 'factory_confirmed_etd', header: '확정ETD', size: 90 },
    { accessorKey: 'actual_ship_date', header: '실제선적일', size: 90 },
    { accessorKey: 'invoice_number', header: '인보이스', size: 100 },
    {
        accessorKey: 'pi_sent',
        header: 'PI',
        size: 40,
        cell: ({ getValue }) => (getValue() ? '✓' : ''),
    },
    {
        accessorKey: 'bs_processed',
        header: 'BS',
        size: 40,
        cell: ({ getValue }) => (getValue() ? '✓' : ''),
    },
    { accessorKey: 'dev_status', header: '개발상태', size: 80 },
    { accessorKey: 'physical_test', header: '물성테스트', size: 80 },
    { accessorKey: 'order_priority', header: '우선순위', size: 70 },
    { accessorKey: 'lead_time', header: '리드타임', size: 70 },
    { accessorKey: 'status', header: '상태', size: 80 },
    { accessorKey: 'comments', header: '비고', size: 150 },
];

/** Coach 위클리 마스터 34열 컬럼 정의 (Coach 전용 필드 포함) */
export const coachColumns: ColumnDef<OrderLineRow, unknown>[] = [
    { accessorKey: 'supplier_name', header: '업체명', size: 120 },
    { accessorKey: 'po_number', header: 'PO번호', size: 120 },
    { accessorKey: 'item_code', header: '아이템코드', size: 100 },
    { accessorKey: 'brand', header: '브랜드', size: 60 },
    { accessorKey: 'channel', header: '채널', size: 70 },
    { accessorKey: 'order_type', header: '오더유형', size: 80 },
    { accessorKey: 'division', header: '디비전', size: 80 },
    { accessorKey: 'plan_month', header: '계획월', size: 70 },
    { accessorKey: 'plan_stage', header: '계획단계', size: 80 },
    { accessorKey: 'intro_blanket_details', header: 'Intro/Blanket', size: 100 },
    { accessorKey: 'quantity', header: '수량', size: 70 },
    { accessorKey: 'shipped_quantity', header: '출고수량', size: 80 },
    { accessorKey: 'open_quantity', header: '잔량', size: 70 },
    { accessorKey: 'unit', header: '단위', size: 50 },
    { accessorKey: 'selling_price', header: '판매단가', size: 80 },
    { accessorKey: 'selling_total', header: '판매합계', size: 90 },
    { accessorKey: 'buying_price', header: '매입단가', size: 80 },
    { accessorKey: 'buying_total', header: '매입합계', size: 90 },
    { accessorKey: 'base_price', header: '기본단가', size: 80 },
    { accessorKey: 'tooling_cost', header: '금형비', size: 80 },
    { accessorKey: 'surcharge', header: '할증', size: 70 },
    { accessorKey: 'destination', header: '목적지', size: 100 },
    { accessorKey: 'ship_method', header: '선적방법', size: 80 },
    { accessorKey: 'supplier_requested_etd', header: '요청ETD', size: 90 },
    { accessorKey: 'factory_confirmed_etd', header: '확정ETD', size: 90 },
    { accessorKey: 'actual_ship_date', header: '실제선적일', size: 90 },
    { accessorKey: 'invoice_number', header: '인보이스', size: 100 },
    {
        accessorKey: 'pi_sent',
        header: 'PI',
        size: 40,
        cell: ({ getValue }) => (getValue() ? '✓' : ''),
    },
    {
        accessorKey: 'bs_processed',
        header: 'BS',
        size: 40,
        cell: ({ getValue }) => (getValue() ? '✓' : ''),
    },
    { accessorKey: 'dev_status', header: '개발상태', size: 80 },
    { accessorKey: 'physical_test', header: '물성테스트', size: 80 },
    { accessorKey: 'order_priority', header: '우선순위', size: 70 },
    { accessorKey: 'lead_time', header: '리드타임', size: 70 },
    { accessorKey: 'payment_terms', header: '결제조건', size: 100 },
    { accessorKey: 'status', header: '상태', size: 80 },
    { accessorKey: 'comments', header: '비고', size: 150 },
];

/** 행 색상 매핑 */
export function getRowColor(row: OrderLineRow): string {
    const color = row.row_color as string;
    switch (color) {
        case 'ORANGE':
            return 'bg-orange-50';
        case 'GRAY':
            return 'bg-gray-100';
        default:
            return '';
    }
}
