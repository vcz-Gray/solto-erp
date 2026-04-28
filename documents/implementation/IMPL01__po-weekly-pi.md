# IMPL01: PO 관리 → 통합 위클리 → PI 발행 + 단가 관리 구현 계획서

> **목적**: 현재 mock으로 퍼블리싱된 4개 화면(`/po`, `/po/parse`, `/weekly`, `/pi`) 및 전제조건인 `/master/prices`를 **프로덕션 품질**로 재구현하기 위한 단계별 실행 계획.
>
> **원칙**: D09 스펙 100% + D08 38필드 완전 + D10 표준 인프라 채택 + 라이브 56테이블 DB 직접 연결. mock 폐기, 부분 구현 금지.

---

## 1. 현재 상태 평가

### 1.1 화면 4개 + 가격 관리: D09 스펙 대비 갭

| 화면 | URL | 파일 | 현재 수준 | D09 스펙 대비 누락 |
|---|---|---|---|---|
| PO 관리 | `/po` | `app/(dashboard)/po/page.tsx` | 목업 — 6건 하드코딩, 모든 액션 no-op | 업로드 핸들러, Gmail 동기화, 필터(상태/기간/SP), 페이지네이션, Realtime 상태 갱신, 파싱 실패 상세, 에러 토스트, 권한 게이팅 (R01/R02/R16) |
| PO 파싱 | `/po/parse` | `app/(dashboard)/po/parse/page.tsx` | 목업 — 3라인 하드코딩 | 동적 라우트 `/po/parse/[po_file_id]`, PDF/XLSX/이미지 뷰어, 헤더 인라인 편집, 라인 추가/삭제, <0.70 수동 매칭 모달, 아이템/컬러 검색 모달(2.4.4), 가격 이상 경고, 중복 PO 409 다이얼로그, "전체 승인 → 위클리 반영" 진행 다이얼로그(2.5), Realtime parse_progress, 재파싱, 신규 alias 자동 등록 |
| 통합 위클리 | `/weekly` | `app/(dashboard)/weekly/page.tsx` | 목업 — `MOCK_SALES_ORDERS` 사용. 컬럼 26개만 (D08 38필드 미달). 인라인 편집 console.log only. 우클릭/벌크 모두 no-op. ChangeHistory mock | 38필드 전수, 18 기본 컬럼 정확히, 컬럼 설정 패널(3.6) + ui_settings 영속, 인라인 편집 13필드 실저장 + order_events + Optimistic + 동시수정 409, 우클릭 9개 액션, 벌크 PI/STPO/Allocation, Realtime, 모바일 카드뷰, anomaly 경고, URL nuqs |
| PI 관리 | `/pi` | `app/(dashboard)/pi/page.tsx` | 목업 — 미발행 목록만 | `/pi/create`, `/pi/[pi_id]`, PDF 생성, Storage 업로드, Gmail 발송, BP 자동 채움, Location KR/VN 분리, 9개 조건항목, PENDING/STD 경고, 이메일 미리보기, sales_orders 갱신, invoices+invoice_lines 트랜잭션, audit/order_events |
| 가격 관리 | `/master/prices` | `app/(dashboard)/master/prices/page.tsx` | 목업 — `MOCK_PRICE_LIST` | 다차원 단가(아이템×SP×브랜드×볼륨×incoterm×destination), price_source 컬럼 추가, 등록 모달, 변경 이력 패널, ACTIVE 자동 판정, price_lists 헤더 관리, PI/위클리 단가 자동 lookup |

### 1.2 재활용 가능 server actions

| 기존 파일 | 재사용 가능 함수 | 보강 필요 |
|---|---|---|
| `actions/orders.ts` | `getWeeklyOrders`, `updateOrder` | 화이트리스트 13필드, `if-match` 낙관적 잠금, `order_events` insert, `createOrder`, `getOrderHistory`, `bulkAction` 신규 |
| `actions/master-data.ts` | `getItems`, `getItemDetail`, `createItemAlias`, `getBusinessPartners`, `getColorVariants`, `getPriceListItems`, `getCodeMaster` | `createPriceList`, `upsertPriceListItem`, `expirePriceListItem`, `getActivePrice(item, bp, qty, brand)` 헬퍼 |
| `actions/normalization.ts` | `getTokenDictionary` 골격 | RPC 폐기 → 일반 select, `addToken`, `getUnmatchedQueue`, `approveUnmatched` |
| `lib/action-wrapper.ts` | `createAction` ✓ | 변경 없음 |
| `lib/email.ts` | `sendEmail` | 첨부 지원 추가 |
| `lib/rbac.ts` | `getUserContext`, `getBrandFilter` | 변경 없음 |
| Edge Functions | `po-llm-parser` (OpenAI 골격), `pi-email-sender` (Gmail) | po-llm-parser → **Anthropic Claude로 교체**, pi-email-sender 첨부/CC/HTML 보강 |

