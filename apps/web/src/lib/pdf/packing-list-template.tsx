import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import type { ReactElement } from 'react'

/**
 * Packing List PDF (VNS-016 PDF 풀스캔 양식)
 * Commercial Invoice 16박스 헤더와 동일 + 라인 11컬럼 그리드
 * CPS = Compensation 보상 미터 / TOTAL 6합계
 */

export interface PackingRollRow {
  roll_no: string         // "NO.5"
  rolls_qty_m: number     // 25
  cps_qty_m: number       // 0.5
  total_qty_m: number     // 25.5
  net_weight_kg: number
  gross_weight_kg: number
  roll_count: number      // 1
}

export interface PackingGroup {
  po_order: string
  cm: string | null
  color: string
  pantone?: string | null
  order_qty: number
  rolls: PackingRollRow[]
}

export interface PackingPdfData {
  // Header (16-box, same shape as Commercial Invoice)
  shipper: { name: string; address: string; tel: string; fax: string }
  account_risk: { name: string; address: string }
  bl_consignee: { name: string; address: string }
  notify_party_text?: string

  port_of_loading: string
  final_destination: string
  forwarder?: string | null
  sailing_on?: string | null

  invoice_number: string
  invoice_date: string
  payment_term: string         // "By T/T 90 days after shipment"
  payment_term_extra: string   // "FOB HO CHI MINH"

  beneficiary: {
    bank_name: string
    bank_address: string
    account_no: string
    swift: string
  }
  remarks?: string             // "2026 APR PLAN"

  marks: {
    po_number?: string
    prd_code?: string
    material_code?: string
    size?: string
    color?: string
    qty?: string
    roll_no?: string
    net_weight?: string
    gross_weight?: string
    original_country: string
    shipping_mark: string
  }

  description_text: string     // "WOVEN FABRIC"
  groups: PackingGroup[]

  signed_by_email: string
}

const styles = StyleSheet.create({
  page: { padding: 16, fontSize: 8, fontFamily: 'NotoSansKR' },
  title: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: 'bold',
    paddingVertical: 4,
    borderTop: 1,
    borderBottom: 1,
    marginBottom: 4,
  },
  row: { flexDirection: 'row' },
  cell: { borderRight: 1, borderBottom: 1, padding: 3 },
  label: { fontSize: 7, color: '#666' },
  th: { fontSize: 7, fontWeight: 'bold', textAlign: 'center', borderRight: 1, padding: 2 },
  td: { fontSize: 8, textAlign: 'center', borderRight: 1, padding: 2 },
})

