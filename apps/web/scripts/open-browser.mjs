import { chromium } from '@playwright/test'
const browser = await chromium.launch({ headless: false, args: ['--window-size=1600,1000'] })
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
const page = await ctx.newPage()
await page.goto('http://localhost:3100/weekly')
console.log('Browser ready at localhost:3100. Log in, then leave it open.')
await new Promise(() => {})