### 1.3 라이브 DB 56 테이블 중 본 플로우 의존

**핵심 트랜잭션**: po_files, po_parse_templates, sales_orders, order_events, invoices, invoice_lines, price_lists, price_list_items

**조회/조인**: business_partners, bp_brands, items, item_aliases, color_variants, color_variant_aliases, token_dictionary, code_master, factory_details, solto_entities, audit_log

### 1.4 라이브 컬럼 vs D04/D08 갭

- `price_list_items.price_source` 컬럼 **없음** → 마이그레이션 13에서 추가
- `sales_orders.pi_number`, `pi_issued_date` 존재 ✓
- `invoice_lines`에 description/color_name 캐시 없음 → JOIN으로 PDF
- `po_files.parse_result` JSONB → 라인 결과 보관
- `order_events` 컬럼 → Phase 0에서 schema dump로 확정

---

## 2. 데이터 플로우

```
[Gmail] [수동 업로드]
   │       │
   ▼       ▼
po-email-collector (Edge Cron)
   → Storage 'po-files' + po_files INSERT (PENDING)
   │
   ▼
po-llm-parser (Anthropic Claude) ← REWRITE
   1. po_parse_templates 매칭 → TEMPLATE
   2. Claude → LLM
   3. 이미지 → Claude Vision (OCR_LLM)
   4. 정규화: token_dictionary + item_aliases + color_variant_aliases + (pgvector|pg_trgm)
   → po_files.parse_result JSONB, status=PARSED
   → Realtime channel po_files:{id}
   │
   ▼ (사용자 검증)
Screen 02 정규화 UX → [확정]
   │
   ▼
confirmPoToWeekly (TX)
   1. sales_orders INSERT × N
   2. item_aliases INSERT (학습)
   3. color_variant_aliases INSERT
   4. po_files.status=CONFIRMED
   5. order_events INSERT × N (CREATED)
   6. selling_price 자동 lookup (getActivePrice)
   │
   ▼
Screen 03 위클리 (Realtime, 인라인 편집 → updateOrder)
   │
   ▼ [PI 일괄 생성] / 우클릭 [PI 생성]
Screen 04 PI Step 1 → Step 2
   │
   ▼
createPi (TX)
   1. invoices INSERT (invoice_type='PI', 채번 PI-K/V/G-YYMM-NNN)
   2. invoice_lines INSERT × N
   3. sales_orders UPDATE pi_issued/pi_number/pi_issued_date
   4. order_events (PI_ISSUED)
   5. PDF 렌더 (@react-pdf/renderer) → Storage 'pi-pdfs'
   │
   ▼
sendPiEmail → pi-email-sender (Gmail) → invoices.email_sent_at
```

**책임 역할**:
- PO 수신/파싱/위클리 반영: R01 (mk_order), R02 (coach_order)
- 위클리 인라인 편집: R01/R02 + 일부 필드만 R05/R06/R07
- PI 생성/발송: R01/R02
- 가격 등록/수정: admin, executive

---

## 3. Phase 0 — 인프라 보강 (필수 선행)

