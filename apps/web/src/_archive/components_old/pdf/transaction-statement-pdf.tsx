/**
 * 거래명세표 PDF 컴포넌트
 * 국내 출고(DOMESTIC) 시 생성되는 거래명세서
 */
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import type { ShipmentDetail } from '@solto/shared';
import { COMPANY_INFO, fmtNum, fmtDate } from './pdf-styles';

// 거래명세표 전용 스타일 (한국식 양식)
const ts = StyleSheet.create({
    page: {
        fontFamily: 'NotoSansKR',
        fontSize: 8,
        padding: 25,
        paddingBottom: 40,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 15,
        letterSpacing: 8,
    },
    headerRow: {
        flexDirection: 'row',
        marginBottom: 10,
    },
    headerBox: {
        flex: 1,
        border: '1px solid #333',
    },
    headerBoxTitle: {
        backgroundColor: '#e8e8e8',
        padding: 4,
        fontSize: 9,
        fontWeight: 'bold',
        textAlign: 'center',
        borderBottom: '1px solid #333',
    },
    headerCell: {
        flexDirection: 'row',
        borderBottom: '0.5px solid #ccc',
        minHeight: 18,
    },
    headerLabel: {
        width: '30%',
        backgroundColor: '#f5f5f5',
        padding: 3,
        fontSize: 7,
        fontWeight: 'bold',
        borderRight: '0.5px solid #ccc',
    },
    headerValue: {
        width: '70%',
        padding: 3,
        fontSize: 7,
    },
    // Table
    table: {
        marginTop: 8,
        border: '1px solid #333',
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#e8e8e8',
        borderBottom: '1px solid #333',
        minHeight: 22,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottom: '0.5px solid #ccc',
        minHeight: 18,
    },
    th: {
        fontSize: 7,
        fontWeight: 'bold',
        textAlign: 'center',
        padding: 3,
        borderRight: '0.5px solid #ccc',
        justifyContent: 'center',
    },
    td: {
        fontSize: 7,
        padding: 3,
        borderRight: '0.5px solid #ccc',
    },
    tdRight: {
        fontSize: 7,
        padding: 3,
        textAlign: 'right',
        borderRight: '0.5px solid #ccc',
    },
    tdCenter: {
        fontSize: 7,
        padding: 3,
        textAlign: 'center',
        borderRight: '0.5px solid #ccc',
    },
    // Total
    totalRow: {
        flexDirection: 'row',
        borderTop: '1.5px solid #333',
        backgroundColor: '#f5f5f5',
        minHeight: 22,
    },
    totalLabel: {
        fontSize: 9,
        fontWeight: 'bold',
        padding: 4,
        textAlign: 'center',
    },
    totalValue: {
        fontSize: 9,
        fontWeight: 'bold',
        padding: 4,
        textAlign: 'right',
    },
    // Footer
    footer: {
        marginTop: 15,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    stampBox: {
        width: '30%',
        height: 60,
        border: '1px solid #ccc',
        justifyContent: 'center',
        alignItems: 'center',
    },
    stampLabel: {
        fontSize: 7,
        color: '#999',
    },
    notesBox: {
        marginTop: 10,
        padding: 6,
        border: '0.5px solid #ccc',
    },
    notesTitle: {
        fontSize: 7,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    notesText: {
        fontSize: 7,
        color: '#333',
    },
    pageNumber: {
        position: 'absolute',
        bottom: 15,
        right: 25,
        fontSize: 7,
        color: '#999',
    },
});

// 컬럼 너비
const COL = {
    no: '5%',
    product: '20%',
    color: '13%',
    qty: '10%',
    unit: '5%',
    unitPrice: '12%',
    supplyAmt: '13%',
    vat: '12%',
    total: '10%',
};

interface TransactionStatementPdfProps {
    shipment: ShipmentDetail;
}

export function TransactionStatementPdf({ shipment }: TransactionStatementPdfProps) {
    const lines = shipment.lines || [];
    const supplyTotal = shipment.total_selling_amount ?? 0;
    const vatTotal = Math.round(supplyTotal * 0.1);
    const grandTotal = supplyTotal + vatTotal;

    return (
        <Document>
            <Page size="A4" style={ts.page}>
                <Text style={ts.title}>거 래 명 세 표</Text>

                {/* Header: 공급자 / 공급받는자 */}
                <View style={ts.headerRow}>
                    {/* 공급자 */}
                    <View style={[ts.headerBox, { marginRight: 5 }]}>
                        <Text style={ts.headerBoxTitle}>공 급 자</Text>
                        <View style={ts.headerCell}>
                            <Text style={ts.headerLabel}>상 호</Text>
                            <Text style={ts.headerValue}>{COMPANY_INFO.nameKo}</Text>
                        </View>
                        <View style={ts.headerCell}>
                            <Text style={ts.headerLabel}>주 소</Text>
                            <Text style={ts.headerValue}>{COMPANY_INFO.address}</Text>
                        </View>
                        <View style={ts.headerCell}>
                            <Text style={ts.headerLabel}>전 화</Text>
                            <Text style={ts.headerValue}>{COMPANY_INFO.tel}</Text>
                        </View>
                    </View>

                    {/* 공급받는자 */}
                    <View style={[ts.headerBox, { marginLeft: 5 }]}>
                        <Text style={ts.headerBoxTitle}>공급받는자</Text>
                        <View style={ts.headerCell}>
                            <Text style={ts.headerLabel}>상 호</Text>
                            <Text style={ts.headerValue}>{shipment.supplier?.name || '-'}</Text>
                        </View>
                        <View style={ts.headerCell}>
                            <Text style={ts.headerLabel}>브랜드</Text>
                            <Text style={ts.headerValue}>{shipment.brand}</Text>
                        </View>
                        <View style={ts.headerCell}>
                            <Text style={ts.headerLabel}>거래일</Text>
                            <Text style={ts.headerValue}>{fmtDate(shipment.shipment_date)}</Text>
                        </View>
                    </View>
                </View>

                {/* 합계 요약 */}
                <View style={{ flexDirection: 'row', marginBottom: 5, border: '1px solid #333' }}>
                    <View
                        style={{
                            width: '25%',
                            padding: 4,
                            backgroundColor: '#e8e8e8',
                            borderRight: '0.5px solid #333',
                        }}
                    >
                        <Text style={{ fontSize: 8, fontWeight: 'bold', textAlign: 'center' }}>
                            합 계 금 액
                        </Text>
                    </View>
                    <View style={{ width: '25%', padding: 4, borderRight: '0.5px solid #ccc' }}>
                        <Text style={{ fontSize: 7, textAlign: 'center' }}>
                            공급가액: ₩{fmtNum(supplyTotal, 0)}
                        </Text>
                    </View>
                    <View style={{ width: '25%', padding: 4, borderRight: '0.5px solid #ccc' }}>
                        <Text style={{ fontSize: 7, textAlign: 'center' }}>
                            세 액: ₩{fmtNum(vatTotal, 0)}
                        </Text>
                    </View>
                    <View style={{ width: '25%', padding: 4 }}>
                        <Text style={{ fontSize: 8, fontWeight: 'bold', textAlign: 'center' }}>
                            ₩{fmtNum(grandTotal, 0)}
                        </Text>
                    </View>
                </View>

                {/* Table */}
                <View style={ts.table}>
                    <View style={ts.tableHeader}>
                        <Text style={[ts.th, { width: COL.no }]}>No</Text>
                        <Text style={[ts.th, { width: COL.product }]}>품 명</Text>
                        <Text style={[ts.th, { width: COL.color }]}>칼 라</Text>
                        <Text style={[ts.th, { width: COL.qty }]}>수 량</Text>
                        <Text style={[ts.th, { width: COL.unit }]}>단위</Text>
                        <Text style={[ts.th, { width: COL.unitPrice }]}>단 가</Text>
                        <Text style={[ts.th, { width: COL.supplyAmt }]}>공급가액</Text>
                        <Text style={[ts.th, { width: COL.vat }]}>세 액</Text>
                        <Text style={[ts.th, { width: COL.total }]}>비 고</Text>
                    </View>

                    {lines.map((line, idx) => {
                        const price = line.selling_unit_price || 0;
                        const supply = line.shipped_quantity * price;
                        const vat = Math.round(supply * 0.1);
                        return (
                            <View key={line.id} style={ts.tableRow}>
                                <Text style={[ts.tdCenter, { width: COL.no }]}>{idx + 1}</Text>
                                <Text style={[ts.td, { width: COL.product }]}>
                                    {line.product_name || '-'}
                                </Text>
                                <Text style={[ts.td, { width: COL.color }]}>
                                    {line.color_name || '-'}
                                </Text>
                                <Text style={[ts.tdRight, { width: COL.qty }]}>
                                    {fmtNum(line.shipped_quantity)}
                                </Text>
                                <Text style={[ts.tdCenter, { width: COL.unit }]}>{line.unit}</Text>
                                <Text style={[ts.tdRight, { width: COL.unitPrice }]}>
                                    ₩{fmtNum(price, 0)}
                                </Text>
                                <Text style={[ts.tdRight, { width: COL.supplyAmt }]}>
                                    ₩{fmtNum(supply, 0)}
                                </Text>
                                <Text style={[ts.tdRight, { width: COL.vat }]}>
                                    ₩{fmtNum(vat, 0)}
                                </Text>
                                <Text style={[ts.td, { width: COL.total }]}>
                                    {line.po_number || ''}
                                </Text>
                            </View>
                        );
                    })}

                    {/* Total */}
                    <View style={ts.totalRow}>
                        <Text style={[ts.totalLabel, { width: '48%' }]}>합 계</Text>
                        <Text style={[ts.totalValue, { width: '10%' }]}>
                            {fmtNum(shipment.total_quantity)}
                        </Text>
                        <Text style={[ts.totalValue, { width: '5%' }]} />
                        <Text style={[ts.totalValue, { width: '12%' }]} />
                        <Text style={[ts.totalValue, { width: '13%' }]}>
                            ₩{fmtNum(supplyTotal, 0)}
                        </Text>
                        <Text style={[ts.totalValue, { width: '12%' }]}>
                            ₩{fmtNum(vatTotal, 0)}
                        </Text>
                        <Text style={[ts.totalValue, { width: '10%' }]} />
                    </View>
                </View>

                {/* Notes */}
                {shipment.notes && (
                    <View style={ts.notesBox}>
                        <Text style={ts.notesTitle}>비고</Text>
                        <Text style={ts.notesText}>{shipment.notes}</Text>
                    </View>
                )}

                {/* Stamps */}
                <View style={ts.footer}>
                    <View style={ts.stampBox}>
                        <Text style={ts.stampLabel}>공급자 (인)</Text>
                    </View>
                    <View style={ts.stampBox}>
                        <Text style={ts.stampLabel}>공급받는자 (인)</Text>
                    </View>
                </View>

                <Text
                    style={ts.pageNumber}
                    render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
                    fixed
                />
            </Page>
        </Document>
    );
}
