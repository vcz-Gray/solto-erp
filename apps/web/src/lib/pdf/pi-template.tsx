/**
 * PI (Proforma Invoice) PDF — 실제 SOLTO 양식 픽셀 일치 (2026-05-13 재작성 v2)
 *
 * 참조: documents/raw/인터뷰/PI 형식.xlsx 의 실제 인쇄본
 *
 * 레이아웃:
 *   1. SOLTO 큰 로고 (가운데)
 *   2. 좌 주소 / 우 TEL+FAX
 *   3. 가운데 정식 법인명 (SOLTO INDUSTRIES CO., LTD.)
 *   4. 좌 "YOUR PO NO : ..."   /   우 "DATE : APR. 14th, 2025"
 *   5. 좌 "MESSRS : ..."  /  좌 "ATTN : ..."
 *   6. 가운데 "PROFORMA INVOICE" (밑줄) + (FIRM)
 *   7. "Dear Sirs," / "we have pleasure to present you our offer..."
 *   8. 1~9 조건 (콜론 정렬). 9번 아래 들여쓰기 + "+3%" 굵게(검정)
 *   9. Table 6컬럼 with borders + section headers ("PVC LEATHER")
 *      - Item 굵게 한 줄, 컬러 sub-row 들여쓰기
 *      - Location 그룹 첫 줄에만
 *   10. Table 내부 마지막 TOTAL 행
 *   11. 좌 Bank Info  /  우 도장 + Michael Chang Managing Director
 *   12. 우 하단 Accepted by 서명 자리
 */

import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { ReactElement } from 'react';

export interface PiPdfData {
    pi_number: string;
    issue_date: string;
    entity: {
        name: string;
        address: string;
        tel: string;
        fax?: string;
        email?: string;
        business_no?: string;
        bank_info?: string;
    };
    to: {
        legal_name: string;
        address?: string;
        attention?: string;
        contact_email?: string;
        po_numbers?: string[];
    };
    pi_status?: 'FIRM' | 'TENTATIVE';
    lines: PiPdfLine[];
    total: {
        qty: number;
        amount: number;
        currency: string;
    };
    terms: {
        price_term?: string;
        time_of_shipment?: string;
        payment_terms?: string;
        validity?: string;
        inspection?: string;
        packing?: string;
        manufacturer?: string;
        other?: string;
        additional_conditions?: string;
        location?: string;
        shipment_term?: string;
        bank?: string;
        note?: string;
    };
}

export interface PiPdfLine {
    no: number;
    location?: string;
    description: string;
    color?: string;
    qty: number;
    unit: string;
    unit_price: number;
    amount: number;
    x_mill_date?: string;
    /** INT-011 §7.7 — Coach 일부 거래선 PI surcharge 분리 표기. true 시 base/surcharge/final 3 행 출력 */
    show_surcharge_breakdown?: boolean;
    base_price?: number;
    surcharge?: number;
}

