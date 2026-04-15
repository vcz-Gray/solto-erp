/**
 * Commercial Invoice (CI) PDF 컴포넌트
 * 수출 출고 시 생성되는 상업송장
 */
import { Document, Page, View, Text } from '@react-pdf/renderer';
import type { ShipmentDetail } from '@solto/shared';
import { pdfStyles as s, COMPANY_INFO, fmtNum, fmtDate } from './pdf-styles';

// CI 테이블 컬럼 너비
const COL = {
    no: '6%',
    po: '12%',
    product: '18%',
    color: '14%',
    qty: '10%',
    unit: '6%',
    unitPrice: '12%',
    amount: '12%',
    hsCode: '10%',
};

interface CIPdfProps {
    shipment: ShipmentDetail;
}

export function CIPdf({ shipment }: CIPdfProps) {
    const lines = shipment.lines || [];

    return (
        <Document>
            <Page size="A4" style={s.page}>
                {/* Title */}
                <Text style={s.title}>Commercial Invoice</Text>

                {/* Header: Seller / Invoice Info */}
                <View style={s.infoSection}>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>SELLER / EXPORTER</Text>
                        <Text style={s.companyName}>{COMPANY_INFO.name}</Text>
                        <Text style={s.infoText}>{COMPANY_INFO.addressEn}</Text>
                        <Text style={s.infoText}>Tel: {COMPANY_INFO.tel}</Text>
                        <Text style={s.infoText}>Fax: {COMPANY_INFO.fax}</Text>
                    </View>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>INVOICE NO.</Text>
                        <Text style={s.infoValue}>{shipment.invoice_number || '-'}</Text>
                        <Text style={s.infoLabel}>DATE</Text>
                        <Text style={s.infoValue}>{fmtDate(shipment.shipment_date)}</Text>
                        <Text style={s.infoLabel}>PAYMENT TERMS</Text>
                        <Text style={s.infoValue}>{shipment.payment_terms || 'T/T'}</Text>
                    </View>
                </View>

                {/* Buyer / Shipping Info */}
                <View style={s.infoSection}>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>BUYER / CONSIGNEE</Text>
                        <Text style={s.infoValue}>{shipment.supplier?.name || '-'}</Text>
                        <Text style={s.infoLabel}>BRAND</Text>
                        <Text style={s.infoValue}>{shipment.brand}</Text>
                    </View>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>ORIGIN</Text>
                        <Text style={s.infoValue}>{shipment.origin || '-'}</Text>
                        <Text style={s.infoLabel}>DESTINATION</Text>
                        <Text style={s.infoValue}>{shipment.destination || '-'}</Text>
                        <Text style={s.infoLabel}>SHIP METHOD</Text>
                        <Text style={s.infoValue}>{shipment.ship_method || '-'}</Text>
                    </View>
                </View>

                {/* Table Header */}
                <View style={s.table}>
                    <View style={s.tableHeader}>
                        <Text style={[s.tableHeaderCell, { width: COL.no }]}>NO</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.po }]}>PO NO.</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.product }]}>DESCRIPTION</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.color }]}>COLOR</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.qty }]}>QTY</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.unit }]}>UNIT</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.unitPrice }]}>
                            UNIT PRICE
                        </Text>
                        <Text style={[s.tableHeaderCell, { width: COL.amount }]}>AMOUNT</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.hsCode }]}>HS CODE</Text>
                    </View>

                    {/* Table Body */}
                    {lines.map((line, idx) => {
                        const amt =
                            line.selling_unit_price != null
                                ? line.shipped_quantity * line.selling_unit_price
                                : null;
                        return (
                            <View key={line.id} style={s.tableRow}>
                                <Text style={[s.tableCellCenter, { width: COL.no }]}>
                                    {idx + 1}
                                </Text>
                                <Text style={[s.tableCell, { width: COL.po }]}>
                                    {line.po_number || '-'}
                                </Text>
                                <Text style={[s.tableCell, { width: COL.product }]}>
                                    {line.product_name || '-'}
                                </Text>
                                <Text style={[s.tableCell, { width: COL.color }]}>
                                    {line.color_name || '-'}
                                </Text>
                                <Text style={[s.tableCellRight, { width: COL.qty }]}>
                                    {fmtNum(line.shipped_quantity)}
                                </Text>
                                <Text style={[s.tableCellCenter, { width: COL.unit }]}>
                                    {line.unit}
                                </Text>
                                <Text style={[s.tableCellRight, { width: COL.unitPrice }]}>
                                    {fmtNum(line.selling_unit_price, 4)}
                                </Text>
                                <Text style={[s.tableCellRight, { width: COL.amount }]}>
                                    {fmtNum(amt)}
                                </Text>
                                <Text style={[s.tableCellCenter, { width: COL.hsCode }]}>
                                    {line.hs_code || '-'}
                                </Text>
                            </View>
                        );
                    })}

                    {/* Total Row */}
                    <View style={s.totalRow}>
                        <Text style={[s.totalLabel, { width: '56%' }]}>TOTAL</Text>
                        <Text style={[s.totalValue, { width: '10%' }]}>
                            {fmtNum(shipment.total_quantity)}
                        </Text>
                        <Text style={[s.totalValue, { width: '6%' }]} />
                        <Text style={[s.totalValue, { width: '12%' }]} />
                        <Text style={[s.totalValue, { width: '12%' }]}>
                            {shipment.currency || 'USD'} {fmtNum(shipment.total_selling_amount)}
                        </Text>
                        <Text style={[s.totalValue, { width: '10%' }]} />
                    </View>
                </View>

                {/* Bank Info */}
                <View style={s.bankSection}>
                    <Text style={s.bankTitle}>BANKING INFORMATION</Text>
                    <Text style={s.infoText}>Bank: {COMPANY_INFO.bankName}</Text>
                    <Text style={s.infoText}>Account: {COMPANY_INFO.bankAccount}</Text>
                    <Text style={s.infoText}>SWIFT: {COMPANY_INFO.swiftCode}</Text>
                    <Text style={s.infoText}>Beneficiary: {COMPANY_INFO.name}</Text>
                </View>

                {/* Notes */}
                {shipment.notes && (
                    <View style={s.notesSection}>
                        <Text style={s.notesTitle}>REMARKS</Text>
                        <Text style={s.notesText}>{shipment.notes}</Text>
                    </View>
                )}

                {/* Signature */}
                <View style={s.signatureSection}>
                    <View style={s.signatureBox}>
                        <Text style={s.signatureLabel}>Seller</Text>
                    </View>
                    <View style={s.signatureBox}>
                        <Text style={s.signatureLabel}>Buyer</Text>
                    </View>
                </View>

                {/* Page Number */}
                <Text
                    style={s.pageNumber}
                    render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
                    fixed
                />
            </Page>
        </Document>
    );
}
