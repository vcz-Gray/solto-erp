import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import type { ReactElement } from 'react'

/**
 * Buying & Selling Report PDF (SHP-002 PDF 풀스캔 양식)
 * 결재란 3칸 (담당/차장/사장) + 11컬럼 + INV NO. 그룹 소계 + 색상 강조
 */

export interface BsLineRow {
  date: string | null            // ETD
  invoice_no: string | null
  etd: string | null
  item: string
  thickness: string | null
  qty_m: number | null
  factory: string | null
  buying_unit_price: number | null
  buying_amount: number | null
  buyer: string | null
  selling_unit_price: number | null
  selling_amount: number | null
  line_type: 'TRADE' | 'COST' | 'DOMESTIC'
  highlight_color?: 'YELLOW' | 'RED' | null
  special_note?: string | null
}

export interface BsGroup {
  invoice_no: string
  rows: BsLineRow[]
}

export interface BsPdfData {
  report_date: string  // "2026-05-01"
  groups: BsGroup[]
}

const styles = StyleSheet.create({
  page: { padding: 16, fontSize: 7, fontFamily: 'NotoSansKR' },
  title: { fontSize: 14, fontWeight: 'bold' },
  approvalBox: {
    flexDirection: 'row',
    borderTop: 1,
    borderLeft: 1,
    width: 180,
    height: 36,
  },
  approvalCell: {
    width: '33.33%',
    borderRight: 1,
    borderBottom: 1,
    fontSize: 7,
    textAlign: 'center',
  },
  th: { fontSize: 7, fontWeight: 'bold', textAlign: 'center', borderRight: 1, padding: 2 },
  td: { fontSize: 7, textAlign: 'center', borderRight: 1, padding: 2 },
  row: { flexDirection: 'row' },
})

const COL_W = {
  date: '7%',
  inv: '10%',
  etd: '6%',
  item: '15%',
  thick: '5%',
  qty: '6%',
  fac: '8%',
  bUp: '8%',
  bAmt: '10%',
  buyer: '10%',
  sUp: '7%',
  sAmt: '8%',
}

function fmt(v: number | null | undefined): string {
  if (v == null) return '-'
  return new Intl.NumberFormat('ko-KR').format(v)
}