const styles = StyleSheet.create({
    page: {
        fontSize: 9,
        fontFamily: 'NotoSansKR',
        paddingTop: 28,
        paddingHorizontal: 32,
        paddingBottom: 30,
        color: '#000',
    },

    // 1. SOLTO 워드마크
    soltoLogo: {
        fontSize: 26,
        fontWeight: 'bold',
        textAlign: 'center',
        letterSpacing: 2,
        marginBottom: 6,
    },

    // 2. 주소/연락처 분리
    addrTelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    addrCol: { width: '60%', fontSize: 9, lineHeight: 1.35 },
    telCol: { width: '40%', fontSize: 9, lineHeight: 1.35, textAlign: 'right' },

    // 3. 가운데 법인명
    centerEntityName: {
        fontSize: 12,
        fontWeight: 'bold',
        textAlign: 'center',
        marginTop: 4,
        marginBottom: 10,
    },

    // 4. PO + DATE 한 줄
    poDateRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    poText: { fontSize: 9, fontWeight: 'bold' },
    dateText: { fontSize: 9 },

    // 5. MESSRS + ATTN
    messrsBlock: { marginTop: 6, marginBottom: 4 },
    messrsLine: { fontSize: 9 },

    // 6. 제목
    titleBlock: { alignItems: 'center', marginTop: 4 },
    title: {
        fontSize: 14,
        fontWeight: 'bold',
        textDecoration: 'underline',
        letterSpacing: 0.5,
    },
    titleStatus: { fontSize: 11, marginTop: 1 },

    // 7. Dear Sirs
    dearSirs: { fontSize: 9, marginTop: 8 },
    offerLine: { fontSize: 9, marginLeft: 8, marginBottom: 4 },

    // 8. 9개 조건
    termsBlock: { marginTop: 2, marginBottom: 8 },
    termRow: { flexDirection: 'row', marginBottom: 1, alignItems: 'flex-start' },
    termLabel: { width: 130, fontSize: 9 },
    termColon: { width: 10, fontSize: 9 },
    termValue: { fontSize: 9, flex: 1 },
    additionalLabel: { width: 130, fontSize: 9 },
    additionalSubIndent: { fontSize: 9, marginLeft: 130, marginTop: 1 },
    bold: { fontWeight: 'bold' },

    // 9. Table
    table: { borderWidth: 0.8, borderColor: '#000', marginTop: 4 },
    tableHead: {
        flexDirection: 'row',
        borderBottomWidth: 0.8,
        borderColor: '#000',
        paddingVertical: 4,
        backgroundColor: '#FFF',
    },
    th: { fontSize: 9, paddingHorizontal: 4, textAlign: 'center' },

    sectionHeader: {
        flexDirection: 'row',
        borderBottomWidth: 0.3,
        borderColor: '#CCC',
        paddingVertical: 3,
    },
    sectionHeaderText: { fontSize: 9, fontWeight: 'bold', paddingHorizontal: 4 },

    itemRow: {
        flexDirection: 'row',
        paddingTop: 4,
        paddingBottom: 1,
    },
    itemNameText: { fontSize: 9, fontWeight: 'bold' },

    colorRow: {
        flexDirection: 'row',
        paddingVertical: 1,
    },
    locationRow: { paddingVertical: 4, paddingTop: 6 },
    locText: { fontSize: 9 },
    colorText: { fontSize: 9 },
    qtyText: { fontSize: 9 },

    cLoc: { width: 70, paddingHorizontal: 4, textAlign: 'center' },
    cDesc: { flex: 1, paddingHorizontal: 4 },
    cDescItem: { flex: 1, paddingHorizontal: 4 },
    cQty: { width: 65, paddingHorizontal: 4, textAlign: 'right' },
    cUprice: { width: 70, paddingHorizontal: 4, textAlign: 'right' },
    cAmt: { width: 80, paddingHorizontal: 4, textAlign: 'right' },
    cXmill: { width: 70, paddingHorizontal: 4, textAlign: 'center' },

    // 10. TOTAL row inside table
    totalRow: {
        flexDirection: 'row',
        borderTopWidth: 0.8,
        borderColor: '#000',
        paddingVertical: 5,
        marginTop: 8,
    },
    totalLabel: { fontSize: 10, fontWeight: 'bold', paddingHorizontal: 4, width: 110 },
    totalAmtCell: { fontSize: 10, fontWeight: 'bold', paddingHorizontal: 4 },

    // 11. 좌 Bank / 우 Stamp+Director
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 14,
    },
    bankBlock: { width: '55%' },
    bankLine: { fontSize: 9, lineHeight: 1.4 },
    acNoLine: { fontSize: 9, fontWeight: 'bold', color: '#0066CC' },
    acNameLine: { fontSize: 9, fontWeight: 'bold', color: '#0066CC', marginLeft: 26 },

    stampBlock: { width: '40%', alignItems: 'center' },
    stampPlaceholder: {
        width: 160,
        height: 60,
        borderWidth: 0.5,
        borderColor: '#C00',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    stampText: { fontSize: 9, color: '#C00', fontWeight: 'bold' },
    directorName: { fontSize: 10, fontWeight: 'bold', textAlign: 'center', marginTop: 2 },
    directorTitle: { fontSize: 9, textAlign: 'center' },

    // 12. Accepted by 우측 하단
    acceptedByBlock: { alignItems: 'flex-end', marginTop: 24 },
    acceptedLine: { width: 220, borderBottomWidth: 0.5, borderColor: '#000', height: 28, marginBottom: 4 },
    acceptedLabel: { fontSize: 9, textAlign: 'center', width: 220 },
});

