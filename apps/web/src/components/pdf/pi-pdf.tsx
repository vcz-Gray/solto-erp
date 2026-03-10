/**
 * Proforma Invoice (PI) PDF 컴포넌트
 * 업체에 발송하는 견적 인보이스
 */
import { Document, Page, View, Text } from '@react-pdf/renderer';
import type { PIDocumentDetail } from '@solto/shared';
import { pdfStyles as s, COMPANY_INFO, fmtNum, fmtDate } from './pdf-styles';

const COL = {
    no: '6%',
    po: '12%',
    product: '20%',
    color: '14%',
    qty: '10%',
    unit: '6%',
    unitPrice: '12%',
    amount: '12%',
    delivery: '8%',
};

interface PIPdfProps {
    pi: PIDocumentDetail;
}

export function PIPdf({ pi }: PIPdfProps) {
    const lines = pi.lines || [];

    return (
        <Document>
            <Page size="A4" style={s.page}>
                {/* Title */}
                <Text style={s.title}>Proforma Invoice</Text>

                {/* Header */}
                <View style={s.infoSection}>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>FROM (SELLER)</Text>
                        <Text style={s.companyName}>{COMPANY_INFO.name}</Text>
                        <Text style={s.infoText}>{COMPANY_INFO.addressEn}</Text>
                        <Text style={s.infoText}>Tel: {COMPANY_INFO.tel}</Text>
                        <Text style={s.infoText}>Email: {COMPANY_INFO.email}</Text>
                    </View>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>PI NO.</Text>
                        <Text style={s.infoValue}>{pi.pi_number}</Text>
                        <Text style={s.infoLabel}>DATE</Text>
                        <Text style={s.infoValue}>{fmtDate(pi.created_at)}</Text>
                        <Text style={s.infoLabel}>CURRENCY</Text>
                        <Text style={s.infoValue}>{pi.currency || 'USD'}</Text>
                    </View>
                </View>

                <View style={s.infoSection}>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>TO (BUYER)</Text>
                        <Text style={s.infoValue}>{pi.supplier?.name || '-'}</Text>
                        <Text style={s.infoLabel}>BRAND</Text>
                        <Text style={s.infoValue}>{pi.brand}</Text>
                        <Text style={s.infoLabel}>SEASON</Text>
                        <Text style={s.infoValue}>{pi.season?.code || '-'}</Text>
                    </View>
                    <View style={s.infoBox}>
                        <Text style={s.infoLabel}>PAYMENT TERMS</Text>
                        <Text style={s.infoValue}>{pi.payment_terms || 'T/T'}</Text>
                        <Text style={s.infoLabel}>TOTAL LINES</Text>
                        <Text style={s.infoValue}>{pi.total_lines}</Text>
                    </View>
                </View>

                {/* Table */}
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
                        <Text style={[s.tableHeaderCell, { width: COL.delivery }]}>ETD</Text>
                    </View>

                    {lines.map((line, idx) => {
                        const amt = line.line_total ?? line.quantity * (line.unit_price || 0);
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
                                    {fmtNum(line.quantity)}
                                </Text>
                                <Text style={[s.tableCellCenter, { width: COL.unit }]}>
                                    {line.unit}
                                </Text>
                                <Text style={[s.tableCellRight, { width: COL.unitPrice }]}>
                                    {fmtNum(line.unit_price, 4)}
                                </Text>
                                <Text style={[s.tableCellRight, { width: COL.amount }]}>
                                    {fmtNum(amt)}
                                </Text>
                                <Text style={[s.tableCellCenter, { width: COL.delivery }]}>
                                    {line.delivery_date || '-'}
                                </Text>
                            </View>
                        );
                    })}

                    {/* Total */}
                    <View style={s.totalRow}>
                        <Text style={[s.totalLabel, { width: '58%' }]}>TOTAL</Text>
                        <Text style={[s.totalValue, { width: '10%' }]}>
                            {fmtNum(pi.total_quantity)}
                        </Text>
                        <Text style={[s.totalValue, { width: '6%' }]} />
                        <Text style={[s.totalValue, { width: '12%' }]} />
                        <Text style={[s.totalValue, { width: '12%' }]}>
                            {pi.currency || 'USD'} {fmtNum(pi.total_amount)}
                        </Text>
                        <Text style={[s.totalValue, { width: '8%' }]} />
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
                {pi.notes && (
                    <View style={s.notesSection}>
                        <Text style={s.notesTitle}>REMARKS</Text>
                        <Text style={s.notesText}>{pi.notes}</Text>
                    </View>
                )}

                {/* Signature */}
                <View style={s.signatureSection}>
                    <View style={s.signatureBox}>
                        <Text style={s.signatureLabel}>{COMPANY_INFO.name}</Text>
                    </View>
                    <View style={s.signatureBox}>
                        <Text style={s.signatureLabel}>Accepted by Buyer</Text>
                    </View>
                </View>

                <Text
                    style={s.pageNumber}
                    render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
                    fixed
                />
            </Page>
        </Document>
    );
}
