import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import type { ReactElement } from 'react'

/**
 * Booking Request PDF (VNS-006 PDF 풀스캔 양식)
 * 4×2 헤더 + 운송 5컬럼 + 화물 3컬럼
 * 빨간 강조 8셀 (Shipper/Consignee/품명/INV/HS/Mark/FOB/Surrender)
 */
export interface BookingPdfData {
  shipper: { name: string; address: string; tel: string; fax: string }
  contact: { person: string; email: string; phone: string }
  consignee: { name: string; address: string; attn?: string; tel?: string }
  notify_party_text: string

  freight_terms: 'PREPAID' | 'COLLECT'
  bl_type: 'ORIGINAL' | 'SURRENDER' | 'SWB'
  service_type?: 'PORT_PORT' | 'PORT_DOOR'
  door_delivery_address?: string

  place_of_receipt?: string
  port_of_loading: string
  port_of_discharge: string
  place_of_delivery: string
  vessel_voyage?: string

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

  description: {
    woven_fabric: 'WOVEN FABRIC' | string
    invoice_number: string
    hs_code: string
    final_destination_note?: string
    bl_nature_code?: string
  }

  estimation: {
    roll_qty: number
    gross_weight_kg: number
    volume_cbm: number
  }

  booking_number?: string
  freight_account_no?: string
}

const RED = { color: '#DC2626', fontWeight: 'bold' as const }

const styles = StyleSheet.create({
  page: { padding: 18, fontSize: 8, fontFamily: 'NotoSansKR' },
  title: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: 'bold',
    paddingVertical: 4,
    borderTop: 1,
    borderBottom: 1,
    marginBottom: 4,
  },
  small: { fontSize: 7, color: '#666', marginBottom: 2 },
  row: { flexDirection: 'row' },
  cell: { borderRight: 1, borderBottom: 1, padding: 3, fontSize: 8 },
  label: { fontSize: 7, color: '#666' },
  bold: { fontWeight: 'bold' },
})

