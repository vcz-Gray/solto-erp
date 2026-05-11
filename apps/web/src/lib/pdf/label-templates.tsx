/**
 * 라벨 PDF 템플릿 — 브랜드별 3종 + Submission Form
 * 원천: MKD-011 / COD-003 / COD-002 / COD __ai-needs #1
 */

import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import type { ReactElement } from 'react'

export interface LabelData {
  brand: 'MK' | 'COACH' | 'KS'
  material: string
  cm_number?: string | null
  cross_app_cm?: string | null
  short_name?: string | null
  supplier_article_no?: string | null
  color_name: string
  p_code?: string | null
  season: string
  division?: string | null
  fob_price?: number | null
  currency?: string | null
  comment?: string | null
  approval_status?: string | null
  date_sent: string
  rms_name?: string | null
  fabric_content?: string | null
}

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 9, fontFamily: 'NotoSansKR' },
  mkGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  mkLabel: { width: '49%', border: '1pt solid #000', padding: 8, minHeight: 220, marginBottom: 6, marginRight: '1%' },
  mkHeader: { textAlign: 'center', fontSize: 10, fontWeight: 'bold', marginBottom: 2 },
  mkSubHeader: { textAlign: 'center', fontSize: 9, marginBottom: 8 },
  row: { flexDirection: 'row', marginTop: 4 },
  label: { fontWeight: 'bold', width: 72 },
  value: { flex: 1 },
  coachBox: { border: '1pt solid #000', padding: 12, marginBottom: 12 },
  coachTitle: { fontSize: 12, fontWeight: 'bold', marginBottom: 4 },
  coachSubtitle: { fontSize: 10, marginBottom: 10 },
  ksBox: { border: '1.5pt solid #000', padding: 14, marginBottom: 12 },
  ksTitle: { fontSize: 14, fontWeight: 'bold', textAlign: 'center', marginBottom: 14 },
  field: { flexDirection: 'row', borderBottom: '0.5pt solid #999', paddingVertical: 4 },
  fieldLabel: { fontWeight: 'bold', width: 130 },
  trialTable: { marginTop: 10, border: '1pt solid #000' },
  trialHeader: { flexDirection: 'row', backgroundColor: '#eee' },
  trialCell: { flex: 1, padding: 4, borderRight: '0.5pt solid #999', borderTop: '0.5pt solid #999', minHeight: 22, fontSize: 8 },
})

export function MkLabelDocument({ data }: { data: LabelData }): ReactElement {
  const six = Array.from({ length: 6 }, (_, i) => i)
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.mkGrid}>
          {six.map((i) => (
            <View key={i} style={styles.mkLabel}>
              <Text style={styles.mkHeader}>MICHAEL MICHAEL KORS</Text>
              <Text style={styles.mkSubHeader}>PRODUCTION COLOR APPROVAL</Text>
              <View style={styles.row}><Text style={styles.label}>DATE:</Text><Text style={styles.value}>{data.date_sent}</Text></View>
              <View style={styles.row}><Text style={styles.label}>SEASON:</Text><Text style={styles.value}>{data.season}</Text></View>
              <View style={styles.row}><Text style={styles.label}>MATERIAL:</Text><Text style={styles.value}>{data.material}</Text></View>
              <View style={styles.row}><Text style={styles.label}>COLOR:</Text><Text style={styles.value}>{data.color_name}</Text></View>
              {data.comment && <View style={styles.row}><Text style={styles.label}>COMMENTS:</Text><Text style={styles.value}>{data.comment}</Text></View>}
              <View style={{ ...styles.row, marginTop: 10 }}><Text style={styles.label}>SUBMIT</Text></View>
              <View style={styles.row}>
                <View style={styles.trialCell}><Text>1ST</Text></View>
                <View style={styles.trialCell}><Text>2ND</Text></View>
                <View style={styles.trialCell}><Text>3RD</Text></View>
                <View style={styles.trialCell}><Text>4TH</Text></View>
              </View>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  )
}

export function CoachLabelDocument({ data }: { data: LabelData }): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.coachBox}>
          <Text style={styles.coachTitle}>COACH</Text>
          <Text style={styles.coachSubtitle}>DEVELOPMENT: COLOR APPROVAL</Text>
          <View style={styles.field}><Text style={styles.fieldLabel}>DATE SENT:</Text><Text>{data.date_sent}</Text></View>
          {data.division && <View style={styles.field}><Text style={styles.fieldLabel}>RETAIL/OUTLET:</Text><Text>{data.division}</Text></View>}
          <View style={styles.field}><Text style={styles.fieldLabel}>SEASON/YEAR:</Text><Text>{data.season}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>CM NUMBER:</Text><Text>{data.cm_number ?? '-'}{data.cross_app_cm ? ` (Cross app: ${data.cross_app_cm})` : ''}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>FULL COLOR NAME:</Text><Text>{data.color_name}{data.p_code ? ` - ${data.p_code}` : ''}</Text></View>
          {data.fob_price ? <View style={styles.field}><Text style={styles.fieldLabel}>PRICE (FOB/M):</Text><Text>{data.currency ?? 'USD'} ${data.fob_price.toFixed(2)}</Text></View> : null}
          {data.short_name && <View style={styles.field}><Text style={styles.fieldLabel}>SHORT NAME:</Text><Text>{data.short_name}</Text></View>}
          <View style={styles.field}><Text style={styles.fieldLabel}>RMS NAME:</Text><Text>{data.rms_name ?? 'SOLTO INDUSTRIES CO., LTD'}</Text></View>
          {data.supplier_article_no && <View style={styles.field}><Text style={styles.fieldLabel}>SUPPLIER ARTICLE NO.:</Text><Text>{data.supplier_article_no}</Text></View>}
          {data.fabric_content && <View style={styles.field}><Text style={styles.fieldLabel}>(FACE) FABRIC CONTENT:</Text><Text>{data.fabric_content}</Text></View>}
        </View>
      </Page>
    </Document>
  )
}

