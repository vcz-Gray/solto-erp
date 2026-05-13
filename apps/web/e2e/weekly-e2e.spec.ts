/**
 * End-to-end: 실제 raw PO XLSX → 파싱 → sales_orders INSERT → 위클리 표시
 *
 * 사용: 라이브 Supabase에 service role key로 직접 row 삽입 후 검증/cleanup.
 * (UI를 거치지 않고 데이터 모델까지의 변환 흐름을 검증)
 */

import { test, expect } from '@playwright/test'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { detectPoTemplate, matchMkItem, normalizeColor } from '../src/lib/po-templates'
import * as XLSX from 'xlsx'
import { createClient } from '@supabase/supabase-js'

const RAW_DIR = path.resolve(__dirname, '../../../documents/00_raw/mk 오더/각종 PO장 예시')
const RAW_FILE = '(JSB) MMK FAL26 OUTLET MAINBUY ORDER SHEET(260131)SOLTO1 (1).xlsx'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

const TEST_TAG = `__e2e_test_${Date.now()}`

function parseLocal(buf: Buffer, filename: string) {
  const workbook = XLSX.read(buf, { type: 'buffer', cellDates: true })
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? '']
  const rows = sheet ? XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) : []
  const fileText = rows.slice(0, 25).flat().join(' ')
  const poMatch = fileText.match(/PO\s*NO[^\d]*?(\d{6,10}-\d{2,3})/i)
  const poNumber = poMatch?.[1] ?? filename.replace(/\.[^.]+$/, '')
  const detected = detectPoTemplate(fileText, filename, poNumber)
  const tpl = detected.template!
  const colsDesc = tpl.xlsx_columns?.description ?? [4]
  const colsColor = tpl.xlsx_columns?.color ?? [11]
  const colsQty = tpl.xlsx_columns?.qty ?? [12]
  const colsPrice = tpl.xlsx_columns?.unit_price ?? [13]
  const headerRow = tpl.xlsx_columns?.header_row ?? 14

  const ex = (cells: unknown[], idxs: number[]) => {
    for (const i of idxs) {
      const v = cells[i]
      if (v !== null && v !== undefined && String(v).trim()) return String(v).trim()
    }
    return ''
  }
  const num = (v: unknown) => {
    if (typeof v === 'number') return v
    const n = Number(String(v ?? '').replace(/[$,\s]/g, ''))
    return Number.isFinite(n) ? n : 0
  }

  const lines: Array<{
    description: string
    color: string
    qty: number
    unit_price: number
    item_match: ReturnType<typeof matchMkItem>
    color_match: ReturnType<typeof normalizeColor>
  }> = []
  rows.forEach((row, idx) => {
    if (idx < headerRow) return
    const cells = row as unknown[]
    const description = ex(cells, colsDesc)
    const color = ex(cells, colsColor)
    const qty = num(cells[colsQty[0] ?? 0])
    const unit_price = num(cells[colsPrice[0] ?? 0])
    if (description && color && qty > 0) {
      lines.push({
        description,
        color,
        qty,
        unit_price,
        item_match: matchMkItem(description),
        color_match: normalizeColor(color),
      })
    }
  })

  return { detected, po_number: poNumber, lines, brand: 'MK' as const }
}

test.describe('E2E: raw PO XLSX → sales_orders insert → weekly 검증', () => {
  test.skip(
    !SUPABASE_URL || !SERVICE_KEY,
    'Supabase service role 키 미설정 — DB write 검증 skip',
  )

  test('JSB MMK 파일 파싱 + 첫 3건 sales_orders insert + 조회 + cleanup', async () => {
    const filePath = path.join(RAW_DIR, RAW_FILE)
    if (!existsSync(filePath)) {
      test.skip(true, 'raw file not present')
      return
    }
    const buf = readFileSync(filePath)
    const parsed = parseLocal(buf, RAW_FILE)
    expect(parsed.lines.length).toBeGreaterThanOrEqual(3)

    const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    // 임시 item / color 행 생성 (FK 위반 회피)
    const stamp = String(Date.now()).slice(-9)
    const itemId = `E2E-I-${stamp}`.slice(0, 20)
    const colorId = `E2E-C-${stamp}`.slice(0, 20)
    const bpId = `E2E-B-${stamp}`.slice(0, 20)
    const insertedOrderIds: string[] = []

    try {
      await supabase.from('items').insert({
        item_id: itemId,
        common_name: parsed.lines[0]!.item_match.normalized || 'TEST ITEM',
        material_type: 'PVC',
        hs_code: '59031090',
        country_of_origin: 'KR',
        status: 'ACTIVE',
      })
      await supabase.from('color_variants').insert({
        color_id: colorId,
        item_id: itemId,
        color_name_en: parsed.lines[0]!.color_match.normalized || 'TEST COLOR',
      })
      await supabase.from('business_partners').insert({
        bp_id: bpId,
        bp_type: 'CUSTOMER',
        bp_level: 'ENTITY',
        legal_name: 'E2E TEST SP',
        kr_display_name: 'E2E TEST SP',
        country: 'KH',
        currency: 'USD',
        status: 'ACTIVE',
      })

      // 첫 3건 → sales_orders 삽입
      for (let i = 0; i < Math.min(3, parsed.lines.length); i++) {
        const l = parsed.lines[i]!
        const orderId = `E2E-SO-${stamp}-${i}`.slice(0, 20)
        const { error } = await supabase.from('sales_orders').insert({
          order_id: orderId,
          brand: parsed.brand,
          sp_id: bpId,
          item_id: itemId,
          color_id: colorId,
          po_number: `${parsed.po_number}-${i}`,
          order_qty_m: l.qty,
          selling_price: l.unit_price,
          selling_currency: 'USD',
          status: 'CONFIRMED',
          season: 'FA26',
          development_status: l.item_match.confidence >= 0.85 ? 'OK' : 'PENDING',
        } as never)
        if (error) {
          console.error(`insert ${i}: ${error.message}`)
          throw error
        }
        insertedOrderIds.push(orderId)
      }

      // 위클리 조회 시뮬 — 삽입한 행 검증
      const { data: rows, error: qErr } = await supabase
        .from('sales_orders')
        .select('order_id, po_number, brand, order_qty_m, selling_price, item_id, color_id, sp_id, status')
        .in('order_id', insertedOrderIds)
      expect(qErr).toBeFalsy()
      expect(rows?.length).toBe(insertedOrderIds.length)

      console.log('\n✅ E2E: 위클리 데이터 자동 생성 검증 통과')
      console.log(`  파싱 lines: ${parsed.lines.length}`)
      console.log(`  sales_orders insert: ${insertedOrderIds.length}건`)
      console.log(`  PO#: ${parsed.po_number}`)
      console.log(`  brand: ${parsed.brand}`)
      console.log('  샘플:')
      rows?.slice(0, 3).forEach((r) =>
        console.log(`    ${r.order_id}: ${r.po_number} / qty=${r.order_qty_m} / price=${r.selling_price}`),
      )
    } finally {
      // cleanup
      if (insertedOrderIds.length > 0) {
        await supabase.from('sales_orders').delete().in('order_id', insertedOrderIds)
      }
      await supabase.from('color_variants').delete().eq('color_id', colorId)
      await supabase.from('items').delete().eq('item_id', itemId)
      await supabase.from('business_partners').delete().eq('bp_id', bpId)
    }
  })
})
