import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'
import type { ReactElement } from 'react'

export interface StpoLineRow {
    color: string
    qty_m: number
    unit_price: number
    line_amount: number
}

export interface StpoGroupBlock {
    description_category: string
    item_name: string
    embossing_season: string | null
    width_thickness: string | null
    unit_price_term: string
    currency: string
    lines: StpoLineRow[]
}

export interface StpoApprovalCell {
    label: string
    name: string | null
    decided_at: string | null
    signature_url: string | null
}

export interface StpoPdfData {
    po_no: string
    date: string
    entity: {
        name: string
        address: string
        tel: string
        fax: string
        email: string
    }
    to: {
        legal_name: string
        attn: string
    }
    approvals: StpoApprovalCell[] // 4 cells (담당/과장/이사/이사)
    groups: StpoGroupBlock[]
    total_qty_m: number
    total_amount: number
    currency: string
    delivery_to: string
    packing: string
    payment_terms: string
    remarks: Array<{ seq: number; text: string; is_warning: boolean }>
    color_std_note: string | null
    non_phthalate: boolean
    legal_remark: string
    issuer_signature_url: string | null
}

const FONT = 'NotoSansKR'

const s = StyleSheet.create({
    page: { fontFamily: FONT, fontSize: 9, color: '#000', padding: 28 },

    // 상단: 좌(발행자) + 우(결재)
    topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    entityBlock: { width: '55%' },
    entityName: { fontSize: 11, fontWeight: 'bold', marginBottom: 1 },
    entityLine: { fontSize: 8, color: '#333' },

    // 결재란 (4 cell)
    approvalBox: { flexDirection: 'row', borderWidth: 1, borderColor: '#000' },
    approvalLabel: {
        width: 28,
        borderRightWidth: 1,
        borderColor: '#000',
        textAlign: 'center',
        paddingTop: 14,
        fontSize: 9,
        fontWeight: 'bold',
    },
    approvalCell: {
        width: 56,
        borderRightWidth: 1,
        borderColor: '#000',
    },
    approvalCellLast: { width: 56 },
    approvalHead: {
        textAlign: 'center',
        fontSize: 8,
        paddingTop: 2,
        paddingBottom: 1,
        borderBottomWidth: 0.5,
        borderColor: '#000',
        fontWeight: 'bold',
    },
    approvalSig: { height: 30, alignItems: 'center', justifyContent: 'center' },
    approvalSigImg: { height: 22, width: 'auto', objectFit: 'contain' },
    approvalSigName: { fontSize: 7, color: '#333' },

    // 제목
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
        marginVertical: 6,
        letterSpacing: 1,
    },

    // 메타 (PO NO / DATE — 우측)
    metaRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 },
    metaCell: { flexDirection: 'row', marginLeft: 16 },
    metaLabel: { fontSize: 9, fontWeight: 'bold', marginRight: 4 },
    metaValue: { fontSize: 9, borderBottomWidth: 0.5, borderColor: '#666', minWidth: 90 },

    // 수신
    toBlock: { marginTop: 4, marginBottom: 6 },
    toRow: { flexDirection: 'row', marginBottom: 2 },
    toLabel: { width: 40, fontSize: 9, fontWeight: 'bold' },
    toValue: { fontSize: 9, flex: 1 },

    // 도입 문구
    intro: {
        fontSize: 8,
        marginVertical: 4,
        lineHeight: 1.3,
    },

    // 라인 테이블
    table: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#000' },
    thRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#000',
        paddingVertical: 3,
    },
    th: { fontSize: 8, fontWeight: 'bold', paddingHorizontal: 3 },
    td: { fontSize: 8, paddingHorizontal: 3 },
    cDesc: { width: 78 },
    cEmboss: { width: 50 },
    cWT: { width: 70 },
    cColor: { flex: 1 },
    cQty: { width: 50, textAlign: 'right' },
    cPrice: { width: 50, textAlign: 'right' },
    cAmt: { width: 70, textAlign: 'right' },

    groupHeaderRow: {
        flexDirection: 'row',
        paddingVertical: 4,
        backgroundColor: '#F0F0F0',
    },
    lineRow: {
        flexDirection: 'row',
        paddingVertical: 2,
        borderTopWidth: 0.5,
        borderColor: '#DDD',
    },

    totalRow: {
        flexDirection: 'row',
        backgroundColor: '#EFEFEF',
        paddingVertical: 5,
        borderTopWidth: 1,
        borderColor: '#000',
        marginTop: 2,
        fontWeight: 'bold',
    },

    // 조건
    cond: { marginTop: 8 },
    condRow: { flexDirection: 'row', marginBottom: 1 },
    condLabel: { width: 80, fontSize: 9, fontWeight: 'bold' },
    condValue: { fontSize: 9, flex: 1 },

    remarksList: { marginLeft: 80, marginTop: 1 },
    remarkLine: { fontSize: 8, marginBottom: 1 },
    remarkWarn: { color: '#C00' },

    colorStdBlock: { marginTop: 6, marginLeft: 2 },
    colorStdLabel: {
        fontSize: 9,
        fontWeight: 'bold',
        color: '#0066CC',
        marginBottom: 2,
    },

    legalRemark: {
        marginTop: 8,
        fontSize: 7,
        fontStyle: 'italic',
        color: '#444',
        lineHeight: 1.3,
    },

    signRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 14,
    },
    signCell: { width: '45%', alignItems: 'center' },
    signLabel: { fontSize: 8, fontWeight: 'bold', marginBottom: 4, alignSelf: 'flex-start' },
    signLine: {
        width: '100%',
        borderTopWidth: 0.5,
        borderColor: '#000',
        marginTop: 30,
    },
    signSubtitle: { fontSize: 7, marginTop: 1, color: '#444' },
    signImg: {
        height: 28,
        width: 'auto',
        objectFit: 'contain',
        marginBottom: 2,
    },
})

