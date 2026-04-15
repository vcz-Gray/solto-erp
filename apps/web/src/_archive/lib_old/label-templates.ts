// SPEC-07 Task 7: 라벨 템플릿 관리

export interface LabelData {
    product_name: string;
    color_name: string;
    color_code: string;
    quantity: number;
    unit: string;
    roll_number: number;
    total_rolls: number;
    po_number: string;
    factory_name: string;
    brand: string;
    season: string;
    date: string;
}

export interface LabelTemplate {
    id: string;
    name: string;
    description: string;
    width: number; // mm
    height: number; // mm
    fields: Array<{
        key: keyof LabelData;
        label: string;
        x: number;
        y: number;
        fontSize: number;
        bold?: boolean;
    }>;
}

export const LABEL_TEMPLATES: LabelTemplate[] = [
    {
        id: 'sample',
        name: 'Sample 라벨',
        description: '샘플 발송용 라벨',
        width: 100,
        height: 60,
        fields: [
            { key: 'brand', label: 'Brand', x: 5, y: 5, fontSize: 14, bold: true },
            { key: 'product_name', label: 'Item', x: 5, y: 18, fontSize: 10 },
            { key: 'color_name', label: 'Color', x: 5, y: 28, fontSize: 10 },
            { key: 'quantity', label: 'Qty', x: 5, y: 38, fontSize: 10 },
            { key: 'date', label: 'Date', x: 5, y: 48, fontSize: 8 },
        ],
    },
    {
        id: 'dev',
        name: '개발팀 라벨',
        description: '개발 샘플용 라벨',
        width: 80,
        height: 50,
        fields: [
            { key: 'product_name', label: 'Item', x: 5, y: 5, fontSize: 12, bold: true },
            { key: 'color_name', label: 'Color', x: 5, y: 16, fontSize: 10 },
            { key: 'color_code', label: 'Code', x: 5, y: 26, fontSize: 9 },
            { key: 'season', label: 'Season', x: 5, y: 36, fontSize: 9 },
        ],
    },
    {
        id: 'bulk',
        name: '벌크 라벨',
        description: '벌크 출고용 라벨',
        width: 120,
        height: 80,
        fields: [
            { key: 'brand', label: 'Brand', x: 5, y: 5, fontSize: 16, bold: true },
            { key: 'po_number', label: 'PO#', x: 5, y: 20, fontSize: 11 },
            { key: 'product_name', label: 'Item', x: 5, y: 30, fontSize: 11 },
            { key: 'color_name', label: 'Color', x: 5, y: 40, fontSize: 11 },
            { key: 'quantity', label: 'Qty', x: 5, y: 50, fontSize: 11 },
            { key: 'roll_number', label: 'Roll', x: 70, y: 50, fontSize: 11 },
            { key: 'factory_name', label: 'Factory', x: 5, y: 60, fontSize: 9 },
            { key: 'date', label: 'Date', x: 5, y: 70, fontSize: 9 },
        ],
    },
];

export function getLabelTemplate(id: string): LabelTemplate | undefined {
    return LABEL_TEMPLATES.find((t) => t.id === id);
}
