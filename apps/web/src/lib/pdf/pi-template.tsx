/**
 * PI (Proforma Invoice) PDF 템플릿 — D09 §4.3 레이아웃
 *
 * 헤더: solto_entities (K=한국법인 / V=베트남법인 / G=국내개인사업자)
 * 본문: Location(KR/VN), Description, Color, Qty, U/Price, Amount, X-MILL Date
 * 푸터: 9개 조건항목 (INT-008 #66~68)
 */

import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { ReactElement } from 'react';

export interface PiPdfData {
    // 헤더
    pi_number: string; // 'PI-K-2604-001'
    issue_date: string; // 'April 27, 2026'
    entity: {
        name: string; // 'SOLTO INDUSTRIES CO., LTD.'
        address: string;
        tel: string;
        fax?: string;
        email?: string;
        business_no?: string;
        bank_info?: string; // 다중 라인 가능
    };
    // 받는 곳
    to: {
        legal_name: string;
        address?: string;
        attention?: string;
        contact_email?: string;
    };
    // 라인
    lines: PiPdfLine[];
    // 합계
    total: {
        qty: number; // m
        amount: number;
        currency: string; // 'USD' / 'KRW'
    };
    // 9개 조건 (INT-008 #66~68 / INT__pi-format.md)
    terms: {
        price_term?: string;            // 1. Price term — 'FOB'
        time_of_shipment?: string;      // 2. Time of Shipment — 'May 2026' / X-MILL 기반 자동
        payment_terms?: string;         // 3. Terms of Payment — 'T/T after shipment within 60 days'
        validity?: string;              // 4. Terms of validity — 'Good until THE END OF 2026'
        inspection?: string;            // 5. Inspection — 'In factory before shipment by buyer'
        packing?: string;               // 6. Packing — 'Standard export packing (Loose packing)'
        manufacturer?: string;          // 7. Manufacturer — 'SOLTO INDUSTRIES CO., LTD.'
        other?: string;                 // 8. Other
        additional_conditions?: string; // 9. Additional Conditions — '+2% tolerance acceptable'
        location?: string;              // 라인 location (Korea/Vietnam) — 별도
        shipment_term?: string;         // legacy alias for price_term
        bank?: string;                  // 은행 정보 (별도 출력)
        note?: string;
    };
}

export interface PiPdfLine {
    no: number;
    location?: string; // 'KOREA' / 'VIETNAM'
    description: string; // 아이템명
    color?: string;
    qty: number;
    unit: string; // 'm' / 'pcs'
    unit_price: number;
    amount: number;
    x_mill_date?: string; // 'May 15, 2026'
}

const styles = StyleSheet.create({
    page: {
        fontSize: 9,
        fontFamily: 'Helvetica',
        paddingTop: 30,
        paddingHorizontal: 36,
        paddingBottom: 40,
        color: '#000',
    },
    // 헤더
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomWidth: 2,
        borderBottomColor: '#000',
        paddingBottom: 8,
        marginBottom: 12,
    },
    entityBlock: { flex: 1 },
    entityName: { fontSize: 14, fontWeight: 'bold', marginBottom: 2 },
    entityLine: { fontSize: 8, color: '#333', marginBottom: 1 },
    titleBlock: { alignItems: 'flex-end' },
    title: { fontSize: 22, fontWeight: 'bold', letterSpacing: 1 },
    piNumber: { fontSize: 10, marginTop: 4 },
    date: { fontSize: 9, color: '#444' },

    // 받는 곳
    toBlock: {
        marginVertical: 12,
        padding: 8,
        backgroundColor: '#F7F7F7',
        borderLeft: '3 solid #000',
    },
    toLabel: { fontSize: 8, color: '#666', marginBottom: 2 },
    toName: { fontSize: 11, fontWeight: 'bold' },
    toLine: { fontSize: 9, color: '#333' },

    // 표
    table: { borderTopWidth: 1, borderColor: '#000', marginTop: 8 },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 0.5,
        borderColor: '#999',
        paddingVertical: 4,
        minHeight: 18,
    },
    thRow: {
        flexDirection: 'row',
        backgroundColor: '#222',
        color: '#FFF',
        paddingVertical: 5,
    },
    th: { color: '#FFF', fontSize: 8, fontWeight: 'bold', paddingHorizontal: 4 },
    td: { fontSize: 8, paddingHorizontal: 4 },
    c_no: { width: 26, textAlign: 'center' },
    c_loc: { width: 50, textAlign: 'center' },
    c_desc: { flex: 1 },
    c_color: { width: 70 },
    c_qty: { width: 50, textAlign: 'right' },
    c_unit: { width: 25, textAlign: 'center' },
    c_uprice: { width: 60, textAlign: 'right' },
    c_amt: { width: 70, textAlign: 'right' },
    c_xmill: { width: 60, textAlign: 'center' },

    // 합계
    totalRow: {
        flexDirection: 'row',
        backgroundColor: '#EFEFEF',
        paddingVertical: 6,
        marginTop: 4,
        fontWeight: 'bold',
    },

    // 조건
    termsBlock: { marginTop: 14 },
    termsTitle: { fontSize: 10, fontWeight: 'bold', marginBottom: 4 },
    termRow: { flexDirection: 'row', marginBottom: 2 },
    termLabel: { width: 100, fontSize: 8, color: '#666' },
    termValue: { fontSize: 8, flex: 1 },

    // 푸터
    footer: {
        position: 'absolute',
        bottom: 24,
        left: 36,
        right: 36,
        borderTopWidth: 0.5,
        borderColor: '#999',
        paddingTop: 4,
        fontSize: 7,
        color: '#666',
        textAlign: 'center',
    },
});