### 0.1 Storage 버킷 — 마이그레이션 13
```sql
-- supabase/migrations/00013_storage_and_price_source.sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('po-files', 'po-files', false, 52428800,  -- 50MB
   ARRAY['application/pdf','application/vnd.ms-excel',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'image/jpeg','image/png','message/rfc822']),
  ('pi-pdfs', 'pi-pdfs', false, 10485760,   -- 10MB
   ARRAY['application/pdf']);

CREATE POLICY "po-files read by brand" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='po-files' AND ...);

ALTER TABLE price_list_items
  ADD COLUMN price_source VARCHAR(20) DEFAULT 'NEW'
    CHECK (price_source IN ('NEW','ML','CARRY_OVER','SURCHARGE'));

CREATE INDEX IF NOT EXISTS idx_sales_orders_brand_status_xmill
  ON sales_orders(brand, status, confirmed_xmill);
CREATE INDEX IF NOT EXISTS idx_po_files_status_received
  ON po_files(status, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_type_sp_date
  ON invoices(invoice_type, sp_id, invoice_date DESC);
```

### 0.2 Anthropic SDK — Edge Function
- `supabase/functions/po-llm-parser/index.ts` 재작성 (Anthropic SDK)
- `supabase/functions/_shared/anthropic.ts` 신규
- 모델: 기본 `claude-haiku-4-5` + < 0.70 시 `claude-sonnet-4-5` fallback
- 프롬프트 캐싱 (system + token_dictionary + SP templates)
- 환경변수: `ANTHROPIC_API_KEY`

### 0.3 PDF 생성
- `apps/web/src/lib/pdf/pi-template.tsx` (신규)
- `apps/web/src/lib/pdf/render.ts` — `renderPiPdf(pi): Promise<Buffer>`

### 0.4 이메일
- `apps/web/src/lib/email.ts` 첨부 지원
- Edge `pi-email-sender` 매개변수화

### 0.5 RLS — 마이그레이션 14 (필요 시)
- `sales_orders` SELECT: brand IN (user.allowed_brands)
- `po_files`, `invoices`, `price_list_items` 권한별

### 0.6 D10 미구현 항목 (이 플로우 영향)

| D10 § | 항목 | 작업 |
|---|---|---|
| §2 | audit_log | logAudit 헬퍼 활성화 |
| §6 | TanStack Query | 설치 + 적용 |
| §8 | Realtime 구독 | 위클리/PO 구독 |
| §9 | 낙관적 잠금 | updateOrder if-match |
| §11 | 환경변수 | ANTHROPIC_API_KEY 등 확인 |
| §15 | sonner Toast | 설치 + Toaster |
| §17 | react-hook-form + zod | 폼 표준화 |
| §19 | Undo 스택 | 위클리 Cmd+Z |
| §21 | TanStack Mutation | Optimistic UI |
| §30 | 동시성 채번 | next_pi_number() SQL |

---

## 4. Phase별 구현

### Phase 1 — 단가 관리 `/master/prices` 실 DB 연결

**목표**: 실제 데이터 표시/편집/등록 + PI 단가 자동 lookup 가능.

**작업**:
- `actions/master-data.ts`:
  - `getPriceListItems` 보강 — price_lists 조인, ACTIVE 자동 판정, 페이지네이션, 검색
  - `createPriceList`, `upsertPriceListItem`, `expirePriceListItem` 신규
  - `getActivePrice({item_id, bp_id, qty_m, brand, destination_country, incoterm}): {price, currency, pli_id, source}` — PI/위클리에서 사용. 우선순위: SURCHARGE > NEW(SP+item) > CARRY_OVER > 디폴트
  - `getPriceHistory(item_id, bp_id?)` — 변경 이력
- 페이지 재작성: `MOCK_PRICE_LIST` 제거, `useAction` 페칭, 인라인 편집 실호출 + Toast
- 컴포넌트 신규:
  - `components/master/PriceRegisterModal.tsx` (rhf+zod)
  - `components/master/PriceHistoryPanel.tsx`

**DB**: 마이그레이션 13 `price_source` (Phase 0).

**테스트**:
1. 신규 가격 등록 → 즉시 표시
2. 인라인 편집 후 새로고침 → 유지
3. valid_to 만료 → EXPIRED 뱃지
4. CEO/Accounting 외 → selling 마스킹
5. `getActivePrice` → SURCHARGE 우선 1개 반환

**D09 커버**: M1.4 강화, Screen 04 단가 lookup 기반.

**작업량**: medium

---

### Phase 2 — PO 수신 `/po`

**목표**: Gmail 동기화 + 수동 업로드 + 실시간 상태. 파싱 화면 진입 가능.