function fmt(n: number): string {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(n);
}
function fmtInt(n: number): string {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
}
function fmtDateEn(iso: string): string {
    const d = new Date(iso);
    if (!Number.isFinite(d.valueOf())) return iso;
    const month = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()];
    const day = d.getDate();
    const suffix = day >= 11 && day <= 13 ? 'th' : day % 10 === 1 ? 'st' : day % 10 === 2 ? 'nd' : day % 10 === 3 ? 'rd' : 'th';
    return `${month}. ${day}${suffix}, ${d.getFullYear()}`;
}

// Item별 그룹화 — Location + item_description 기준
interface ItemGroup {
    location: string;
    description: string;
    rows: {
        color: string;
        qty: number;
        unit_price: number;
        amount: number;
        x_mill_date?: string;
        show_surcharge_breakdown?: boolean;
        base_price?: number;
        surcharge?: number;
    }[];
}
function groupByItem(lines: PiPdfLine[]): ItemGroup[] {
    const map = new Map<string, ItemGroup>();
    for (const l of lines) {
        const key = `${l.location ?? ''}::${l.description}`;
        let g = map.get(key);
        if (!g) {
            g = { location: l.location ?? '', description: l.description, rows: [] };
            map.set(key, g);
        }
        g.rows.push({
            color: l.color ?? '',
            qty: l.qty,
            unit_price: l.unit_price,
            amount: l.amount,
            x_mill_date: l.x_mill_date,
            show_surcharge_breakdown: l.show_surcharge_breakdown,
            base_price: l.base_price,
            surcharge: l.surcharge,
        });
    }
    return Array.from(map.values());
}

// PVC LEATHER 섹션 — 모든 PVC 아이템 그룹화 (현재 기본 매핑)
function sectionsOf(groups: ItemGroup[]): { name: string; groups: ItemGroup[] }[] {
    if (groups.length === 0) return [];
    return [{ name: 'PVC LEATHER', groups }];
}

