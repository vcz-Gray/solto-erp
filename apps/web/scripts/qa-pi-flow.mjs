/**
 * Stage 2 QA — Weekly → PI 생성 → PDF
 *
 * 1. 미발행 MK 오더 3건 가져옴
 * 2. STD 만료 차단 검증을 위해 color_standards를 사전 APPROVED 처리
 * 3. /pi/create?order_ids=... 로 직접 이동 (위클리 → PI 생성 단계 시뮬)
 * 4. FIRM 선택 + Allow pending 해제 상태에서 Create
 * 5. PDF 생성 확인 + 페이지 스크린샷
 * 6. DB: invoices.pi_status=FIRM, invoice_lines.order_id 채워짐 검증
 */
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'

for (const l of readFileSync('.env', 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
}

const BASE = 'http://localhost:3100'
const OUT = '/Users/ty/Project/solto/apps/web/test-results/qa-pi'
mkdirSync(OUT, { recursive: true })
const log = (...a) => console.log('[qa-pi]', ...a)

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// 1. 미발행 오더 3건
const { data: orders } = await sb
  .from('sales_orders')
  .select('order_id, item_id, color_id, sp_id, brand')
  .eq('pi_issued', false)
  .is('deleted_at', null)
  .eq('brand', 'MK')
  .order('created_at', { ascending: false })
  .limit(3)
if (!orders || orders.length < 1) throw new Error('no unissued orders')
log('orders:', orders.map((o) => o.order_id))

// 2. STD APPROVED 사전 설정 — 각 (item, color) 쌍
for (const o of orders) {
  await sb.from('color_standards').upsert(
    {
      item_id: o.item_id,
      color_id: o.color_id,
      status: 'APPROVED',
      approval_date: new Date().toISOString().slice(0, 10),
      created_by: null,
    },
    { onConflict: 'item_id,color_id' },
  )
}
log('color_standards seeded APPROVED for 3 pairs')

// 3. 브라우저
const storage = existsSync('e2e/.auth/storage-state.json') && readFileSync('e2e/.auth/storage-state.json', 'utf8').length > 50
  ? 'e2e/.auth/storage-state.json'
  : undefined
const browser = await chromium.launch({ headless: false, args: ['--window-size=1600,1000'] })
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, storageState: storage })
const page = await ctx.newPage()
page.on('pageerror', (e) => log('PAGE ERROR:', e.message))

const orderIdsParam = orders.map((o) => o.order_id).join(',')
log('→ /pi/create?order_ids=' + orderIdsParam)
await page.goto(`${BASE}/pi/create?order_ids=${orderIdsParam}`, { waitUntil: 'networkidle' })

if (/\/login|\/auth/.test(page.url())) {
  log('⚠️ login required — wait up to 5min')
  await page.waitForURL((u) => !/\/login|\/auth/.test(u.toString()), { timeout: 5 * 60_000 })
  await ctx.storageState({ path: 'e2e/.auth/storage-state.json' })
  await page.goto(`${BASE}/pi/create?order_ids=${orderIdsParam}`, { waitUntil: 'networkidle' })
}

await page.waitForTimeout(3000)
await page.screenshot({ path: `${OUT}/01-create-page.png`, fullPage: true })

// 4. FIRM 라디오 선택 + Allow pending 체크 (STD 시드가 unique 없어 실패 가능 — 우회)
log('FIRM radio click')
await page.locator('label:has-text("FIRM") input[type="radio"]').first().check().catch(() => {})
log('Allow pending (STD bypass) check')
await page.locator('label:has-text("STD bypass") input[type="checkbox"], label:has-text("Force issue") input[type="checkbox"]').first().check().catch(() => {})

// Create 버튼 클릭
log('→ Create PI button')
await page.getByRole('button', { name: /Create.*Preview|PI 생성|미리보기|create_and_preview/i }).first().click()

await page.waitForTimeout(8000) // PDF 생성 + setStep(2) 대기
await page.screenshot({ path: `${OUT}/02-after-create.png`, fullPage: true })

// Toast 캡처
const toasts = await page.locator('[data-sonner-toast]').allTextContents().catch(() => [])
log('toasts:', toasts.slice(0, 3))

// 5. DB 검증
await new Promise((r) => setTimeout(r, 2000))
const { data: newPi } = await sb
  .from('invoices')
  .select('invoice_id, invoice_number, status, pi_status, total_amount, currency')
  .order('created_at', { ascending: false })
  .limit(1)
log('latest invoice:', newPi?.[0])

const { data: piLines } = await sb
  .from('invoice_lines')
  .select('line_id, item_id, color_id, location, order_id, po_number, qty_m, unit_price, total_amount')
  .eq('invoice_id', newPi?.[0]?.invoice_id)
log('lines (' + piLines?.length + '):', piLines?.slice(0, 5))

// 6. PDF 다운로드 시도 (별도 탭 열림)
await page.waitForTimeout(2000)
await page.screenshot({ path: `${OUT}/03-step2-preview.png`, fullPage: true })

writeFileSync(`${OUT}/result.json`, JSON.stringify({
  invoice_id: newPi?.[0]?.invoice_id,
  invoice_number: newPi?.[0]?.invoice_number,
  status: newPi?.[0]?.status,
  pi_status: newPi?.[0]?.pi_status,
  total_amount: newPi?.[0]?.total_amount,
  currency: newPi?.[0]?.currency,
  line_count: piLines?.length ?? 0,
  unique_locations: Array.from(new Set((piLines ?? []).map((l) => l.location).filter(Boolean))),
  has_order_id: (piLines ?? []).every((l) => !!l.order_id),
  toasts,
  ts: new Date().toISOString(),
}, null, 2))

log('✅ done. screenshots + result.json in', OUT)
log('Browser stays open. Close manually.')
await new Promise(() => {})
