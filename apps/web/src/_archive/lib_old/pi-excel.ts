// SPEC-03 Task 5: PI Excel 생성 유틸
import * as XLSX from 'xlsx';

interface PIExcelLine {
    line_number: number;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    unit: string;
    unit_price: number;
    amount: number;
    delivery_date: string | null;
    po_number: string | null;
}

interface PIExcelData {
    pi_number: string;
    supplier_name: string;
    season: string;
    date: string;
    currency: string;
    lines: PIExcelLine[];
    total_amount: number;
}

export function generatePIExcel(data: PIExcelData): XLSX.WorkBook {
    const wb = XLSX.utils.book_new();
    const rows: (string | number | null)[][] = [
        ['PROFORMA INVOICE'],
        [],
        ['PI Number:', data.pi_number, '', 'Date:', data.date],
        ['Supplier:', data.supplier_name, '', 'Season:', data.season],
        ['Currency:', data.currency],
        [],
        ['No.', 'PO Number', 'Product', 'Color', 'Qty', 'Unit', 'Unit Price', 'Amount', 'Delivery'],
    ];

    for (const line of data.lines) {
        rows.push([
            line.line_number,
            line.po_number,
            line.product_name,
            line.color_name,
            line.quantity,
            line.unit,
            line.unit_price,
            line.amount,
            line.delivery_date,
        ]);
    }

    rows.push([]);
    rows.push(['', '', '', '', '', '', 'TOTAL:', data.total_amount]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
        { wch: 5 },
        { wch: 15 },
        { wch: 25 },
        { wch: 15 },
        { wch: 10 },
        { wch: 6 },
        { wch: 12 },
        { wch: 14 },
        { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'PI');
    return wb;
}

export function downloadPIExcel(data: PIExcelData) {
    const wb = generatePIExcel(data);
    XLSX.writeFile(wb, `PI_${data.supplier_name}_${data.date}.xlsx`);
}