export function PiPdfDocument({ data }: { data: PiPdfData }): ReactElement {
    const dateStr = fmtDateEn(data.issue_date);
    const groups = groupByItem(data.lines);
    const sections = sectionsOf(groups);
    const currencyPrefix = data.total.currency === 'USD' ? 'US$' : data.total.currency + ' ';

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* 1. SOLTO 로고 */}
                <Text style={styles.soltoLogo}>SOLTO</Text>

                {/* 2. 주소 / TEL FAX */}
                <View style={styles.addrTelRow}>
                    <View style={styles.addrCol}>
                        <Text>{data.entity.address}</Text>
                    </View>
                    <View style={styles.telCol}>
                        {data.entity.tel && <Text>TEL : {data.entity.tel}</Text>}
                        {data.entity.fax && <Text>FAX : {data.entity.fax}</Text>}
                    </View>
                </View>

                {/* 3. 가운데 법인명 */}
                <Text style={styles.centerEntityName}>{data.entity.name}</Text>

                {/* 4. YOUR PO NO + DATE */}
                <View style={styles.poDateRow}>
                    {data.to.po_numbers && data.to.po_numbers.length > 0 ? (
                        <Text style={styles.poText}>YOUR PO NO : {data.to.po_numbers.join(', ')}</Text>
                    ) : (
                        <Text />
                    )}
                    <Text style={styles.dateText}>DATE : {dateStr}</Text>
                </View>

                {/* 5. MESSRS + ATTN */}
                <View style={styles.messrsBlock}>
                    <Text style={styles.messrsLine}>MESSRS : {data.to.legal_name}</Text>
                    {data.to.attention && <Text style={styles.messrsLine}>ATTN : {data.to.attention}</Text>}
                </View>

                {/* 6. PROFORMA INVOICE */}
                <View style={styles.titleBlock}>
                    <Text style={styles.title}> PROFORMA INVOICE</Text>
                    {data.pi_status && <Text style={styles.titleStatus}>({data.pi_status})</Text>}
                </View>

                {/* 7. Dear Sirs */}
                <Text style={styles.dearSirs}>Dear Sirs,</Text>
                <Text style={styles.offerLine}>
                    we have pleasure to present you our offer under following terms and conditions.
                </Text>

                {/* 8. Terms 1-9 */}
                <View style={styles.termsBlock}>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>1. Price terms</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.price_term ?? data.terms.shipment_term ?? 'FOB'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>2. Time of Shipment</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.time_of_shipment ?? ''}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>3. Terms of Payment</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.payment_terms ?? 'T/T AFTER SHIPMENT within 60 days'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>4. Terms of validity</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.validity ?? `Good until THE END OF ${new Date().getFullYear()}`}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>5. Inspection</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.inspection ?? ''}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>6. Packing</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.packing ?? 'Standard export packing (Loose packing)'}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>7. Manufacturer</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.manufacturer ?? ''}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>8. Other</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}>{data.terms.other ?? ''}</Text>
                    </View>
                    <View style={styles.termRow}>
                        <Text style={styles.termLabel}>9. Additional Conditions</Text>
                        <Text style={styles.termColon}>:</Text>
                        <Text style={styles.termValue}> </Text>
                    </View>
                    <Text style={styles.additionalSubIndent}>
                        {data.terms.additional_conditions ? (
                            data.terms.additional_conditions
                        ) : (
                            <>
                                Shipment tolerance for quantity &amp; amount is <Text style={styles.bold}>+3%</Text> acceptable
                            </>
                        )}
                    </Text>
                </View>

                {/* 9. Table */}
                <View style={styles.table}>
                    <View style={styles.tableHead}>
                        <Text style={[styles.th, styles.cLoc]}>Location</Text>
                        <Text style={[styles.th, styles.cDesc]}>Description</Text>
                        <Text style={[styles.th, styles.cQty]}>Quantity</Text>
                        <Text style={[styles.th, styles.cUprice]}>Unit Price</Text>
                        <Text style={[styles.th, styles.cAmt]}>Amount</Text>
                        <Text style={[styles.th, styles.cXmill]}>X-MILL Date</Text>
                    </View>

                    {sections.map((sec, si) => (
                        <View key={`s-${si}`}>
                            {/* 섹션 헤더 — PVC LEATHER 등 */}
                            <View style={styles.sectionHeader}>
                                <Text style={[styles.cLoc, styles.locText]}> </Text>
                                <Text style={[styles.cDesc, styles.sectionHeaderText]}>{sec.name}</Text>
                                <Text style={styles.cQty}> </Text>
                                <Text style={styles.cUprice}> </Text>
                                <Text style={styles.cAmt}> </Text>
                                <Text style={styles.cXmill}> </Text>
                            </View>

                            {sec.groups.map((g, gi) => (
                                <View key={`g-${si}-${gi}`}>
                                    {/* Location + Item 이름 (item 1줄) */}
                                    <View style={styles.itemRow}>
                                        <Text style={[styles.cLoc, styles.locText]}>{g.location}</Text>
                                        <Text style={[styles.cDescItem, styles.itemNameText]}>{g.description}</Text>
                                        <Text style={styles.cQty}> </Text>
                                        <Text style={styles.cUprice}> </Text>
                                        <Text style={styles.cAmt}> </Text>
                                        <Text style={styles.cXmill}> </Text>
                                    </View>

                                    {/* 컬러별 sub-row */}
                                    {g.rows.map((r, ri) => (
                                        <View key={`r-${si}-${gi}-${ri}`}>
                                            {/* 메인 라인 — show_surcharge_breakdown 면 base 표시, 아니면 final */}
                                            <View style={styles.colorRow}>
                                                <Text style={styles.cLoc}> </Text>
                                                <Text style={[styles.cDesc, styles.colorText]}>{r.color}</Text>
                                                <Text style={[styles.cQty, styles.qtyText]}>{fmtInt(r.qty)}MTS</Text>
                                                <Text style={[styles.cUprice, styles.qtyText]}>US${fmt(r.show_surcharge_breakdown ? (r.base_price ?? r.unit_price) : r.unit_price)}</Text>
                                                <Text style={[styles.cAmt, styles.qtyText]}>US${fmt(r.show_surcharge_breakdown ? (r.base_price ?? r.unit_price) * r.qty : r.amount)}</Text>
                                                <Text style={[styles.cXmill, styles.qtyText]}>{r.x_mill_date ?? ''}</Text>
                                            </View>
                                            {/* Surcharge 분리 표기 (INT-011 §7.7 — Coach 일부) */}
                                            {r.show_surcharge_breakdown && r.surcharge != null && r.surcharge !== 0 && (
                                                <>
                                                    <View style={styles.colorRow}>
                                                        <Text style={styles.cLoc}> </Text>
                                                        <Text style={[styles.cDesc, styles.colorText]}>  - Surcharge</Text>
                                                        <Text style={[styles.cQty, styles.qtyText]}> </Text>
                                                        <Text style={[styles.cUprice, styles.qtyText]}>{r.surcharge >= 0 ? '+' : ''}US${fmt(r.surcharge)}</Text>
                                                        <Text style={[styles.cAmt, styles.qtyText]}>{r.surcharge >= 0 ? '+' : ''}US${fmt(r.surcharge * r.qty)}</Text>
                                                        <Text style={styles.cXmill}> </Text>
                                                    </View>
                                                    <View style={styles.colorRow}>
                                                        <Text style={styles.cLoc}> </Text>
                                                        <Text style={[styles.cDesc, styles.colorText]}>  Final</Text>
                                                        <Text style={[styles.cQty, styles.qtyText]}> </Text>
                                                        <Text style={[styles.cUprice, styles.qtyText]}>US${fmt(r.unit_price)}</Text>
                                                        <Text style={[styles.cAmt, styles.qtyText]}>US${fmt(r.amount)}</Text>
                                                        <Text style={styles.cXmill}> </Text>
                                                    </View>
                                                </>
                                            )}
                                        </View>
                                    ))}
                                </View>
                            ))}
                        </View>
                    ))}

                    {/* TOTAL inside table */}
                    <View style={styles.totalRow}>
                        <Text style={styles.cLoc}> </Text>
                        <Text style={styles.totalLabel}>TOTAL :</Text>
                        <Text style={styles.totalAmtCell}>{currencyPrefix}{fmt(data.total.amount)}</Text>
                        <Text style={[styles.cQty, styles.totalAmtCell]}>{fmtInt(data.total.qty)}MTS</Text>
                        <Text style={styles.cAmt}> </Text>
                        <Text style={styles.cXmill}> </Text>
                    </View>
                </View>

                {/* 11. 좌 Bank / 우 Stamp+Director */}
                <View style={styles.footerRow}>
                    <View style={styles.bankBlock}>
                        {data.terms.bank ? (
                            data.terms.bank.split('\n').map((line, i) => {
                                if (/A\/C\s*NO/i.test(line)) {
                                    return <Text key={i} style={styles.acNoLine}>{line}</Text>
                                }
                                if (/SOLTO\s+INDUSTRIES/i.test(line)) {
                                    return <Text key={i} style={styles.acNameLine}>{line}</Text>
                                }
                                return <Text key={i} style={styles.bankLine}>{line}</Text>
                            })
                        ) : (
                            <>
                                <Text style={styles.bankLine}>BANK NAME: INDUSTRIAL BANK OF KOREA</Text>
                                <Text style={styles.bankLine}>             (GAYANG-DONG BRANCH)</Text>
                                <Text style={styles.bankLine}>ADD: 684-1, DUNGCHON-DONG, GANGSEO-GU,</Text>
                                <Text style={styles.bankLine}>             SEOUL, KOREA</Text>
                                <Text style={styles.acNoLine}>A/C NO: 311-062859-56-00015</Text>
                                <Text style={styles.acNameLine}>SOLTO INDUSTRIES CO, LTD.</Text>
                            </>
                        )}
                    </View>
                    <View style={styles.stampBlock}>
                        <View style={styles.stampPlaceholder}>
                            <Text style={styles.stampText}>SOLTO INDUSTRIES CO., LTD.</Text>
                        </View>
                        <Text style={styles.directorName}>Michael Chang</Text>
                        <Text style={styles.directorTitle}>Managing Director</Text>
                    </View>
                </View>

                {/* 12. Accepted by 우측 하단 */}
                <View style={styles.acceptedByBlock}>
                    <View style={styles.acceptedLine} />
                    <Text style={styles.acceptedLabel}>Accepted by</Text>
                </View>
            </Page>
        </Document>
    );
}
