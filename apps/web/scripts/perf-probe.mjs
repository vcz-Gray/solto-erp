/**
 * Page load timing probe — for each route, measure:
 *   - TTFB (time-to-first-byte = navigation response time)
 *   - DOMContentLoaded
 *   - First substantive render (load event)
 *   - Time until React Query 'idle' (no pending queries) — approximated by
 *     waiting for network idle (no req for 500ms)
 *
 * Uses existing storage state for login.
 */
import { chromium } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'

const BASE = 'http://localhost:3100'
const STORAGE = 'e2e/.auth/storage-state.json'

// Load .env for SUPABASE_URL (used only if we need to invalidate cache)
for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
}

const ROUTES = [
  '/',                                 // dashboard
  '/weekly',
  '/po',
  '/pi',
  '/product-codes',
  '/development/dev-chart',
  '/development/std-list',
  '/development/trials',
  '/quality/tests',
  '/inventory/ml',
  '/finance/bs',
  '/finance/receivables',
  '/master/prices',
  '/shipment',
  '/shipment/invoice',
  '/production/stpo',
  '/notifications',
]

if (!existsSync(STORAGE)) {
  console.error('No storage-state.json — login first via QA flow.')
  process.exit(1)
}

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ storageState: STORAGE })
const page = await context.newPage()

const results = []

for (const route of ROUTES) {
  const url = BASE + route
  // cold: brand-new context per route is fair-ish, but session state matters.
  // For navigation perf, navigate from same context — closer to real usage.
  const t0 = Date.now()
  let ttfbMs = -1
  let domReadyMs = -1
  let loadMs = -1
  let networkIdleMs = -1

  page.once('response', (resp) => {
    if (resp.url() === url || resp.url() === url + '/') {
      ttfbMs = Date.now() - t0
    }
  })

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
    domReadyMs = Date.now() - t0
    await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {})
    loadMs = Date.now() - t0
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
    networkIdleMs = Date.now() - t0
  } catch (e) {
    results.push({ route, error: e.message, ttfbMs, domReadyMs, loadMs, networkIdleMs })
    continue
  }

  // Count page-level errors
  const consoleErrors = []
  page.on('pageerror', (e) => consoleErrors.push(e.message))

  results.push({
    route,
    ttfbMs,
    domReadyMs,
    loadMs,
    networkIdleMs,
    totalMs: Date.now() - t0,
  })
  console.log(`[perf] ${route.padEnd(28)} ttfb=${String(ttfbMs).padStart(4)}ms  dom=${String(domReadyMs).padStart(4)}ms  load=${String(loadMs).padStart(5)}ms  idle=${String(networkIdleMs).padStart(5)}ms`)
}

await browser.close()

// Summary
console.log('\n=== Summary (sorted by networkIdle desc) ===')
results.sort((a, b) => (b.networkIdleMs || 0) - (a.networkIdleMs || 0))
for (const r of results) {
  console.log(`${r.route.padEnd(28)} idle=${String(r.networkIdleMs).padStart(5)}ms  ttfb=${String(r.ttfbMs).padStart(4)}ms  dom=${String(r.domReadyMs).padStart(4)}ms`)
}
