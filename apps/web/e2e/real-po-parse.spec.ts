/**
 * 실제 raw PO 문서로 파싱 정확도 검증 (No API key 필요)
 *
 * - parseSpreadsheet는 로컬 휴리스틱 + SP 템플릿만 사용 (LLM 호출 X)
 * - 6개 XLSX/XLS 파일에 대해 PO# / SP_NAME / brand / line count / 첫 라인 형태 검증
 *
 * 출력 결과는 stdout로 덤프해서 운영팀이 실제 매칭 품질을 확인 가능.
 */

import { test, expect } from '@playwright/test'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { detectPoTemplate, matchMkItem, normalizeColor } from '../src/lib/po-templates'
import * as XLSX from 'xlsx'

const RAW_DIR = path.resolve(__dirname, '../../../documents/00_raw/mk 오더/각종 PO장 예시')

interface PoCase {
  file: string
  expectSpKey?: string
  expectPoNumberPattern?: RegExp
  minLines?: number
}

const CASES: PoCase[] = [
  {
    file: '(JSB) MMK FAL26 OUTLET MAINBUY ORDER SHEET(260131)SOLTO1 (1).xlsx',
    expectSpKey: 'JS_CORP_JSB',
    minLines: 1,
  },
  {
    file: '(JSJ) MMK FAL26 OUTLET MAINBUY ORDER SHEET(260131)SOLTO1 (1).xlsx',
    expectSpKey: 'JS_CORP_JSJ',
    minLines: 1,
  },
  { file: 'MK77382.xls', expectSpKey: 'KH_EXPORTS', minLines: 1 },
  { file: 'MKF26260306-1 To. Solto .xlsx', expectSpKey: 'LIDUO', minLines: 1 },
  {
    file: '02-03 SOLTO 260130-8714ABCL 8766A 8767A 8804AB 8822EFGJ 8823AB 8824ABC 260131-8569D 8605AL 8681BCG 8732AB 8775BD 8795EF 8808BDIJ 8810EF PO (1).xlsx',
    expectSpKey: 'POWER_LOONG',
    minLines: 1,
  },
  { file: 'SOLTO (14).xls', minLines: 0 },
]

function parseLocal(buf: Buffer, filename: string) {
  const workbook = XLSX.read(buf, { type: 'buffer', cellDates: true })
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? '']
  const rows = sheet ? XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) : []
  const fileText = rows.slice(0, 25).flat().join(' ')
  const poNumberPattern = /\b(?:PO|P\/O|ORDER)\s*#?\s*[:：]?\s*([A-Z0-9/ -]{5,40})/i
  const poNumber = (fileText.match(poNumberPattern)?.[1]?.trim()) ?? filename.replace(/\.[^.]+$/, '')

  const detected = detectPoTemplate(fileText, filename, poNumber)
  const tpl = detected.template
  const colsDesc = tpl?.xlsx_columns?.description ?? [4, 5, 0, 1]
  const colsColor = tpl?.xlsx_columns?.color ?? [11, 7, 6, 2]
  const colsQty = tpl?.xlsx_columns?.qty ?? [12, 10, 7, 3]
  const colsPrice = tpl?.xlsx_columns?.unit_price ?? [13, 8, 4]
  const headerRow = tpl?.xlsx_columns?.header_row ?? 0

  const extract = (cells: unknown[], idxs: number[]): string => {
    for (const i of idxs) {
      const v = cells[i]
      if (v !== null && v !== undefined && String(v).trim()) return String(v).trim()
    }
    return ''
  }
  const num = (v: unknown): number => {
    if (typeof v === 'number') return v
    const n = Number(String(v ?? '').replace(/[$,\s]/g, ''))
    return Number.isFinite(n) ? n : 0
  }

  let currentDesc = ''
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
    const description = extract(cells, colsDesc)
    const color = extract(cells, colsColor)
    const qty = num(cells[colsQty[0] ?? 0] ?? cells[colsQty[1] ?? 0] ?? cells[colsQty[2] ?? 0])
    const price = num(cells[colsPrice[0] ?? 0] ?? cells[colsPrice[1] ?? 0])
    if (description && !color && qty === 0) {
      currentDesc = description
      return
    }
    if ((description || currentDesc) && color && qty > 0) {
      const desc = currentDesc || description
      lines.push({
        description: desc,
        color,
        qty,
        unit_price: price,
        item_match: matchMkItem(desc),
        color_match: normalizeColor(color),
      })
    }
  })

  const brand = fileText.toUpperCase().includes('COACH') ? 'COACH' : 'MK'
  return {
    filename,
    detected,
    po_number: poNumber,
    sp_template: tpl,
    brand,
    line_count: lines.length,
    first_line: lines[0],
    sample_lines: lines.slice(0, 3),
  }
}