export function BookingPdfDocument({ data }: { data: BookingPdfData }): ReactElement {
  const flag = data.freight_terms === 'COLLECT' ? 'FREIGHT COLLECT AT DESTINATION' : 'FREIGHT PREPAID'
  const blLabel =
    data.bl_type === 'SURRENDER' ? 'Surrender' : data.bl_type === 'SWB' ? 'SWB' : 'Original'

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>BOOKING REQUEST</Text>
        <Text style={styles.small}>* Please use capital letter</Text>

        {/* Shipper / Right column */}
        <View style={[styles.row, { borderTop: 1, borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '52%' }]}>
            <Text style={styles.label}>Shipper:</Text>
            <Text style={RED}>{data.shipper.name}</Text>
            <Text>{data.shipper.address}</Text>
            <Text>Tel: {data.shipper.tel}    Fax: {data.shipper.fax}</Text>
          </View>
          <View style={{ width: '48%' }}>
            <View style={[styles.cell, { width: '100%' }]}>
              <Text style={styles.label}>BOOKING NUMBER:</Text>
              <Text>{data.booking_number ?? ''}</Text>
            </View>
            <View style={[styles.cell, { width: '100%' }]}>
              <Text style={styles.label}>E-mail or fax for B/L</Text>
              <Text>{data.contact.person} - {data.contact.email}</Text>
            </View>
            <View style={[styles.cell, { width: '100%' }]}>
              <Text style={styles.label}>Contact person: {data.contact.person}</Text>
              <Text>Tel & Fax No: Mobile: {data.contact.phone}</Text>
            </View>
            <View style={[styles.cell, { width: '100%' }]}>
              <Text style={styles.label}>Freight Prepaid / Collect:</Text>
              <Text style={RED}>{flag}</Text>
              <Text>Original / Surrender / SWB → <Text style={RED}>{blLabel}</Text></Text>
            </View>
          </View>
        </View>

        {/* Consignee / Notify Party */}
        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '52%' }]}>
            <Text style={styles.label}>Consignee:</Text>
            <Text style={RED}>{data.consignee.name}</Text>
            <Text>{data.consignee.address}</Text>
            {data.consignee.attn && <Text>Attn: {data.consignee.attn}</Text>}
            {data.consignee.tel && <Text>Tel: {data.consignee.tel}</Text>}
          </View>
          <View style={[styles.cell, { width: '48%' }]}>
            <Text style={styles.label}>Notify Party:</Text>
            <Text>{data.notify_party_text}</Text>
          </View>
        </View>

        {/* Transport row */}
        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>Place of Receipt:</Text>
            <Text>{data.place_of_receipt ?? ''}</Text>
          </View>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>Port of Loading:</Text>
            <Text>{data.port_of_loading}</Text>
          </View>
          <View style={[styles.cell, { width: '30%' }]}>
            <Text style={styles.label}>Vessel / Voyage:</Text>
            <Text>{data.vessel_voyage ?? ''}</Text>
          </View>
          <View style={[styles.cell, { width: '30%' }]}>
            <Text style={styles.label}>Service:</Text>
            <Text>{data.service_type === 'PORT_DOOR' ? 'Port/Door' : 'Port/Port'}</Text>
          </View>
        </View>
        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>Port of Discharge:</Text>
            <Text>{data.port_of_discharge}</Text>
          </View>
          <View style={[styles.cell, { width: '20%' }]}>
            <Text style={styles.label}>Place of Delivery:</Text>
            <Text>{data.place_of_delivery}</Text>
          </View>
          <View style={[styles.cell, { width: '60%' }]}>
            <Text style={styles.label}>Door Delivery Address (Port/Door)</Text>
            <Text>{data.door_delivery_address ?? ''}</Text>
          </View>
        </View>

        {/* Cargo: Marks / Description / Estimation */}
        <View style={[styles.row, { borderLeft: 1 }]}>
          <View style={[styles.cell, { width: '35%' }]}>
            <Text style={styles.label}>Marks &amp; Numbers:</Text>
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
            <Text style={RED}>&lt;{data.marks.shipping_mark}&gt;</Text>
            <View style={{ borderTop: 1, marginTop: 4, paddingTop: 2 }}>
              <Text style={RED}>FOB TERM</Text>
              <Text style={RED}>TELEX RELEASE/SURRENDER BILL</Text>
            </View>
          </View>
          <View style={[styles.cell, { width: '40%' }]}>
            <Text style={styles.label}>Description:</Text>
            <Text style={RED}>{data.description.woven_fabric}</Text>
            <Text style={RED}>INV NO.: {data.description.invoice_number}</Text>
            <Text style={RED}>HSCODE: {data.description.hs_code}</Text>
            {data.description.final_destination_note && (
              <Text>Final destination: {data.description.final_destination_note}</Text>
            )}
            {data.description.bl_nature_code && (
              <Text>BL Nature Code &quot;{data.description.bl_nature_code}&quot;</Text>
            )}
          </View>
          <View style={[styles.cell, { width: '25%' }]}>
            <Text style={[styles.label, { textAlign: 'center' }]}>ESTIMATION</Text>
            <View style={[styles.row, { borderTop: 1 }]}>
              <View style={{ width: '40%', borderRight: 1, padding: 2 }}>
                <Text style={[styles.label, { textAlign: 'center' }]}>ROLL Q'TY</Text>
                <Text style={{ textAlign: 'center' }}>{data.estimation.roll_qty}</Text>
              </View>
              <View style={{ width: '30%', borderRight: 1, padding: 2 }}>
                <Text style={[styles.label, { textAlign: 'center' }]}>G.W</Text>
                <Text style={{ textAlign: 'center' }}>{data.estimation.gross_weight_kg.toFixed(1)}</Text>
              </View>
              <View style={{ width: '30%', padding: 2 }}>
                <Text style={[styles.label, { textAlign: 'center' }]}>VOLUME</Text>
                <Text style={{ textAlign: 'center' }}>{data.estimation.volume_cbm.toFixed(2)}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}