export function KsLabelDocument({ data }: { data: LabelData }): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.ksBox}>
          <Text style={styles.ksTitle}>Kate Spade BULK Standard Approval</Text>
          <View style={styles.field}><Text style={styles.fieldLabel}>CM# / COLOR NAME:</Text><Text>{data.cm_number ?? '-'} / {data.color_name}{data.p_code ? ` (${data.p_code})` : ''}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>RMS Name:</Text><Text>{data.rms_name ?? 'Solto Industries Co., LTD'}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>Material Description:</Text><Text>{data.material}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>Season/Year:</Text><Text>{data.season}</Text></View>
          {data.division && <View style={styles.field}><Text style={styles.fieldLabel}>Division:</Text><Text>{data.division}</Text></View>}
          {data.approval_status && <View style={styles.field}><Text style={styles.fieldLabel}>Approval Status:</Text><Text>{data.approval_status}</Text></View>}
        </View>
      </Page>
    </Document>
  )
}

export function CoachSubmissionFormDocument({ data }: { data: LabelData }): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.coachBox}>
          <Text style={styles.coachTitle}>COACH</Text>
          <Text style={styles.coachSubtitle}>SUBMISSION FORM</Text>
          <View style={styles.field}><Text style={styles.fieldLabel}>SUBMITTED BY:</Text><Text>{data.rms_name ?? 'SOLTO INDUSTRIES CO., LTD'}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>DATE:</Text><Text>{data.date_sent}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>SEASON:</Text><Text>{data.season}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>CM#:</Text><Text>{data.cm_number ?? '-'}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>MATERIAL:</Text><Text>{data.material}</Text></View>
          <View style={styles.field}><Text style={styles.fieldLabel}>COLOR:</Text><Text>{data.color_name}{data.p_code ? ` - ${data.p_code}` : ''}</Text></View>
          {data.supplier_article_no && <View style={styles.field}><Text style={styles.fieldLabel}>SUPPLIER ARTICLE:</Text><Text>{data.supplier_article_no}</Text></View>}
        </View>

        <View style={styles.trialTable}>
          <View style={styles.trialHeader}>
            <View style={styles.trialCell}><Text>SUBMISSION</Text></View>
            <View style={styles.trialCell}><Text>DATE SENT</Text></View>
            <View style={styles.trialCell}><Text>RESULT</Text></View>
            <View style={styles.trialCell}><Text>COMMENTS</Text></View>
          </View>
          {['1ST', '2ND', '3RD', '4TH'].map((r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              <View style={styles.trialCell}><Text>{r}</Text></View>
              <View style={styles.trialCell} />
              <View style={styles.trialCell} />
              <View style={styles.trialCell} />
            </View>
          ))}
        </View>
      </Page>
    </Document>
  )
}

export function getLabelDocument(
  template: 'MK' | 'COACH' | 'KS' | 'COACH_SUBMISSION',
  data: LabelData,
): ReactElement {
  switch (template) {
    case 'MK': return <MkLabelDocument data={data} />
    case 'COACH': return <CoachLabelDocument data={data} />
    case 'KS': return <KsLabelDocument data={data} />
    case 'COACH_SUBMISSION': return <CoachSubmissionFormDocument data={data} />
  }
}