export function PackingListPdfDocument({ data }: { data: PackingPdfData }): ReactElement {
  // Compute totals across all groups
  let totalOrderQty = 0
  let totalRollsQty = 0
  let totalCps = 0
  let totalTotalQty = 0
  let totalNw = 0
  let totalGw = 0
  let totalRollCount = 0
  for (const g of data.groups) {
    totalOrderQty += g.order_qty
    for (const r of g.rolls) {
      totalRollsQty += r.rolls_qty_m
      totalCps += r.cps_qty_m
      totalTotalQty += r.total_qty_m
      totalNw += r.net_weight_kg
      totalGw += r.gross_weight_kg
      totalRollCount += r.roll_count
    }
  }

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Text style={styles.title}>PACKING LIST</Text>

        {/* 16-box header (compact) */}
        <View style={[styles.row, { borderTop: 1, borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '50%' }]}>
            <Text style={styles.label}>1. Shipper/Exporter</Text>
            <Text style={{ fontWeight: 'bold' }}>{data.shipper.name}</Text>
            <Text>{data.shipper.address}</Text>
            <Text>Tel: {data.shipper.tel}    Fax: {data.shipper.fax}</Text>
          </View>
          <View style={{ width: '50%' }}>
            <View style={[styles.cell, { width: '100%' }]}>
              <Text style={styles.label}>8. No. &amp; date of invoice</Text>
              <Text>{data.invoice_number}    {data.invoice_date}</Text>
            </View>
            <View style={[styles.cell, { width: '100%' }]}>
              <Text style={styles.label}>9. Payment term:</Text>
              <Text>* {data.payment_term}</Text>
              <Text>* {data.payment_term_extra}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '50%' }]}>
            <Text style={styles.label}>2. Account &amp; Risk of Messrs:</Text>
            <Text style={{ fontWeight: 'bold' }}>{data.account_risk.name}</Text>
            <Text>{data.account_risk.address}</Text>
          </View>
          <View style={[styles.cell, { width: '50%' }]}>
            <Text style={styles.label}>10. Bank info.:</Text>
            <Text>Bank Name: {data.beneficiary.bank_name}</Text>
            <Text>ADD: {data.beneficiary.bank_address}</Text>
            <Text>A/C No: {data.beneficiary.account_no}</Text>
            <Text>Swift Code: {data.beneficiary.swift}</Text>
          </View>
        </View>

        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '50%' }]}>
            <Text style={styles.label}>3. Consignee &amp; Notify Party</Text>
            <Text>B/L Consignee:</Text>
            <Text style={{ fontWeight: 'bold' }}>{data.bl_consignee.name}</Text>
            <Text>{data.bl_consignee.address}</Text>
          </View>
          <View style={[styles.cell, { width: '50%' }]}>
            <Text style={styles.label}>11. Remarks</Text>
            <Text>{data.remarks ?? ''}</Text>
          </View>
        </View>

        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>4. Port of loading</Text>
            <Text>{data.port_of_loading}</Text>
          </View>
          <View style={[styles.cell, { width: '30%' }]}>
            <Text style={styles.label}>5. Final destination</Text>
            <Text>{data.final_destination}</Text>
          </View>
          <View style={[styles.cell, { width: '50%' }]} />
        </View>
        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>6. Forwarder</Text>
            <Text>{data.forwarder ?? ''}</Text>
          </View>
          <View style={[styles.cell, { width: '30%' }]}>
            <Text style={styles.label}>7. Sailing on or about</Text>
            <Text>{data.sailing_on ?? ''}</Text>
          </View>
          <View style={[styles.cell, { width: '50%' }]} />
        </View>

        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>12. Marks and numbers of PKGS</Text>
            <Text>PO#: {data.marks.po_number ?? ''}</Text>
            <Text>PRD CODE: {data.marks.prd_code ?? ''}</Text>
            <Text>MATERIAL CODE: {data.marks.material_code ?? ''}</Text>
            <Text>SIZE: {data.marks.size ?? ''}</Text>
            <Text>COLOR: {data.marks.color ?? ''}</Text>
            <Text>Q'TY: {data.marks.qty ?? ''}</Text>
            <Text>ROLL NO.: {data.marks.roll_no ?? ''}</Text>
            <Text>N.W: {data.marks.net_weight ?? ''}</Text>
            <Text>G.W: {data.marks.gross_weight ?? ''}</Text>
            <Text>ORIGINAL COUNTRY: {data.marks.original_country}</Text>
            <Text>&lt;{data.marks.shipping_mark}&gt;</Text>
          </View>
          <View style={[styles.cell, { width: '30%' }]}>
            <Text style={styles.label}>13. Description of goods</Text>
            <Text>{data.description_text}</Text>
          </View>
          <View style={[styles.cell, { width: '50%' }]}>
            <Text style={styles.label}>14. Commodities:</Text>
          </View>
        </View>

        {/* Lines grid: 11 columns */}
        <View style={[styles.row, { borderLeft: 1, borderTop: 1, backgroundColor: '#F3F4F6' }]}>
          <Text style={[styles.th, { width: '14%' }]}>PO ORDER</Text>
          <Text style={[styles.th, { width: '8%' }]}>CM</Text>
          <Text style={[styles.th, { width: '14%' }]}>COLOR</Text>
          <Text style={[styles.th, { width: '7%' }]}>ORDER QTY</Text>
          <Text style={[styles.th, { width: '7%' }]}>ROLL NO</Text>
          <Text style={[styles.th, { width: '7%' }]}>{`ROLL'S Q'TY (MTS)`}</Text>
          <Text style={[styles.th, { width: '6%' }]}>CPS (MTS)</Text>
          <Text style={[styles.th, { width: '7%' }]}>TOTAL QTY (MTS)</Text>
          <Text style={[styles.th, { width: '8%' }]}>N/W (KGS)</Text>
          <Text style={[styles.th, { width: '8%' }]}>G/W (KGS)</Text>
          <Text style={[styles.th, { width: '6%', borderRight: 0 }]}>ROLL Q'TY</Text>
        </View>
        {data.groups.map((g, gi) =>
          g.rolls.map((r, ri) => (
            <View
              key={`${gi}-${ri}`}
              style={[styles.row, { borderLeft: 1, borderBottom: 1 }]}
            >
              <Text style={[styles.td, { width: '14%' }]}>{ri === 0 ? g.po_order : ''}</Text>
              <Text style={[styles.td, { width: '8%' }]}>{ri === 0 ? g.cm ?? '' : ''}</Text>
              <Text style={[styles.td, { width: '14%' }]}>
                {ri === 0 ? `${g.color}${g.pantone ? ' - ' + g.pantone : ''}` : ''}
              </Text>
              <Text style={[styles.td, { width: '7%' }]}>{ri === 0 ? g.order_qty : ''}</Text>
              <Text style={[styles.td, { width: '7%' }]}>{r.roll_no}</Text>
              <Text style={[styles.td, { width: '7%' }]}>{r.rolls_qty_m}</Text>
              <Text style={[styles.td, { width: '6%' }]}>{r.cps_qty_m}</Text>
              <Text style={[styles.td, { width: '7%' }]}>{r.total_qty_m}</Text>
              <Text style={[styles.td, { width: '8%' }]}>{r.net_weight_kg.toFixed(2)}</Text>
              <Text style={[styles.td, { width: '8%' }]}>{r.gross_weight_kg.toFixed(2)}</Text>
              <Text style={[styles.td, { width: '6%', borderRight: 0 }]}>{r.roll_count}</Text>
            </View>
          )),
        )}

        {/* TOTAL row */}
        <View
          style={[
            styles.row,
            { borderLeft: 1, borderBottom: 1, backgroundColor: '#FAFAFA', fontWeight: 'bold' },
          ]}
        >
          <Text style={[styles.td, { width: '14%', fontWeight: 'bold' }]}>TOTAL</Text>
          <Text style={[styles.td, { width: '8%' }]}> </Text>
          <Text style={[styles.td, { width: '14%' }]}> </Text>
          <Text style={[styles.td, { width: '7%', fontWeight: 'bold' }]}>{totalOrderQty}</Text>
          <Text style={[styles.td, { width: '7%' }]}> </Text>
          <Text style={[styles.td, { width: '7%', fontWeight: 'bold' }]}>{totalRollsQty}</Text>
          <Text style={[styles.td, { width: '6%', fontWeight: 'bold' }]}>{totalCps}</Text>
          <Text style={[styles.td, { width: '7%', fontWeight: 'bold' }]}>{totalTotalQty.toFixed(1)}</Text>
          <Text style={[styles.td, { width: '8%', fontWeight: 'bold' }]}>{totalNw.toFixed(2)}</Text>
          <Text style={[styles.td, { width: '8%', fontWeight: 'bold' }]}>{totalGw.toFixed(2)}</Text>
          <Text style={[styles.td, { width: '6%', borderRight: 0, fontWeight: 'bold' }]}>{totalRollCount}</Text>
        </View>

        {/* Footer */}
        <View style={{ marginTop: 6, padding: 4, borderTop: 1 }}>
          <Text style={{ fontSize: 7 }}>15. E-Mail: {data.signed_by_email}</Text>
          <Text style={{ fontSize: 7 }}>16. Signed by</Text>
        </View>
      </Page>
    </Document>
  )
}
