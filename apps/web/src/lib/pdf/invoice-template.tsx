import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'
import type { ReactElement } from 'react'

export interface InvoiceLineRow {
    color: string
    color_pantone: string | null
    qty_m: number
    compensation_qty_m: number | null
    unit_price: number
    amount: number
}

export interface InvoiceGroupBlock {
    group_label: string
    item_description: string
    lines: InvoiceLineRow[]
}

export interface InvoicePdfData {
    invoice_number: string
    invoice_date: string

    entity: { name: string; address: string; tel: string; fax: string }
    bill_to_label: string
    bill_to: { name: string; address: string; tel?: string; attn?: string }
    notify_party_text: string | null

    port_of_loading: string | null
    final_destination: string | null
    carrier: string | null
    sailing_date: string | null

    lc_no_date: string | null
    lc_issuing_bank: string | null
    remarks_text: string | null

    shipping_marks: {
        brand: string | null
        po: string | null
        item: string | null
        qty: string | null
        carton_no: string | null
        original_country: string | null
    } | null

    show_compensation_col: boolean
    show_sample_label: boolean
    show_fob_label: boolean
    hs_code: string | null
    description_of_goods: string

    groups: InvoiceGroupBlock[]
    total_qty_m: number
    total_amount: number
    currency: string

    payment_account_block: string | null
    issuer_signature_url: string | null
}

const FONT = 'NotoSansKR'

const s = StyleSheet.create({
    page: { fontFamily: FONT, fontSize: 8, color: '#000', padding: 22 },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 8,
        letterSpacing: 0.5,
    },

    grid: { flexDirection: 'row', borderWidth: 0.5, borderColor: '#000' },
    leftCol: { width: '50%' },
    rightCol: { width: '50%', borderLeftWidth: 0.5, borderColor: '#000' },

    cell: { padding: 4, borderBottomWidth: 0.5, borderColor: '#000' },
    cellLast: { padding: 4 },
    boxLabel: { fontSize: 7, fontWeight: 'bold', marginBottom: 2 },
    boxValue: { fontSize: 8, marginBottom: 1 },
    boxBold: { fontSize: 9, fontWeight: 'bold' },

    // Box 4-7 row
    quad: { flexDirection: 'row', borderTopWidth: 0.5, borderColor: '#000' },
    quadCell: { width: '50%', padding: 4, borderRightWidth: 0.5, borderColor: '#000' },
    quadCellLast: { width: '50%', padding: 4 },

    // Box 12 / 13 / 14
    bigGrid: {
        flexDirection: 'row',
        borderWidth: 0.5,
        borderColor: '#000',
        borderTopWidth: 0,
        minHeight: 220,
    },
    box12: { width: '22%', padding: 4, borderRightWidth: 0.5, borderColor: '#000' },
    box13: { width: '38%', padding: 4, borderRightWidth: 0.5, borderColor: '#000' },
    box14: { width: '40%', padding: 4 },

    qtyHead: {
        flexDirection: 'row',
        borderBottomWidth: 0.5,
        borderColor: '#000',
        paddingBottom: 2,
        marginBottom: 2,
    },
    qtyCol3: { width: '33%', textAlign: 'center', fontSize: 7, fontWeight: 'bold' },
    qtyCol4: { width: '25%', textAlign: 'center', fontSize: 7, fontWeight: 'bold' },

    descLine: { fontSize: 8, marginBottom: 1 },
    starLine: { fontSize: 8, marginBottom: 1 },
    groupHeader: { fontSize: 8, fontWeight: 'bold', marginTop: 4, marginBottom: 1 },
    itemLine: { fontSize: 8, marginBottom: 1 },
    colorLine: { fontSize: 8, marginBottom: 1 },

    qtyRow: { flexDirection: 'row', minHeight: 10 },
    qtyCellL: { width: '33%', textAlign: 'right', fontSize: 8 },
    qtyCellR: { width: '33%', textAlign: 'right', fontSize: 8 },
    qtyMid: { width: '33%', textAlign: 'right', fontSize: 8 },
    qtyCol4Cell: { width: '25%', textAlign: 'right', fontSize: 8 },

    totalRow: {
        flexDirection: 'row',
        borderTopWidth: 0.5,
        borderColor: '#000',
        paddingTop: 3,
        marginTop: 4,
        fontWeight: 'bold',
    },
    totalLabel: { width: '50%', fontSize: 9, fontWeight: 'bold', textAlign: 'right' },
    totalValue: { width: '50%', fontSize: 9, fontWeight: 'bold', textAlign: 'right' },

    bottomRow: { flexDirection: 'row', borderWidth: 0.5, borderColor: '#000', borderTopWidth: 0 },
    bottom15: { width: '50%', padding: 4, borderRightWidth: 0.5, borderColor: '#000' },
    bottom16: { width: '50%', padding: 4, alignItems: 'center', justifyContent: 'flex-end' },
    sigImg: { height: 36, width: 'auto', objectFit: 'contain', marginBottom: 2 },

    paymentBlock: {
        marginTop: 6,
        padding: 4,
        backgroundColor: '#FAFAFA',
    },
    paymentLine: { fontSize: 7, marginBottom: 1 },
})

