/**
 * 라벨 PDF 생성 — @react-pdf/renderer 기반
 * SPEC-07 Task 7.2
 */
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: { padding: 10, fontSize: 8, fontFamily: 'Helvetica' },
    label: {
        border: '1pt solid #333',
        padding: 6,
        marginBottom: 4,
        breakInside: 'avoid',
    },
    row: { flexDirection: 'row', marginBottom: 2 },
    labelKey: { width: '35%', fontWeight: 'bold', color: '#333' },
    labelValue: { width: '65%' },
    title: { fontSize: 10, fontWeight: 'bold', marginBottom: 4, textAlign: 'center' },
    barcode: {
        fontSize: 14,
        fontFamily: 'Courier',
        textAlign: 'center',
        marginTop: 4,
        letterSpacing: 2,
    },
    divider: { borderBottom: '0.5pt solid #ccc', marginVertical: 3 },
});

export interface LabelData {
    product_name: string;
    color_name: string;
    color_code?: string;
    quantity: number;
    unit: string;
    roll_number?: number;
    total_rolls?: number;
    po_number?: string;
    factory_name?: string;
    season_code?: string;
    brand?: string;
    shipment_date?: string;
    barcode?: string;
}

interface LabelPDFProps {
    labels: LabelData[];
    template?: 'sample' | 'development' | 'shipping';
    title?: string;
}

function LabelItem({ label, template }: { label: LabelData; template: string }) {
    return (
        <View style={styles.label}>
            {label.brand && <Text style={styles.title}>{label.brand}</Text>}
            <View style={styles.row}>
                <Text style={styles.labelKey}>Item:</Text>
                <Text style={styles.labelValue}>{label.product_name}</Text>
            </View>
            <View style={styles.row}>
                <Text style={styles.labelKey}>Color:</Text>
                <Text style={styles.labelValue}>
                    {label.color_name}
                    {label.color_code ? ` (${label.color_code})` : ''}
                </Text>
            </View>
            <View style={styles.row}>
                <Text style={styles.labelKey}>Quantity:</Text>
                <Text style={styles.labelValue}>
                    {label.quantity} {label.unit}
                </Text>
            </View>
            {label.roll_number && (
                <View style={styles.row}>
                    <Text style={styles.labelKey}>Roll:</Text>
                    <Text style={styles.labelValue}>
                        {label.roll_number}
                        {label.total_rolls ? ` / ${label.total_rolls}` : ''}
                    </Text>
                </View>
            )}
            {label.po_number && (
                <View style={styles.row}>
                    <Text style={styles.labelKey}>PO#:</Text>
                    <Text style={styles.labelValue}>{label.po_number}</Text>
                </View>
            )}
            {template !== 'sample' && label.factory_name && (
                <View style={styles.row}>
                    <Text style={styles.labelKey}>Factory:</Text>
                    <Text style={styles.labelValue}>{label.factory_name}</Text>
                </View>
            )}
            {label.season_code && (
                <View style={styles.row}>
                    <Text style={styles.labelKey}>Season:</Text>
                    <Text style={styles.labelValue}>{label.season_code}</Text>
                </View>
            )}
            {label.shipment_date && (
                <View style={styles.row}>
                    <Text style={styles.labelKey}>Date:</Text>
                    <Text style={styles.labelValue}>{label.shipment_date}</Text>
                </View>
            )}
            {label.barcode && (
                <>
                    <View style={styles.divider} />
                    <Text style={styles.barcode}>{label.barcode}</Text>
                </>
            )}
        </View>
    );
}

export function LabelPDF({ labels, template = 'shipping', title }: LabelPDFProps) {
    // 페이지당 라벨 수 (A4 기준)
    const labelsPerPage = template === 'sample' ? 8 : 6;
    const pages: LabelData[][] = [];
    for (let i = 0; i < labels.length; i += labelsPerPage) {
        pages.push(labels.slice(i, i + labelsPerPage));
    }

    return (
        <Document>
            {pages.map((pageLabels, pageIdx) => (
                <Page key={pageIdx} size="A4" style={styles.page}>
                    {title && pageIdx === 0 && (
                        <Text style={{ ...styles.title, fontSize: 12, marginBottom: 8 }}>
                            {title}
                        </Text>
                    )}
                    {pageLabels.map((label, idx) => (
                        <LabelItem key={idx} label={label} template={template} />
                    ))}
                </Page>
            ))}
        </Document>
    );
}
