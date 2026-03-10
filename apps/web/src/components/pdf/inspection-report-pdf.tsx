'use client';

import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: { padding: 30, fontSize: 9, fontFamily: 'Helvetica' },
    title: { fontSize: 14, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
    subtitle: { fontSize: 10, textAlign: 'center', marginBottom: 15, color: '#666' },
    row: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: '#ccc', paddingVertical: 4 },
    headerRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
        paddingVertical: 4,
        backgroundColor: '#f0f0f0',
    },
    cell: { flex: 1, paddingHorizontal: 4 },
    cellRight: { flex: 1, paddingHorizontal: 4, textAlign: 'right' },
    section: { marginTop: 12, marginBottom: 6 },
    sectionTitle: {
        fontSize: 10,
        fontWeight: 'bold',
        marginBottom: 4,
        borderBottomWidth: 0.5,
        borderColor: '#000',
        paddingBottom: 2,
    },
    infoRow: { flexDirection: 'row', marginBottom: 3 },
    infoLabel: { width: 100, fontWeight: 'bold', color: '#333' },
    infoValue: { flex: 1 },
    summaryBox: { border: '1 solid #000', padding: 8, marginTop: 10 },
    gradeBox: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
    footer: {
        position: 'absolute',
        bottom: 30,
        left: 30,
        right: 30,
        fontSize: 7,
        color: '#999',
        textAlign: 'center',
    },
});

export interface InspectionLine {
    rollNo: number;
    length: number;
    points: [number, number, number, number]; // 4 penalty point categories
    totalPoints: number;
    pointsPer100: number;
    grade: string;
}

export interface InspectionReportData {
    invoiceNumber: string;
    inspectionDate: string;
    factoryName: string;
    supplierName: string;
    poNumber: string;
    productName: string;
    colorName: string;
    totalRolls: number;
    totalYards: number;
    lines: InspectionLine[];
}

export function InspectionReportPDF({ data }: { data: InspectionReportData }) {
    const totalPoints = data.lines.reduce((s, l) => s + l.totalPoints, 0);
    const totalLength = data.lines.reduce((s, l) => s + l.length, 0);
    const avgPointsPer100 = totalLength > 0 ? (totalPoints / totalLength) * 100 : 0;
    const passCount = data.lines.filter((l) => l.grade === 'PASS').length;
    const failCount = data.lines.filter((l) => l.grade === 'FAIL').length;

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <Text style={styles.title}>4-Point Inspection Report</Text>
                <Text style={styles.subtitle}>Solto Trading Co., Ltd.</Text>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Inspection Info</Text>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Invoice No:</Text>
                        <Text style={styles.infoValue}>{data.invoiceNumber}</Text>
                        <Text style={styles.infoLabel}>Date:</Text>
                        <Text style={styles.infoValue}>{data.inspectionDate}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Factory:</Text>
                        <Text style={styles.infoValue}>{data.factoryName}</Text>
                        <Text style={styles.infoLabel}>Supplier:</Text>
                        <Text style={styles.infoValue}>{data.supplierName}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>PO Number:</Text>
                        <Text style={styles.infoValue}>{data.poNumber}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Item:</Text>
                        <Text style={styles.infoValue}>{data.productName}</Text>
                        <Text style={styles.infoLabel}>Color:</Text>
                        <Text style={styles.infoValue}>{data.colorName}</Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Inspection Details</Text>
                    <View style={styles.headerRow}>
                        <Text style={[styles.cell, { flex: 0.5 }]}>Roll#</Text>
                        <Text style={styles.cellRight}>Length(yd)</Text>
                        <Text style={styles.cellRight}>1pt</Text>
                        <Text style={styles.cellRight}>2pt</Text>
                        <Text style={styles.cellRight}>3pt</Text>
                        <Text style={styles.cellRight}>4pt</Text>
                        <Text style={styles.cellRight}>Total</Text>
                        <Text style={styles.cellRight}>Pts/100yd</Text>
                        <Text style={[styles.cell, { textAlign: 'center' }]}>Grade</Text>
                    </View>
                    {data.lines.map((line) => (
                        <View key={line.rollNo} style={styles.row}>
                            <Text style={[styles.cell, { flex: 0.5 }]}>{line.rollNo}</Text>
                            <Text style={styles.cellRight}>{line.length.toFixed(1)}</Text>
                            <Text style={styles.cellRight}>{line.points[0]}</Text>
                            <Text style={styles.cellRight}>{line.points[1]}</Text>
                            <Text style={styles.cellRight}>{line.points[2]}</Text>
                            <Text style={styles.cellRight}>{line.points[3]}</Text>
                            <Text style={styles.cellRight}>{line.totalPoints}</Text>
                            <Text style={styles.cellRight}>{line.pointsPer100.toFixed(1)}</Text>
                            <Text
                                style={[
                                    styles.cell,
                                    {
                                        textAlign: 'center',
                                        color: line.grade === 'PASS' ? '#16a34a' : '#dc2626',
                                    },
                                ]}
                            >
                                {line.grade}
                            </Text>
                        </View>
                    ))}
                </View>

                <View style={styles.summaryBox}>
                    <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>Summary</Text>
                    <View style={styles.gradeBox}>
                        <Text>Total Rolls: {data.totalRolls}</Text>
                        <Text>Total Yards: {totalLength.toFixed(1)}</Text>
                        <Text>Avg Points/100yd: {avgPointsPer100.toFixed(1)}</Text>
                    </View>
                    <View style={[styles.gradeBox, { marginTop: 4 }]}>
                        <Text style={{ color: '#16a34a' }}>PASS: {passCount} rolls</Text>
                        <Text style={{ color: '#dc2626' }}>FAIL: {failCount} rolls</Text>
                        <Text>
                            Pass Rate:{' '}
                            {data.totalRolls > 0
                                ? ((passCount / data.totalRolls) * 100).toFixed(1)
                                : 0}
                            %
                        </Text>
                    </View>
                </View>

                <Text style={styles.footer}>
                    4-Point System: Defects scored 1-4 points based on severity. Pass threshold: ≤40
                    points per 100 yards.
                </Text>
            </Page>
        </Document>
    );
}