function fmtNum(n: number): string {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n)
}
function fmtMoney(n: number): string {
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

export function StpoPdfDocument({ data }: { data: StpoPdfData }): ReactElement {
    return (
        <Document>
            <Page size="A4" style={s.page}>
                {/* 상단 — 발행자 + 결재란 */}
                <View style={s.topRow}>
                    <View style={s.entityBlock}>
                        <Text style={s.entityName}>{data.entity.name}</Text>
                        <Text style={s.entityLine}>{data.entity.address}</Text>
                        <Text style={s.entityLine}>Tel : {data.entity.tel}</Text>
                        <Text style={s.entityLine}>Fax : {data.entity.fax}</Text>
                        <Text style={s.entityLine}>E-mail : {data.entity.email}</Text>
                    </View>

                    <View style={s.approvalBox}>
                        <Text style={s.approvalLabel}>결재</Text>
                        {data.approvals.map((a, i) => {
                            const isLast = i === data.approvals.length - 1
                            return (
                                <View key={i} style={isLast ? s.approvalCellLast : s.approvalCell}>
                                    <Text style={s.approvalHead}>{a.label}</Text>
                                    <View style={s.approvalSig}>
                                        {a.signature_url ? (
                                            <Image src={a.signature_url} style={s.approvalSigImg} />
                                        ) : null}
                                        {a.name ? <Text style={s.approvalSigName}>{a.name}</Text> : null}
                                    </View>
                                </View>
                            )
                        })}
                    </View>
                </View>

                {/* 제목 */}
                <Text style={s.title}>PURCHASE ORDER</Text>

                {/* 메타 */}
                <View style={s.metaRow}>
                    <View style={s.metaCell}>
                        <Text style={s.metaLabel}>PO NO. :</Text>
                        <Text style={s.metaValue}>{data.po_no}</Text>
                    </View>
                </View>
                <View style={s.metaRow}>
                    <View style={s.metaCell}>
                        <Text style={s.metaLabel}>DATE :</Text>
                        <Text style={s.metaValue}>{data.date}</Text>
                    </View>
                </View>

                {/* 수신 */}
                <View style={s.toBlock}>
                    <View style={s.toRow}>
                        <Text style={s.toLabel}>TO :</Text>
                        <Text style={s.toValue}>{data.to.legal_name}</Text>
                    </View>
                    <View style={s.toRow}>
                        <Text style={s.toLabel}>ATTN :</Text>
                        <Text style={s.toValue}>{data.to.attn}</Text>
                    </View>
                </View>

                <Text style={s.intro}>
                    THIS IS TO CONFIRM OUR AGREEMENT ON PROCESSING CHARGE OF THE FOLLOWING GOODS IN
                    ACCORDANCE WITH THE PARTICULARS GIVEN BELOW :
                </Text>

                {/* 라인 테이블 */}
                <View style={s.table}>
                    <View style={s.thRow}>
                        <Text style={[s.th, s.cDesc]}>DESCRIPTION</Text>
                        <Text style={[s.th, s.cEmboss]}>EMBOSS</Text>
                        <Text style={[s.th, s.cWT]}>WIDTH&THICKNESS</Text>
                        <Text style={[s.th, s.cColor]}>COLOR</Text>
                        <Text style={[s.th, s.cQty]}>QUANTITY</Text>
                        <Text style={[s.th, s.cPrice]}>U/PRICE{'\n'}({data.groups[0]?.unit_price_term ?? 'FOB'})</Text>
                        <Text style={[s.th, s.cAmt]}>AMOUNT</Text>
                    </View>

                    {data.groups.map((g, gIdx) => (
                        <View key={gIdx}>
                            <View style={s.groupHeaderRow}>
                                <Text style={[s.td, s.cDesc, { fontWeight: 'bold' }]}>
                                    {g.description_category}
                                    {'\n'}
                                    {g.item_name}
                                </Text>
                                <Text style={[s.td, s.cEmboss]}>{g.embossing_season ?? ''}</Text>
                                <Text style={[s.td, s.cWT]}>{g.width_thickness ?? ''}</Text>
                                <Text style={[s.td, s.cColor]}></Text>
                                <Text style={[s.td, s.cQty]}></Text>
                                <Text style={[s.td, s.cPrice]}></Text>
                                <Text style={[s.td, s.cAmt]}></Text>
                            </View>
                            {g.lines.map((l, lIdx) => (
                                <View key={lIdx} style={s.lineRow}>
                                    <Text style={[s.td, s.cDesc]}></Text>
                                    <Text style={[s.td, s.cEmboss]}></Text>
                                    <Text style={[s.td, s.cWT]}></Text>
                                    <Text style={[s.td, s.cColor]}>{l.color}</Text>
                                    <Text style={[s.td, s.cQty]}>{fmtNum(l.qty_m)}MT</Text>
                                    <Text style={[s.td, s.cPrice]}>
                                        {g.currency === 'USD' ? 'US$' : `${g.currency} `}
                                        {fmtMoney(l.unit_price)}
                                    </Text>
                                    <Text style={[s.td, s.cAmt]}>
                                        {g.currency === 'USD' ? 'US$' : `${g.currency} `}
                                        {fmtMoney(l.line_amount)}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    ))}

                    <View style={s.totalRow}>
                        <Text style={[s.td, { flex: 1, fontWeight: 'bold' }]}>TOTAL QTY & AMOUNT :</Text>
                        <Text style={[s.td, s.cQty, { fontWeight: 'bold' }]}>
                            {fmtNum(data.total_qty_m)}MT
                        </Text>
                        <Text style={[s.td, s.cPrice]}></Text>
                        <Text style={[s.td, s.cAmt, { fontWeight: 'bold' }]}>
                            {data.currency === 'USD' ? 'US$' : `${data.currency} `}
                            {fmtMoney(data.total_amount)}
                        </Text>
                    </View>
                </View>

                {/* 조건 */}
                <View style={s.cond}>
                    <View style={s.condRow}>
                        <Text style={s.condLabel}>DELIVERY :</Text>
                        <Text style={s.condValue}>{data.delivery_to}</Text>
                    </View>
                    <View style={s.condRow}>
                        <Text style={s.condLabel}>PACKING :</Text>
                        <Text style={s.condValue}>{data.packing}</Text>
                    </View>
                    <View style={s.condRow}>
                        <Text style={s.condLabel}>PAYMENT :</Text>
                        <Text style={s.condValue}>{data.payment_terms}</Text>
                    </View>
                    {data.remarks.length > 0 && (
                        <View style={s.condRow}>
                            <Text style={s.condLabel}>REMARKS :</Text>
                            <View style={{ flex: 1 }}>
                                {data.remarks.map((r) => (
                                    <Text
                                        key={r.seq}
                                        style={[s.remarkLine, r.is_warning ? s.remarkWarn : {}]}
                                    >
                                        {r.seq}) {r.text}
                                    </Text>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                {/* COLOR STD */}
                {(data.color_std_note || data.non_phthalate) && (
                    <View style={s.colorStdBlock}>
                        <Text style={s.colorStdLabel}>* COLOR STD</Text>
                        {data.color_std_note && (
                            <Text style={s.remarkLine}>{data.color_std_note}</Text>
                        )}
                        {data.non_phthalate && (
                            <Text style={s.remarkLine}>NON PHTHALATE 작업 요망</Text>
                        )}
                    </View>
                )}

                {/* 법적 REMARK */}
                <Text style={s.legalRemark}>REMARK : {data.legal_remark}</Text>

                {/* 서명 영역 */}
                <View style={s.signRow}>
                    <View style={s.signCell}>
                        <Text style={s.signLabel}>CONFIRMED & ACCEPTED BY :</Text>
                        <View style={s.signLine}></View>
                        <Text style={s.signSubtitle}>Authorized Signature</Text>
                    </View>
                    <View style={s.signCell}>
                        <Text style={s.signLabel}>For and on behalf of</Text>
                        <Text style={[s.signLabel, { marginBottom: 6 }]}>{data.entity.name}</Text>
                        {data.issuer_signature_url ? (
                            <Image src={data.issuer_signature_url} style={s.signImg} />
                        ) : null}
                        <View style={s.signLine}></View>
                        <Text style={s.signSubtitle}>Authorized Signature</Text>
                    </View>
                </View>
            </Page>
        </Document>
    )
}