export function BsPdfDocument({ data }: { data: BsPdfData }): ReactElement {
  // Compute group subtotals + grand totals
  let totalQty = 0
  let totalBuy = 0
  let totalSell = 0

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Header — 결재란 3칸 + 타이틀 */}
        <View
          style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }]}
        >
          <View>
            <Text style={styles.title}>BUYING AND SELLING REPORT</Text>
            <Text style={{ fontSize: 8, marginTop: 8 }}>DATE: {data.report_date}</Text>
          </View>
          <View>
            <View style={styles.approvalBox}>
              <Text style={[styles.approvalCell, { paddingTop: 2 }]}>담당</Text>
              <Text style={[styles.approvalCell, { paddingTop: 2 }]}>차장</Text>
              <Text style={[styles.approvalCell, { paddingTop: 2, borderRight: 0 }]}>사장</Text>
            </View>
          </View>
        </View>

        {/* Column header */}
        <View
          style={[
            styles.row,
            { borderTop: 1, borderLeft: 1, borderRight: 1, backgroundColor: '#F3F4F6' },
          ]}
        >
          <Text style={[styles.th, { width: COL_W.date }]}>DATE</Text>
          <Text style={[styles.th, { width: COL_W.inv }]}>INV NO.</Text>
          <Text style={[styles.th, { width: COL_W.etd }]}>ETD</Text>
          <Text style={[styles.th, { width: COL_W.item }]}>ITEM</Text>
          <Text style={[styles.th, { width: COL_W.thick }]}>THICK.</Text>
          <Text style={[styles.th, { width: COL_W.qty }]}>{`Q'TY`}</Text>
          <Text style={[styles.th, { width: COL_W.fac }]}>FAC.</Text>
          <Text style={[styles.th, { width: COL_W.bUp }]}>U/PRICE(₩)</Text>
          <Text style={[styles.th, { width: COL_W.bAmt }]}>AMOUNT(₩)</Text>
          <Text style={[styles.th, { width: COL_W.buyer }]}>BUYER</Text>
          <Text style={[styles.th, { width: COL_W.sUp }]}>U/PRICE($)</Text>
          <Text style={[styles.th, { width: COL_W.sAmt, borderRight: 0 }]}>AMOUNT($)</Text>
        </View>

        {/* Lines + per-group subtotals */}
        {data.groups.map((g) => {
          let gQty = 0
          let gBuy = 0
          let gSell = 0
          return (
            <View key={g.invoice_no}>
              {g.rows.map((r, i) => {
                gQty += r.qty_m ?? 0
                gBuy += r.buying_amount ?? 0
                gSell += r.selling_amount ?? 0
                totalQty += r.qty_m ?? 0
                totalBuy += r.buying_amount ?? 0
                totalSell += r.selling_amount ?? 0
                const bg =
                  r.highlight_color === 'RED'
                    ? '#FEE2E2'
                    : r.line_type === 'COST'
                      ? '#EFF6FF'
                      : r.line_type === 'DOMESTIC'
                        ? '#FAF5FF'
                        : '#FFFFFF'
                const facBg = r.highlight_color === 'YELLOW' ? '#FEF3C7' : 'transparent'
                return (
                  <View
                    key={i}
                    style={[
                      styles.row,
                      { borderLeft: 1, borderRight: 1, borderBottom: 1, backgroundColor: bg },
                    ]}
                  >
                    <Text style={[styles.td, { width: COL_W.date }]}>{r.date ?? ''}</Text>
                    <Text style={[styles.td, { width: COL_W.inv }]}>
                      {i === 0 ? r.invoice_no ?? '' : ''}
                    </Text>
                    <Text style={[styles.td, { width: COL_W.etd }]}>{r.etd ?? ''}</Text>
                    <Text style={[styles.td, { width: COL_W.item, textAlign: 'left' }]}>
                      {r.item}
                      {r.special_note ? `  (${r.special_note})` : ''}
                    </Text>
                    <Text style={[styles.td, { width: COL_W.thick }]}>{r.thickness ?? ''}</Text>
                    <Text style={[styles.td, { width: COL_W.qty, textAlign: 'right' }]}>
                      {r.qty_m == null ? '' : fmt(r.qty_m)}
                    </Text>
                    <Text
                      style={[
                        styles.td,
                        { width: COL_W.fac, backgroundColor: facBg, textAlign: 'left' },
                      ]}
                    >
                      {r.factory ?? ''}
                    </Text>
                    <Text style={[styles.td, { width: COL_W.bUp, textAlign: 'right' }]}>
                      {fmt(r.buying_unit_price)}
                    </Text>
                    <Text style={[styles.td, { width: COL_W.bAmt, textAlign: 'right' }]}>
                      {fmt(r.buying_amount)}
                    </Text>
                    <Text style={[styles.td, { width: COL_W.buyer, textAlign: 'left' }]}>
                      {r.buyer ?? ''}
                    </Text>
                    <Text style={[styles.td, { width: COL_W.sUp, textAlign: 'right' }]}>
                      {r.line_type === 'COST' || r.line_type === 'DOMESTIC' ? '' : fmt(r.selling_unit_price)}
                    </Text>
                    <Text
                      style={[styles.td, { width: COL_W.sAmt, borderRight: 0, textAlign: 'right' }]}
                    >
                      {r.line_type === 'COST' || r.line_type === 'DOMESTIC' ? '' : fmt(r.selling_amount)}
                    </Text>
                  </View>
                )
              })}
              {/* Group subtotal */}
              <View
                style={[
                  styles.row,
                  {
                    borderLeft: 1,
                    borderRight: 1,
                    borderBottom: 1,
                    backgroundColor: '#F3F4F6',
                  },
                ]}
              >
                <Text style={[styles.td, { width: COL_W.date, fontWeight: 'bold' }]}>소계</Text>
                <Text style={[styles.td, { width: COL_W.inv }]}> </Text>
                <Text style={[styles.td, { width: COL_W.etd }]}> </Text>
                <Text style={[styles.td, { width: COL_W.item }]}> </Text>
                <Text style={[styles.td, { width: COL_W.thick }]}> </Text>
                <Text style={[styles.td, { width: COL_W.qty, textAlign: 'right', fontWeight: 'bold' }]}>
                  {fmt(gQty)}
                </Text>
                <Text style={[styles.td, { width: COL_W.fac }]}> </Text>
                <Text style={[styles.td, { width: COL_W.bUp }]}> </Text>
                <Text style={[styles.td, { width: COL_W.bAmt, textAlign: 'right', fontWeight: 'bold' }]}>
                  {fmt(gBuy)}
                </Text>
                <Text style={[styles.td, { width: COL_W.buyer }]}> </Text>
                <Text style={[styles.td, { width: COL_W.sUp }]}> </Text>
                <Text style={[styles.td, { width: COL_W.sAmt, borderRight: 0, textAlign: 'right', fontWeight: 'bold' }]}>
                  {fmt(gSell)}
                </Text>
              </View>
            </View>
          )
        })}

        {/* Grand total */}
        <View style={[styles.row, { borderLeft: 1, borderRight: 1, borderBottom: 1, backgroundColor: '#FFFBEB' }]}>
          <Text style={[styles.td, { width: COL_W.date, fontWeight: 'bold' }]}>합계</Text>
          <Text style={[styles.td, { width: COL_W.inv }]}> </Text>
          <Text style={[styles.td, { width: COL_W.etd }]}> </Text>
          <Text style={[styles.td, { width: COL_W.item }]}> </Text>
          <Text style={[styles.td, { width: COL_W.thick }]}> </Text>
          <Text style={[styles.td, { width: COL_W.qty, textAlign: 'right', fontWeight: 'bold' }]}>
            {fmt(totalQty)}
          </Text>
          <Text style={[styles.td, { width: COL_W.fac }]}> </Text>
          <Text style={[styles.td, { width: COL_W.bUp }]}> </Text>
          <Text style={[styles.td, { width: COL_W.bAmt, textAlign: 'right', fontWeight: 'bold' }]}>
            {fmt(totalBuy)}
          </Text>
          <Text style={[styles.td, { width: COL_W.buyer }]}> </Text>
          <Text style={[styles.td, { width: COL_W.sUp }]}> </Text>
          <Text style={[styles.td, { width: COL_W.sAmt, borderRight: 0, textAlign: 'right', fontWeight: 'bold' }]}>
            {fmt(totalSell)}
          </Text>
        </View>
      </Page>
    </Document>
  )
}