**작업**:
- `actions/po.ts` (신규):
  - `getPoFiles({status, sp_id, date_from, date_to, page, pageSize})`
  - `uploadPoFile(formData)` — Storage + INSERT(PENDING) + Edge `po-llm-parser` 비동기 호출
  - `triggerGmailSync()` — Edge `po-email-collector`
  - `retryParse(po_file_id)`
  - `getPoFile(po_file_id)`
- 컴포넌트:
  - `components/po/UploadButton.tsx` — drag&drop, MIME/50MB 검증, 진행바
  - `components/po/GmailSyncButton.tsx`
  - `components/po/StatusBadge.tsx`
- 페이지 재작성: nuqs URL 동기화, Realtime `po_files-list` 채널, 카운터 server-side aggregate
- Edge `po-email-collector` (미존재 시 신규): Gmail OAuth, 라벨 `solto/po`, 첨부 → Storage, message_id 중복 체크

**테스트**:
1. 50MB 초과 → 거부
2. PDF 업로드 → PENDING → 5초 내 PARSING → PARSED
3. Gmail Sync → "새 PO 3건"
4. FAILED → Retry
5. 권한 없는 역할 → 403
6. Realtime: 두 브라우저 동시

**D09 커버**: Screen 01 §1.1~1.8 전부.

**작업량**: medium-large

---

### Phase 3 — PO 파싱 `/po/parse/[po_file_id]`

**목표**: Claude 파싱 + 정규화 UX + 위클리 반영.

**작업**:
- **Edge `po-llm-parser` 재작성**:
  - 입력: `{po_file_id}`
  - (a) Storage 다운로드 → (b) PDF/XLSX/IMG 텍스트 추출 (pdfjs/xlsx/Claude Vision) → (c) `po_parse_templates` 매칭 → (d) 미매칭 시 Claude → (e) 정규화 (item_aliases exact → embedding/trigram, color, SP) → (f) `parse_result` JSONB, status=PARSED
  - Realtime parse_progress publish
  - 프롬프트 캐싱
- `actions/po.ts` 추가:
  - `getParseResult(po_file_id)`
  - `confirmPoToWeekly(input)` — D09 §2.6
    - TX: sales_orders × N + alias 학습 + status=CONFIRMED + order_events × N
    - selling_price `getActivePrice` 자동
    - 중복 PO → 409 → 다이얼로그
  - `searchItems(query, brand?)`, `searchColors(query, item_id?)`
  - `requestReparse(po_file_id, force_method?)`