function fmtNum(n: number, dp = 1): string {
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n)
}
function fmtMoney(n: number): string {
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

export function InvoicePdfDocument({ data }: { data: InvoicePdfData }): ReactElement {
    return (
        <Document>
            <Page size="A4" style={s.page}>
                <Text style={s.title}>COMMERCIAL INVOICE</Text>

                {/* Box 1/2/3 + Box 8/9/10/11 */}
                <View style={s.grid}>
                    <View style={s.leftCol}>
                        <View style={s.cell}>
                            <Text style={s.boxLabel}>1. Shipper/Exporter</Text>
                            <Text style={s.boxBold}>{data.entity.name}</Text>
                            <Text style={s.boxValue}>{data.entity.address}</Text>
                            <Text style={s.boxValue}>
                                Tel: {data.entity.tel}    Fax: {data.entity.fax}
                            </Text>
                        </View>
                        <View style={s.cell}>
                            <Text style={s.boxLabel}>2. {data.bill_to_label}</Text>
                            <Text style={s.boxBold}>{data.bill_to.name}</Text>
                            <Text style={s.boxValue}>{data.bill_to.address}</Text>
                            {data.bill_to.tel ? <Text style={s.boxValue}>Tel: {data.bill_to.tel}</Text> : null}
                            {data.bill_to.attn ? <Text style={s.boxValue}>Attn: {data.bill_to.attn}</Text> : null}
                        </View>
                        <View style={s.cellLast}>
                            <Text style={s.boxLabel}>3. Notify Party</Text>
                            <Text style={s.boxValue}>{data.notify_party_text ?? ''}</Text>
                        </View>
                    </View>
                    <View style={s.rightCol}>
                        <View style={s.cell}>
                            <Text style={s.boxLabel}>8. No. & date of invoice</Text>
                            <Text style={s.boxBold}>
                                {data.invoice_number}     {data.invoice_date}
                            </Text>
                        </View>
                        <View style={s.cell}>
                            <Text style={s.boxLabel}>9. No. & date of L/C</Text>
                            <Text style={s.boxValue}>{data.lc_no_date ?? ''}</Text>
                        </View>
                        <View style={s.cell}>
                            <Text style={s.boxLabel}>10. L/C issuing bank</Text>
                            <Text style={s.boxValue}>{data.lc_issuing_bank ?? ''}</Text>
                        </View>
                        <View style={s.cellLast}>
                            <Text style={s.boxLabel}>11. Remarks</Text>
                            <Text style={s.boxValue}>{data.remarks_text ?? ''}</Text>
                        </View>
                    </View>
                </View>

                {/* Box 4/5/6/7 */}
                <View style={s.quad}>
                    <View style={s.quadCell}>
                        <Text style={s.boxLabel}>4. Port of loading</Text>
                        <Text style={s.boxValue}>{data.port_of_loading ?? ''}</Text>
                    </View>
                    <View style={s.quadCellLast}>
                        <Text style={s.boxLabel}>5. Final destination</Text>
                        <Text style={s.boxValue}>{data.final_destination ?? ''}</Text>
                    </View>
                </View>
                <View style={s.quad}>
                    <View style={s.quadCell}>
                        <Text style={s.boxLabel}>6. Carrier</Text>
                        <Text style={s.boxValue}>{data.carrier ?? ''}</Text>
                    </View>
                    <View style={s.quadCellLast}>
                        <Text style={s.boxLabel}>7. Sailing on or about</Text>
                        <Text style={s.boxValue}>{data.sailing_date ?? ''}</Text>
                    </View>
                </View>

                {/* Box 12/13/14 */}
                <View style={s.bigGrid}>
                    <View style={s.box12}>
                        <Text style={s.boxLabel}>12. Marks and numbers</Text>
                        <Text style={s.boxLabel}>     of PKGS</Text>
                        {data.shipping_marks ? (
                            <View style={{ marginTop: 4 }}>
                                {data.shipping_marks.brand ? (
                                    <Text style={[s.boxValue, { fontWeight: 'bold' }]}>
                                        {data.shipping_marks.brand}
                                    </Text>
                                ) : null}
                                <Text style={s.boxValue}>PO# : {data.shipping_marks.po ?? ''}</Text>
                                <Text style={s.boxValue}>ITEM# : {data.shipping_marks.item ?? ''}</Text>
                                <Text style={s.boxValue}>COLOR : </Text>
                                <Text style={s.boxValue}>Q'TY : {data.shipping_marks.qty ?? ''}</Text>
                                <Text style={s.boxValue}>CARTON NO.: {data.shipping_marks.carton_no ?? ''}</Text>
                                {data.shipping_marks.original_country ? (
                                    <Text style={[s.boxValue, { marginTop: 4 }]}>
                                        ORIGINAL COUNTRY :{'\n'}
                                        {data.shipping_marks.original_country}
                                    </Text>
                                ) : null}
                            </View>
                        ) : null}
                    </View>

                    <View style={s.box13}>
                        <Text style={s.boxLabel}>13. Description of goods</Text>
                        <View style={{ marginTop: 4 }}>
                            {data.show_fob_label ? <Text style={s.starLine}>*FOB KOREA</Text> : null}
                            <Text style={s.starLine}>* {data.description_of_goods}</Text>
                            {data.hs_code ? (
                                <Text style={s.starLine}>*HS CODE: {data.hs_code}</Text>
                            ) : null}
                            {data.show_sample_label ? (
                                <Text style={s.starLine}>*SAMPLE</Text>
                            ) : null}

                            {data.groups.map((g, gIdx) => (
                                <View key={gIdx} style={{ marginTop: 6 }}>
                                    <Text style={s.groupHeader}>{g.group_label}</Text>
                                    <Text style={s.itemLine}>{g.item_description}</Text>
                                    {g.lines.map((l, lIdx) => (
                                        <Text key={lIdx} style={s.colorLine}>
                                            {l.color}
                                            {l.color_pantone ? ` (${l.color_pantone})` : ''}
                                        </Text>
                                    ))}
                                </View>
                            ))}

                            {data.payment_account_block ? (
                                <View style={s.paymentBlock}>
                                    {data.payment_account_block.split('\n').map((line, i) => (
                                        <Text key={i} style={s.paymentLine}>
                                            {line}
                                        </Text>
                                    ))}
                                </View>
                            ) : null}
                        </View>
                    </View>

                    <View style={s.box14}>
                        <Text style={s.boxLabel}>
                            14. Quantity / {data.show_compensation_col ? 'COMPENSATION QTTY / ' : ''}
                            Unit-price / Amount
                        </Text>
                        <View style={s.qtyHead}>
                            {data.show_compensation_col ? (
                                <>
                                    <Text style={s.qtyCol4}>(MTS)</Text>
                                    <Text style={s.qtyCol4}>(MTS)</Text>
                                    <Text style={s.qtyCol4}>USD</Text>
                                    <Text style={s.qtyCol4}>USD</Text>
                                </>
                            ) : (
                                <>
                                    <Text style={s.qtyCol3}>(MTS)</Text>
                                    <Text style={s.qtyCol3}>USD</Text>
                                    <Text style={s.qtyCol3}>USD</Text>
                                </>
                            )}
                        </View>

                        {/* spacing for category markers (3~5 lines) */}
                        <View style={{ marginTop: 6 + (data.show_fob_label ? 12 : 0) + (data.show_sample_label ? 12 : 0) }} />

                        {data.groups.map((g, gIdx) => (
                            <View key={gIdx}>
                                {/* group header empty rows for alignment */}
                                <Text style={s.colorLine}>{' '}</Text>
                                <Text style={s.colorLine}>{' '}</Text>
                                {g.lines.map((l, lIdx) => (
                                    <View key={lIdx} style={s.qtyRow}>
                                        {data.show_compensation_col ? (
                                            <>
                                                <Text style={s.qtyCol4Cell}>{fmtNum(l.qty_m)}MT</Text>
                                                <Text style={s.qtyCol4Cell}>
                                                    {l.compensation_qty_m && l.compensation_qty_m > 0
                                                        ? `${fmtNum(l.compensation_qty_m)}MT`
                                                        : ''}
                                                </Text>
                                                <Text style={s.qtyCol4Cell}>
                                                    US${fmtMoney(l.unit_price)}
                                                </Text>
                                                <Text style={s.qtyCol4Cell}>
                                                    US${fmtMoney(l.amount)}
                                                </Text>
                                            </>
                                        ) : (
                                            <>
                                                <Text style={s.qtyCellL}>{fmtNum(l.qty_m)}MT</Text>
                                                <Text style={s.qtyMid}>US${fmtMoney(l.unit_price)}</Text>
                                                <Text style={s.qtyCellR}>US${fmtMoney(l.amount)}</Text>
                                            </>
                                        )}
                                    </View>
                                ))}
                            </View>
                        ))}
                    </View>
                </View>

                {/* TOTAL */}
                <View style={s.totalRow}>
                    <Text style={s.totalLabel}>TOTAL</Text>
                    <Text style={s.totalValue}>
                        {fmtNum(data.total_qty_m)}MT     {data.currency === 'USD' ? 'US$' : `${data.currency} `}
                        {fmtMoney(data.total_amount)}
                    </Text>
                </View>

                {/* Box 15 / 16 */}
                <View style={s.bottomRow}>
                    <View style={s.bottom15}>
                        <Text style={s.boxLabel}>15.</Text>
                        <Text style={s.boxValue}>Tel : {data.entity.tel}</Text>
                        <Text style={s.boxValue}>Fax : {data.entity.fax}</Text>
                        <Text style={s.boxValue}>E-Mail : {data.entity.address.split(',').pop()}</Text>
                    </View>
                    <View style={s.bottom16}>
                        <Text style={[s.boxLabel, { alignSelf: 'flex-start' }]}>16. Signed by</Text>
                        {data.issuer_signature_url ? (
                            <Image src={data.issuer_signature_url} style={s.sigImg} />
                        ) : null}
                        <Text style={[s.boxValue, { fontSize: 7 }]}>{data.entity.name}</Text>
                    </View>
                </View>
            </Page>
        </Document>
    )
}
