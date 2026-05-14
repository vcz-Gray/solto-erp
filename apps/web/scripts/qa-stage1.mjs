/**
 * Stage1 QA driver — full flow.
 *
 * 1) Reuse saved storage state (login was done previously)
 * 2) Upload JSB XLSX to /po
 * 3) Poll supabase po_files until the new row has status COMPLETED/PARSED
 * 4) Navigate /po/parse/<id>, click "Confirm → Weekly"
 * 5) Verify /weekly has rows
 */
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
// Inline .env loader (avoid extra dep)
import { readFileSync as _rfs } from 'node:fs'
for (const line of _rfs('.env', 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
}

const BASE = 'http://localhost:3100'
const RAW = process.argv[2] || '/Users/ty/Project/solto/documents/00_raw/mk 오더/각종 PO장 예시/(JSB) MMK FAL26 OUTLET MAINBUY ORDER SHEET(260131)SOLTO1 (1).xlsx'
const OUT = `/Users/ty/Project/solto/apps/web/test-results/qa-stage1-${RAW.split('/').pop().split('.').pop()}`
mkdirSync(OUT, { recursive: true })

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const log = (...a) => console.log('[qa]', ...a)

const storageStatePath = 'e2e/.auth/storage-state.json'
const hasStorage = existsSync(storageStatePath) && readFileSync(storageStatePath, 'utf8').length > 50

const browser = await chromium.launch({ headless: false, args: ['--window-size=1600,1000'] })
const ctx = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  storageState: hasStorage ? storageStatePath : undefined,
})
const page = await ctx.newPage()
page.on('pageerror', (e) => log('PAGE ERROR:', e.message))

log('→ /weekly to confirm login')
await page.goto(`${BASE}/weekly`, { waitUntil: 'domcontentloaded' })
if (/\/login|\/auth/.test(page.url())) {
  log('⚠️ Login required — type creds in the visible browser; waiting up to 5min')
  await page.waitForURL((u) => !/\/login|\/auth/.test(u.toString()), { timeout: 5 * 60_000 })
  await ctx.storageState({ path: storageStatePath })
  log('✓ logged in + storage saved')
}

// snapshot: max po_file id BEFORE upload (so we can detect the new row)
const { data: pre } = await sb.from('po_files').select('po_file_id, created_at').order('created_at', { ascending: false }).limit(1)
const preId = pre?.[0]?.po_file_id ?? null
log('pre latest po_files.id =', preId)

log('→ /po + upload (via filechooser)')
await page.goto(`${BASE}/po`, { waitUntil: 'networkidle' })
// Wait for the Upload PO button to be hydrated
const uploadBtn = page.getByRole('button', { name: /upload|업로드/i }).first()
await uploadBtn.waitFor({ state: 'visible', timeout: 15_000 })
await page.waitForTimeout(1500) // let React attach onClick / onChange
// Listen for server-action / supabase responses
page.on('response', async (resp) => {
  const u = resp.url()
  if (/po_files|uploadPoFile|\/api\//.test(u) && resp.status() >= 400) {
    log('  HTTP', resp.status(), u.slice(0, 120), '→', (await resp.text().catch(()=> '')).slice(0,200))
  }
})
const [chooser] = await Promise.all([
  page.waitForEvent('filechooser', { timeout: 10_000 }),
  uploadBtn.click(),
])
await chooser.setFiles(RAW)
log('  filechooser.setFiles done; waiting for new po_files row')

// poll DB for new row
let newRow = null
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 1500))
  const { data } = await sb
    .from('po_files')
    .select('po_file_id, original_filename, status, parse_method, parse_confidence, created_at')
    .order('created_at', { ascending: false })
    .limit(1)
  const row = data?.[0]
  if (row && row.po_file_id !== preId) { newRow = row; break }
}
if (!newRow) throw new Error('new po_files row not found within 180s')
log('  new po_files row:', newRow)

// poll until parse completes (status COMPLETED / parse_status PARSED)
let completed = newRow
for (let i = 0; i < 120; i++) {
  if (/COMPLET|PARSED|REVIEW|READY|SUCCESS/i.test(`${completed.status} ${completed.parse_confidence}`)) break
  if (/ERROR|FAIL/i.test(`${completed.status} ${completed.parse_confidence}`)) {
    throw new Error(`parse failed: status=${completed.status} parse_status=${completed.parse_confidence}`)
  }
  await new Promise((r) => setTimeout(r, 2000))
  const { data } = await sb.from('po_files').select('po_file_id, status, parse_confidence').eq("po_file_id", newRow.po_file_id).maybeSingle()
  if (data) completed = { ...completed, ...data }
}
log('  parse final:', { status: completed.status, parse_status: completed.parse_confidence })

log('→ /po/parse/' + newRow.po_file_id)
await page.goto(`${BASE}/po/parse/${newRow.po_file_id}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(4000) // wait for lines state hydration
await page.screenshot({ path: `${OUT}/10-parse-page.png`, fullPage: false })

// click the confirm-to-weekly button
const candidates = [/위클리/i, /Confirm.*Weekly/i, /Weekly/i, /확정/i, /승인/i]
let clicked = false
for (const re of candidates) {
  const btn = page.getByRole('button', { name: re }).first()
  if (await btn.count()) {
    const dis = await btn.isDisabled().catch(() => false)
    log('  found button', re, 'disabled=', dis)
    if (!dis) {
      await btn.click()
      clicked = true
      log('  clicked', re)
      break
    }
  }
}
if (!clicked) log('  ⚠️ no enabled confirm button found')

await page.waitForTimeout(4000)
await page.screenshot({ path: `${OUT}/11-after-confirm.png`, fullPage: false })
// Capture any sonner toast text
const toasts = await page.locator('[data-sonner-toast] [data-title], [data-sonner-toast]').allTextContents().catch(() => [])
log('  toasts after confirm:', toasts.slice(0, 5))

// verify sales_orders rows
const { count: soCount } = await sb
  .from('sales_orders')
  .select('order_id', { count: 'exact', head: true })
  .eq("po_file_id", newRow.po_file_id)
log('sales_orders linked to this PO:', soCount)

log('→ /weekly final')
await page.goto(`${BASE}/weekly`, { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2000)
await page.screenshot({ path: `${OUT}/12-weekly-final.png`, fullPage: true })
const rowsAfter = await page.locator('table tbody tr').count().catch(() => 0)
log('weekly tbody rows:', rowsAfter)

writeFileSync(`${OUT}/result.json`, JSON.stringify({
  po_file_id: newRow.po_file_id,
  filename: newRow.original_filename,
  final_status: completed.status,
  final_parse_status: completed.parse_confidence,
  sales_orders_inserted: soCount ?? 0,
  weekly_rows_visible: rowsAfter,
  ts: new Date().toISOString(),
}, null, 2))

log('✅ done. Result + screenshots in', OUT)
log('Browser stays open. Close it manually when done.')
await new Promise(() => {})