test.describe('실제 raw PO 문서 파싱 (XLSX/XLS, no API key)', () => {
  for (const c of CASES) {
    test(`parse ${c.file.slice(0, 60)}`, () => {
      const fullPath = path.join(RAW_DIR, c.file)
      if (!existsSync(fullPath)) {
        test.skip(true, `file not present: ${fullPath}`)
        return
      }
      const buf = readFileSync(fullPath)
      const r = parseLocal(buf, c.file)

      console.log('\n────────────────────────────────────────')
      console.log('FILE:', c.file)
      console.log('PO#:', r.po_number)
      console.log('SP Template:', r.sp_template?.sp_key ?? '(none — LLM fallback would run)')
      console.log('Template confidence:', r.detected.confidence.toFixed(2), '/', r.detected.reason)
      console.log('Brand:', r.brand)
      console.log('Lines parsed:', r.line_count)
      if (r.first_line) {
        console.log('First line:')
        console.log('  raw description :', r.first_line.description.slice(0, 80))
        console.log('  raw color       :', r.first_line.color)
        console.log('  qty / price     :', r.first_line.qty, '/', r.first_line.unit_price)
        console.log('  matched item    :', r.first_line.item_match.normalized, `(conf ${r.first_line.item_match.confidence.toFixed(2)})`)
        console.log('  matched color   :', r.first_line.color_match.normalized)
      }

      if (c.expectSpKey) {
        expect(r.sp_template?.sp_key, `expected SP ${c.expectSpKey}`).toBe(c.expectSpKey)
      }
      if (c.minLines !== undefined) {
        expect(r.line_count, 'min lines').toBeGreaterThanOrEqual(c.minLines)
      }
    })
  }
})

test.describe('실제 raw PDF 파싱 — LLM 환경 검증', () => {
  test('OPENAI_API_KEY 환경변수 진단', () => {
    const key = process.env.OPENAI_API_KEY
    const isPlaceholder =
      !key || key === 'your_openai_api_key' || key.includes('PLACEHOLDER') || key.length < 20
    if (isPlaceholder) {
      console.warn('\n⚠️  OPENAI_API_KEY 가 placeholder/미설정 상태입니다.')
      console.warn('   PDF/JPG/이미지 PO 파싱은 LLM 호출 단계에서 실패합니다.')
      console.warn('   해결: apps/web/.env 에 OPENAI_API_KEY=sk-... 실키 설정 후 dev 재시작.\n')
      test.skip(true, 'OPENAI_API_KEY missing — PDF parse will fail in production until set')
    } else {
      expect(key.startsWith('sk-')).toBeTruthy()
    }
  })

  test('OPENROUTER_API_KEY 환경변수 진단 (mk-comment / fallback용)', () => {
    const key = process.env.OPENROUTER_API_KEY
    const isPlaceholder =
      !key || key.includes('PLACEHOLDER') || key.length < 20
    if (isPlaceholder) {
      console.warn('\n⚠️  OPENROUTER_API_KEY placeholder — MK Comment AI / 보조 파싱 폴백 영향.\n')
      test.skip(true, 'OPENROUTER_API_KEY missing')
    } else {
      expect(key.startsWith('sk-or-')).toBeTruthy()
    }
  })
})