- 컴포넌트:
  - `PoViewer.tsx` (PDF/XLSX/IMG)
  - `ParseHeader.tsx` (SP/PO#/Brand 인라인)
  - `LineItemCard.tsx` (≥0.85 녹색 / 0.70~0.84 노랑 / <0.70 빨강 + 추천 라디오)
  - `ItemSearchModal.tsx` (D09 §2.4.4)
  - `ColorSearchModal.tsx`
  - `ConfirmProgressDialog.tsx` (1/3, 2/3, 3/3 + 백그라운드)
- 페이지 동적 라우트, Realtime 구독, 라인 status state

**DB**: 마이그레이션 15 (선택) — pgvector + items.embedding (미설치 시 pg_trgm fallback)

**테스트**:
1. 신뢰도 0.95 → 자동 ✅
2. 0.78 → 추천 3개 → 수락 시 alias 자동
3. 0.45 → 검색 모달
4. 중국어 "棕色" → BROWN 추천
5. 중복 PO → 409 다이얼로그
6. 전체 승인 → 위클리 N건
7. 재파싱

**D09 커버**: Screen 02 §2.1~2.8.

**작업량**: large

---

### Phase 4 — 통합 위클리 `/weekly`

**목표**: 38필드 + 18 기본 컬럼 + 컬럼 설정 영속 + 13필드 인라인 편집 + 우클릭 9개 + 벌크 + Realtime + 18,000행 가상 스크롤.

**작업**:
- `actions/orders.ts` 보강:
  - `getWeeklyOrders` — aggregates(qty/selling/buying/margin) + exchange_rates 적용
  - `updateOrder` — 13 화이트리스트, `updated_at` if-match, order_events insert, anomaly_rules → warnings
  - `createOrder`, `getOrderHistory(order_id)`
  - `bulkAction({action: CREATE_PI|CREATE_STPO|SEND_ALLOCATION|EXPORT_EXCEL, order_ids, params})`
- 컴포넌트:
  - `components/weekly/ColumnSettingsPanel.tsx` (3.6, 프리셋 ui_settings JSONB)
  - `components/weekly/CreateOrderDialog.tsx`
  - `components/weekly/AnomalyWarningDialog.tsx`
  - `components/weekly/MobileCardView.tsx`
- 페이지 재작성:
  - mock 제거
  - 컬럼 38개 정의 (현재 26 → +12: factory_price, tooling_cost, surcharge, lead_time_weeks, plan_month, ship_to_country, currency, order_priority, intro_blanket, tc_number, comments, order_date)
  - 18 기본 컬럼 (3.6a) 정확히, 나머지 hidden
  - onCellEdit → updateOrder + Optimistic (TanStack Mutation), 실패 롤백
  - 우클릭 9개 실동작:
    - 오더 상세 (사이드 패널)
    - 오더 수정 (모달)
    - PI 생성 (`/pi/create?order_ids=...`)
    - STPO 생성
    - 출하 등록
    - 이력 보기 (ChangeHistoryPanel + getOrderHistory 실호출)
    - 같은 SP 보기
    - 클립보드 복사
    - Excel 내보내기 (선택건)
  - 벌크 3개 → bulkAction
  - Realtime `sales_orders-${brand}` + 노란 하이라이트 2초
  - URL nuqs (이미 적용)
  - 모바일 카드뷰

**DB**: order_events 컬럼 확정, anomaly_rules 시드 (D06 §7).

**테스트**:
1. 18,000행 시드 → 가상 60fps
2. 인라인 → DB + order_events + Realtime
3. 동시 수정 409
4. 컬럼 설정 새로고침 유지
5. 벌크 PI (5건) → Phase 5 트랜잭션
6. "같은 SP 보기" URL 필터
7. CEO buying/selling 표시, 다른 마스킹
8. 모바일 카드
9. 수량 -50% anomaly

**D09 커버**: Screen 03 §3.1~3.12 + D10 §32.

**작업량**: large

---

### Phase 5 — PI 관리

**목표**: SP별 PI 생성 + PDF + 이메일 + 상태 추적.

**작업**:
- `actions/invoices.ts` (신규):
  - `getUnissuedOrders(filters)` + PENDING/STD 차트 경고 (development_status, confirm_expiry)
  - `getIssuedPis(filters)`, `getPi(pi_id)`
  - `nextPiNumber(brand, sp_id, today)` — DB 함수, K/V/G 분리 (`PI-K-{YYMM}-{NNN}`)
  - `createPi(input)` — D09 §4.5
    - 검증: 단일 SP, 단일 브랜드 (혼합 시 에러)
    - TX: invoices + invoice_lines + sales_orders 갱신 + order_events
    - PDF 렌더 → Storage 'pi-pdfs' → invoices.pdf_storage_path
    - 단가 sales_orders.selling_price 우선, 없으면 getActivePrice
  - `sendPiEmail({pi_id, to, cc, subject, body})` — Edge `pi-email-sender` (PDF base64 첨부) → email_sent_at, gmail_message_id
  - `regeneratePiPdf(pi_id)`, `cancelPi(pi_id)`
- PDF `pi-template.tsx`:
  - 헤더: solto_entities (K/V/G)
  - TO: BP.legal_name, ATTN: BP.contact_name
  - 본문: Location(KR/VN — factory_id), Description, Color, Qty, U/Price, Amount, X-MILL
  - PAYMENT: BP.payment_terms 자동
  - 9개 조건항목 (INT-008 #66~68, D09 §4.3)
  - K/V/G 분기
- 컴포넌트/페이지:
  - `pi/page.tsx` 재작성 — 미발행/발행 두 탭, 3 KPI, 필터, PENDING 경고
  - `pi/create/page.tsx` 신규 — Step 1 (대상 선택, 필터, 경고) + Step 2 (PDF 미리보기 iframe + Excel + [발송])
  - `pi/[pi_id]/page.tsx` 신규 — 상세, 재발송, 취소, 다운로드
  - `EmailSendModal.tsx` — to/cc/subject/body + BP 자동
  - `PendingStdWarning.tsx`

**DB**:
- 마이그레이션 16: invoices.pdf_storage_path, email_sent_at, gmail_message_id 추가
- `next_pi_number` 함수 (sequence + advisory lock, D10 §30)

**테스트**:
1. SP D'LUXE 5건 중 3건 → PI 정상, sales_orders 갱신
2. 혼합 SP → 에러 (VBA 한계 해소)
3. PDF 9개 조건 모두 렌더
4. K/V/G 자동 (한국→K, 베트남→V, 국내→G)
5. 이메일 발송 → email_sent_at + order_events
6. 위클리 ✅ PI + pi_number 표시
7. 동시 다른 SP PI → 채번 충돌 없음
8. 취소 → sales_orders 롤백
9. 3일 초과 미발행 알림 (INT-003 #20)

**D09 커버**: Screen 04 §4.1~4.6.

**작업량**: large

---

### Phase 6 — 정리/검증/배포 게이트

**작업**:
- e2e (Playwright): 골든 패스 1 + 에지 13
- 성능: 위클리 18k < 2s, 인라인 편집 < 300ms, PO 파싱 < 15s, PDF < 3s
- RLS 점검: MK→COACH 안 보임, VN Sales→MK 가격 안 보임 등
- 감사 로그: 모든 변경 audit_log/order_events
- INT-005 8개 역검증 (#1, #2, #6, #38, #39, #66~68)
- D09 1:1 대조 체크리스트
- KR/VN UI/통화 검증
- Sentry/Pino 활성화 (D10 §3, §12)

**작업량**: medium

---

## 5. 위험과 미결정

1. **AI 파싱 정확도 데이터셋**: `documents/raw-analysis/PO__*.md` 7건이 골든. Phase 3 시작 전 ≥0.85 정밀도 검증.
2. **token_dictionary 시드**: 비어 있다면 RPT-001 분석 결과 적재.
3. **mock 의존 grep**: `lib/mock-data/index.ts`를 import하는 다른 화면 영향 범위 사전 확인.
4. **다국어/다통화**: sales_orders.selling_currency ✓, exchange_rates + 한국수출입은행 API (D10 §27), PI는 SP 통화 그대로, 위클리 합계 USD 환산.
5. **pgvector**: 미설치 시 pg_trgm fallback (Phase 3) → Phase 6 이후 임베딩 도입.
6. **동시 채번**: Postgres sequence + advisory lock (D10 §30).

---

## 6. 첫 코딩 직전 사용자 결정 필요

| # | 결정 | 선택지 | 권장 |
|---|---|---|---|
| 1 | AI 파싱 모델 | Haiku / Sonnet / 하이브리드 | **하이브리드** (Haiku 1차 + 0.7 미만 시 Sonnet) |
| 2 | 이메일 경로 | Gmail OAuth / Resend | **Gmail** (기존 + 솔토 발신자) |
| 3 | OCR | Tesseract / Claude Vision / Google Vision | **Claude Vision** |
| 4 | PDF | @react-pdf/renderer | 그대로 |
| 5 | TanStack Query | 도입 / 미도입 | **도입** (D10 §6, §21) |
| 6 | sonner Toast | 도입 / 자체 | **도입** (D10 §15) |
| 7 | 임베딩 | Phase 3 / Phase 6 이후 | **Phase 6 이후 (trigram 우선)** |
| 8 | PI 채번 | 단일 / K/V/G 분리 | **K/V/G 분리** (INT-001) |
| 9 | 위클리 컬럼 영속 | ui_settings JSONB / localStorage | **JSONB** (디바이스 동기화) |
| 10 | mock 데이터 | 폐기 / `_archive` | **`_archive`** (시드 변환 참조) |

---

## 7. Critical Files

- `/Users/ty/Project/solto/apps/web/src/actions/orders.ts`
- `/Users/ty/Project/solto/apps/web/src/actions/master-data.ts`
- `/Users/ty/Project/solto/apps/web/src/app/(dashboard)/weekly/page.tsx`
- `/Users/ty/Project/solto/supabase/functions/po-llm-parser/index.ts`
- `/Users/ty/Project/solto/supabase/migrations/00013_storage_and_price_source.sql` (신규)
