/**
 * Packing List (PL) PDF 컴포넌트
 * 수출 출고 시 생성되는 포장명세서
 */
import { Document, Page, View, Text } from '@react-pdf/renderer';
import type { ShipmentDetail } from '@solto/shared';
import { pdfStyles as s, COMPANY_INFO, fmtNum, fmtDate } from './pdf-styles';

// PL 테이블 컬럼 너비
const COL = {
    no: '6%',
    po: '12%',
    product: '20%',
    color: '14%',
    qty: '12%',
    unit: '6%',
    rolls: '10%',
    weight: '10%',
    hsCode: '10%',
};

interface PLPdfProps {
    shipment: ShipmentDetail;
}

export function PLPdf({ shipment }: PLPdfProps) {
    const lines = shipment.lines || [];

    return (
        <Document>
            <Page size="A4" style={s.page}>
                {/* Title */}
                <Text style={s.title}>Packing List</Text>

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
                        <Text style={s.infoLabel}>SEASON</Text>
                        <Text style={s.infoValue}>{shipment.season?.code || '-'}</Text>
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
                        <Text style={[s.tableHeaderCell, { width: COL.rolls }]}>ROLLS</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.weight }]}>N.W.(KG)</Text>
                        <Text style={[s.tableHeaderCell, { width: COL.hsCode }]}>HS CODE</Text>
                    </View>

                    {/* Table Body */}
                    {lines.map((line, idx) => (
                        <View key={line.id} style={s.tableRow}>
                            <Text style={[s.tableCellCenter, { width: COL.no }]}>{idx + 1}</Text>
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
                            <Text style={[s.tableCellRight, { width: COL.rolls }]}>
                                {line.roll_count}
                            </Text>
                            <Text style={[s.tableCellRight, { width: COL.weight }]}>
                                {fmtNum(line.weight_kg)}
                            </Text>
                            <Text style={[s.tableCellCenter, { width: COL.hsCode }]}>
                                {line.hs_code || '-'}
                            </Text>
                        </View>
                    ))}

                    {/* Total Row */}
                    <View style={s.totalRow}>
                        <Text style={[s.totalLabel, { width: '52%' }]}>TOTAL</Text>
                        <Text style={[s.totalValue, { width: '12%' }]}>
                            {fmtNum(shipment.total_quantity)}
                        </Text>
                        <Text style={[s.totalValue, { width: '6%' }]} />
                        <Text style={[s.totalValue, { width: '10%' }]}>{shipment.total_rolls}</Text>
                        <Text style={[s.totalValue, { width: '10%' }]}>
                            {fmtNum(shipment.total_weight_kg)}
                        </Text>
                        <Text style={[s.totalValue, { width: '10%' }]} />
                    </View>
                </View>

                {/* Summary */}
                <View style={{ marginTop: 15 }}>
                    <View style={{ flexDirection: 'row', gap: 20 }}>
                        <View>
                            <Text style={s.infoLabel}>TOTAL PACKAGES</Text>
                            <Text style={s.infoValue}>{shipment.total_rolls} ROLLS</Text>
                        </View>
                        <View>
                            <Text style={s.infoLabel}>TOTAL QUANTITY</Text>
                            <Text style={s.infoValue}>
                                {fmtNum(shipment.total_quantity)} {lines[0]?.unit || 'YD'}
                            </Text>
                        </View>
                        <View>
                            <Text style={s.infoLabel}>TOTAL NET WEIGHT</Text>
                            <Text style={s.infoValue}>{fmtNum(shipment.total_weight_kg)} KG</Text>
                        </View>
                    </View>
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
