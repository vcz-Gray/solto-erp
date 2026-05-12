/**
 * Stage 1 (PO → Weekly → PI) Smoke E2E
 *
 * 목적: P1~P4 구현이 운영 환경에서 깨지지 않고 라우팅/렌더링되는지 확인.
 * 인증 흐름은 비활성화된 dev 모드 또는 사전 로그인 storage state 가정.
 *
 * 실행:
 *   npx playwright test e2e/stage1.spec.ts
 *   env: PLAYWRIGHT_BASE_URL (기본 http://localhost:3000)
 */

import { test, expect, type Page } from '@playwright/test'

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'

async function gotoIfLoggedIn(page: Page, path: string) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
  // 로그인 페이지로 리다이렉트되면 skip
  if (page.url().includes('/login') || page.url().includes('/auth')) {
    test.skip(true, 'Login required — set up auth storage state to run')
  }
}

test.describe('Stage 1 — PO 관리 (/po)', () => {
  test('PO 목록 페이지 로드 + 핵심 UI 요소', async ({ page }) => {
    await gotoIfLoggedIn(page, '/po')
    await expect(page).toHaveURL(/\/po/)
    // 핵심 액션: 수동 업로드 + Gmail 동기화
    await expect(page.getByRole('button', { name: /업로드|Upload/i }).first()).toBeVisible({ timeout: 15_000 })
    // 상태 KPI 5종 (PENDING/PARSING/PARSED/CONFIRMED/FAILED) 중 최소 일부
    const body = await page.textContent('body')
    expect(body).toMatch(/PENDING|대기/i)
  })
})

test.describe('Stage 1 — 통합 위클리 (/weekly) P2 검증', () => {
  test('위클리 페이지 로드 + 컬럼 설정 모달 + 프리셋', async ({ page }) => {
    await gotoIfLoggedIn(page, '/weekly')
    await expect(page).toHaveURL(/\/weekly/)

    // 프리셋 드롭다운
    const presetSelect = page.locator('select').filter({ hasText: /프리셋|Preset/i }).first()
    if (await presetSelect.count()) {
      await expect(presetSelect).toBeVisible({ timeout: 15_000 })
    }

    // 컬럼 설정 버튼
    const configBtn = page.getByRole('button', { name: /컬럼 설정|Columns?/i }).first()
    await expect(configBtn).toBeVisible({ timeout: 15_000 })
    await configBtn.click()

    // 모달 안의 그룹 (A~F)
    await expect(page.getByText(/식별|Identity/i).first()).toBeVisible({ timeout: 10_000 })
    // 고정 컬럼 표식
    const stickyHint = page.getByText(/🔒/).first()
    if (await stickyHint.count()) await expect(stickyHint).toBeVisible()

    // 닫기
    await page.keyboard.press('Escape')
  })

  test('위클리 sticky 컬럼 검증 — status/brand/sp/item/color', async ({ page }) => {
    await gotoIfLoggedIn(page, '/weekly')
    // 테이블 헤더에 5개 고정 컬럼이 보임
    const expected = ['Status', 'Brand', 'SP', 'Item', 'Color']
    for (const label of expected) {
      const cell = page.getByRole('columnheader', { name: new RegExp(label, 'i') }).first()
      const ko = page.getByText(new RegExp(label === 'SP' ? '거래선|SP' : label, 'i')).first()
      // 둘 중 하나는 보여야 함
      const found = (await cell.count()) > 0 || (await ko.count()) > 0
      expect(found, `column ${label} visible`).toBeTruthy()
    }
  })
})

test.describe('Stage 1 — PI 관리 (/pi) P3·P4 검증', () => {
  test('PI 목록 페이지 로드', async ({ page }) => {
    await gotoIfLoggedIn(page, '/pi')
    await expect(page).toHaveURL(/\/pi/)
    // 목록 또는 빈 상태
    const has = await page.getByText(/PI|Proforma|발행|Issued/i).count()
    expect(has).toBeGreaterThan(0)
  })

  test('PI 생성 페이지 + STD 만료/미컨펌 배지', async ({ page }) => {
    await gotoIfLoggedIn(page, '/pi/create')
    await expect(page).toHaveURL(/\/pi\/create/)
    // STD 상태 컬럼 헤더 또는 배지
    const stdBadges = page.getByText(/STD 만료|STD 미컨펌|APPROVED/i)
    // 데이터가 있을 때만 배지가 노출되므로 count == 0도 허용
    if (await stdBadges.count()) {
      await expect(stdBadges.first()).toBeVisible()
    }
  })
})