function fmt(n: number): string {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(n);
}
function fmtQty(n: number): string {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
}

export function PiPdfDocument({ data }: { data: PiPdfData }): ReactElement {
    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* 헤더 */}
                <View style={styles.headerRow}>
                    <View style={styles.entityBlock}>
                        <Text style={styles.entityName}>{data.entity.name}</Text>
                        <Text style={styles.entityLine}>{data.entity.address}</Text>
                        <Text style={styles.entityLine}>
                            TEL: {data.entity.tel}
                            {data.entity.fax ? `   FAX: ${data.entity.fax}` : ''}
                        </Text>
                        {data.entity.email && (
                            <Text style={styles.entityLine}>EMAIL: {data.entity.email}</Text>
                        )}
                        {data.entity.business_no && (
                            <Text style={styles.entityLine}>
                                Business No.: {data.entity.business_no}
                            </Text>
                        )}
                    </View>
                    <View style={styles.titleBlock}>
                        <Text style={styles.title}>PROFORMA INVOICE</Text>
                        <Text style={styles.piNumber}>{data.pi_number}</Text>
                        <Text style={styles.date}>{data.issue_date}</Text>
                    </View>
                </View>

                {/* TO */}
                <View style={styles.toBlock}>
                    <Text style={styles.toLabel}>TO</Text>
                    <Text style={styles.toName}>{data.to.legal_name}</Text>
                    {data.to.address && <Text style={styles.toLine}>{data.to.address}</Text>}
                    {data.to.attention && (
                        <Text style={styles.toLine}>ATTN: {data.to.attention}</Text>
                    )}
                    {data.to.contact_email && (
                        <Text style={styles.toLine}>{data.to.contact_email}</Text>
                    )}
                </View>

                {/* 표 */}
                <View style={styles.table}>
                    <View style={styles.thRow}>
                        <Text style={[styles.th, styles.c_no]}>NO</Text>
                        <Text style={[styles.th, styles.c_loc]}>LOCATION</Text>
                        <Text style={[styles.th, styles.c_desc]}>DESCRIPTION</Text>
                        <Text style={[styles.th, styles.c_color]}>COLOR</Text>
                        <Text style={[styles.th, styles.c_qty]}>QTY</Text>
                        <Text style={[styles.th, styles.c_unit]}>UNIT</Text>
                        <Text style={[styles.th, styles.c_uprice]}>U/PRICE</Text>
                        <Text style={[styles.th, styles.c_amt]}>AMOUNT</Text>
                        <Text style={[styles.th, styles.c_xmill]}>X-MILL</Text>
                    </View>

                    {data.lines.map((l) => (
                        <View key={l.no} style={styles.tableRow}>
                            <Text style={[styles.td, styles.c_no]}>{l.no}</Text>
                            <Text style={[styles.td, styles.c_loc]}>{l.location ?? '-'}</Text>
                            <Text style={[styles.td, styles.c_desc]}>{l.description}</Text>
                            <Text style={[styles.td, styles.c_color]}>{l.color ?? '-'}</Text>
                            <Text style={[styles.td, styles.c_qty]}>{fmtQty(l.qty)}</Text>
                            <Text style={[styles.td, styles.c_unit]}>{l.unit}</Text>
                            <Text style={[styles.td, styles.c_uprice]}>{fmt(l.unit_price)}</Text>
                            <Text style={[styles.td, styles.c_amt]}>{fmt(l.amount)}</Text>
                            <Text style={[styles.td, styles.c_xmill]}>{l.x_mill_date ?? '-'}</Text>
                        </View>
                    ))}

                    {/* TOTAL */}
                    <View style={styles.totalRow}>
                        <Text style={[styles.td, styles.c_no]}> </Text>
                        <Text style={[styles.td, styles.c_loc]}> </Text>
                        <Text style={[styles.td, styles.c_desc, { fontWeight: 'bold' }]}>
                            TOTAL
                        </Text>
                        <Text style={[styles.td, styles.c_color]}> </Text>
                        <Text style={[styles.td, styles.c_qty, { fontWeight: 'bold' }]}>
                            {fmtQty(data.total.qty)}
                        </Text>
                        <Text style={[styles.td, styles.c_unit]}>m</Text>
                        <Text style={[styles.td, styles.c_uprice]}> </Text>
                        <Text style={[styles.td, styles.c_amt, { fontWeight: 'bold' }]}>
                            {data.total.currency} {fmt(data.total.amount)}
                        </Text>
                        <Text style={[styles.td, styles.c_xmill]}> </Text>
                    </View>
                </View>

                {/* TERMS & CONDITIONS — INT-008 9개 조건 */}
                <View style={styles.termsBlock}>
                    <Text style={styles.termsTitle}>TERMS &amp; CONDITIONS</Text>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>1. Price term</Text>
                        <Text style={styles.termValue}>{data.terms.price_term ?? data.terms.shipment_term ?? 'FOB'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>2. Time of Shipment</Text>
                        <Text style={styles.termValue}>{data.terms.time_of_shipment ?? '-'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>3. Terms of Payment</Text>
                        <Text style={styles.termValue}>{data.terms.payment_terms ?? 'T/T after shipment within 60 days'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>4. Terms of validity</Text>
                        <Text style={styles.termValue}>{data.terms.validity ?? `Good until THE END OF ${new Date().getFullYear()}`}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>5. Inspection</Text>
                        <Text style={styles.termValue}>{data.terms.inspection ?? 'In factory before shipment by buyer'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>6. Packing</Text>
                        <Text style={styles.termValue}>{data.terms.packing ?? 'Standard export packing (Loose packing)'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>7. Manufacturer</Text>
                        <Text style={styles.termValue}>{data.terms.manufacturer ?? data.entity.name}</Text>
                    </View>
                    {data.terms.other && (
                        <View style={styles.termRow}>
                            <Text style={styles.termLabel}>8. Other</Text>
                            <Text style={styles.termValue}>{data.terms.other}</Text>
                        </View>
                    )}
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>9. Additional Conditions</Text>
                        <Text style={styles.termValue}>{data.terms.additional_conditions ?? 'Shipment tolerance for quantity & amount is +2% acceptable'}</Text>
                    </View>
                    {data.terms.bank && (
                        <View style={[styles.termRow, { marginTop: 6 }]}>
                            <Text style={styles.termLabel}>Bank</Text>
                            <Text style={styles.termValue}>{data.terms.bank}</Text>
                        </View>
                    )}
                    {data.terms.note && (
                        <View style={styles.termRow}>
                            <Text style={styles.termLabel}>Note</Text>
                            <Text style={styles.termValue}>{data.terms.note}</Text>
                        </View>
                    )}
                </View>

                {/* 푸터 */}
                <Text style={styles.footer} fixed>
                    {data.entity.name} — Proforma Invoice {data.pi_number} (Page 1)
                </Text>
            </Page>
        </Document>
    );
}
