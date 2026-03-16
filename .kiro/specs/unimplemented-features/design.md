# Design Document — 미구현 기능 전체 구현

## Overview

솔토 ERP의 미구현(❌ 10건) 및 부분 구현(⚠️ 31건) 기능 41건을 구현한다.
6개 팀(MK 개발팀, MK 오더팀, 경리팀, 코치 개발팀, 코치 오더팀, 출고팀)의 요청을 팀별로 구현하되,
공통 인프라(엑셀 내보내기, AI 연동, Gmail API 확장, 스케줄러, 이미지 비교)를 먼저 구축한다.

---

## 1. DB 스키마 변경 (Task 1 — 완료)

### 1.1 신규 테이블 (10개)

| 테이블                        | 용도                           | 핵심 컬럼                                                                                                                                                                     |
| ----------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transaction_statements`      | 거래명세표 헤더 (시몬느/풍국)  | statement_number(ST-{YY}-G{XXXX}), target_company(SIMONE/PUNGKOOK), statement_date, total_amount, status(DRAFT/CONFIRMED/CANCELLED)                                           |
| `transaction_statement_lines` | 거래명세표 라인                | statement_id(FK), shipment_line_id(FK), item_name, color_name, quantity, roll_count, meters, unit_price, amount(GENERATED)                                                    |
| `booking_details`             | 부킹 디테일 헤더 (풍국/포워더) | booking_type(PUNGKOOK/FORWARDER), booking_date, factory_id(FK), forwarder_name, destination, ship_method, total_quantity, total_rolls, estimated_weight, status               |
| `booking_detail_lines`        | 부킹 디테일 라인               | booking_id(FK), order_line_id(FK), item_name, color_name, quantity, roll_count, weight_kg, etd                                                                                |
| `bs_color_rules`              | B&S 색상 기준 규칙 (경리팀)    | category, supplier_type, color_code(hex), sort_position, is_active                                                                                                            |
| `ecv_uploads`                 | ECV 파일 업로드 이력           | file_name, file_path, extracted_count, extracted_data(JSONB), status(PENDING/PARSED/FAILED), error_message                                                                    |
| `comment_classifications`     | 코멘트 AI 분류 이력            | color_comment_id(FK), classification(APPROVED/REJECTED/PENDING/UNCLASSIFIABLE), confidence(0.00~1.00), auto_confirmed, korean_summary, action_items(JSONB), dev_chart_updated |
| `label_typo_checks`           | 라벨 오타 검출 이력            | label_id(FK), typos(JSONB: [{original, suggested, type, field}]), status(UNCHECKED/CLEAN/WARNING/ERROR), checked_by(FK)                                                       |
| `weekly_mail_logs`            | 위클리 메일 발송 이력          | brand, week_start, week_end, recipients(TEXT[]), subject, body_html, summary_data(JSONB), status(DRAFT/SENT/FAILED), gmail_message_id                                         |
| `gmail_label_rules`           | Gmail 라벨 매핑 규칙           | rule_name, sender_email, sender_domain, subject_keywords(TEXT[]), gmail_label_id, gmail_label_name, is_active                                                                 |

### 1.2 기존 테이블 확장 (4개)

| 테이블             | 추가 컬럼                                       | 용도                                                        |
| ------------------ | ----------------------------------------------- | ----------------------------------------------------------- |
| `order_lines`      | `confirm_expiry_date DATE`                      | 컨펌 만료일 관리 (요구사항 12)                              |
| `sample_inventory` | `usage_type TEXT`, `usage_meters NUMERIC(10,2)` | 용도별 m 수 추적 (요구사항 18)                              |
| `transfer_papers`  | `plan_type TEXT`                                | Connie/Reservation/rmpo/다른plan/Blanket 구분 (요구사항 25) |
| `notifications`    | `deadline_alert_days INTEGER[]`                 | 납기 알림 일수 설정 (요구사항 19)                           |

### 1.3 RLS 정책

모든 신규 테이블에 authenticated 사용자 대상 SELECT/INSERT/UPDATE/DELETE 정책 적용.

### 1.4 인덱스

- `transaction_statements(target_company, statement_date)`
- `booking_details(booking_type, booking_date)`
- `comment_classifications(color_comment_id)`
- `gmail_label_rules(sender_domain)`
- `order_lines(confirm_expiry_date)` WHERE confirm_expiry_date IS NOT NULL

---

## 2. 공통 인프라

### 2.1 엑셀 내보내기 유틸 확장

**파일:** `packages/shared/src/utils/excel-templates.ts`
**의존:** SheetJS(xlsx) — 이미 설치됨

**설계:**

- 각 팀별 엑셀 양식을 `ExcelTemplate` 인터페이스로 정의 (열 정의, 헤더 행, 데이터 시작 행, 스타일)
- `exportToExcelWithTemplate(data, templateId, filename)` 함수: 템플릿 ID로 양식 선택 → 데이터 매핑 → xlsx 생성 → Blob 반환

**템플릿 목록:**

| templateId              | 양식명           | 사용처          | 열 구조                                                               |
| ----------------------- | ---------------- | --------------- | --------------------------------------------------------------------- |
| `TRANSACTION_STATEMENT` | 거래명세표       | 요구사항 28, 29 | 번호, 아이템명, 칼라, 수량, 롤수, 미터, 단가, 금액                    |
| `REORDER_LIST`          | 발주 필요 리스트 | 요구사항 2      | 아이템명, 필요수량, 현재재고, 부족수량, 추천발주량, MOQ, 리드타임     |
| `ORDER_SUMMARY`         | 오더정리파일     | 요구사항 17     | PO#, 아이템, 칼라, 수량, 단가, 금액, 납기, 상태                       |
| `SUBMISSION_FORM`       | Submission form  | 요구사항 16     | Coach 브랜드 submission 양식 필드                                     |
| `BOOKING_DETAIL`        | 부킹 디테일      | 요구사항 32, 35 | 출고예정일, 아이템, 수량, 롤수, 무게, 도착지, 운송방법                |
| `TRANSFER_QUANTITY`     | 전사지 수량 정리 | 요구사항 25     | 전사지코드, 아이템, 칼라, 필요수량, 현재재고, 부족수량                |
| `PSD_RESULT`            | PSD 추출 결과    | 요구사항 20     | 아이템명, 칼라, 도수, 분판수, 색수, 추출일시                          |
| `ECV_DATA`              | ECV 데이터       | 요구사항 23     | 아이템, 칼라, 수량, 단가, 납기                                        |
| `SHIPMENT_LIST`         | 출고예정 리스트  | 요구사항 30, 31 | 아이템명, 칼라, 오더수량, ETD, 공장명, 납기상태                       |
| `BS_BY_SUPPLIER`        | 업체별 B&S       | 요구사항 14     | 인보이스#, 아이템, 수량, 매입단가, 매입금액, 매출단가, 매출금액, 마진 |
| `SAMPLE_USAGE`          | 용도별 사용량    | 요구사항 18     | 용도, 칼라, 사용미터, 잔여재고, 시즌                                  |
| `PACKING_LIST`          | 패킹리스트       | 요구사항 33     | 롤번호, 아이템, 칼라, 미터수, 무게                                    |
| `VN_INVOICE`            | VN 인보이스      | 요구사항 21     | 인보이스#, SP명, 아이템, 수량, 단가, 금액                             |
| `WEEKLY_INVOICE`        | 위클리 인보이스  | 요구사항 9      | 인보이스#, SP명, 아이템, 칼라, 수량, 단가, 금액                       |

**데이터 흐름:**

```
Server Action에서 데이터 조회 → 클라이언트에서 exportToExcelWithTemplate() 호출
→ SheetJS로 워크북 생성 → 템플릿 열 구조 적용 → 스타일(헤더 볼드, 금액 우측정렬, 합계행)
→ Blob 생성 → 브라우저 다운로드
```

### 2.2 AI 연동 클라이언트

**파일:** `apps/web/src/lib/ai-client.ts`
**의존:** OpenAI API (환경변수: `OPENAI_API_KEY`)

**설계:**

- Server Action 내에서만 호출 (클라이언트 노출 금지)
- 3개 핵심 함수 + 공통 에러 핸들링/재시도 로직

**함수 상세:**

#### `classifyComment(text: string): Promise<ClassificationResult>`

- **입력:** 영문 코멘트 원문
- **처리:** OpenAI GPT-4o에 시스템 프롬프트 + 코멘트 전달
    - 시스템 프롬프트: "You are a fashion industry comment classifier. Classify the following buyer comment as APPROVED, REJECTED, or PENDING. Return JSON: {classification, confidence, reason}"
- **출력:** `{ classification: 'APPROVED'|'REJECTED'|'PENDING'|'UNCLASSIFIABLE', confidence: number, reason: string }`
- **비즈니스 규칙:**
    - confidence ≥ 0.85 → 자동 확정 (auto_confirmed = true)
    - confidence < 0.85 → 수동 확인 큐 추가
    - 빈 텍스트 / 파싱 불가 → UNCLASSIFIABLE

#### `summarizeToKorean(englishText: string): Promise<KoreanSummaryResult>`

- **입력:** 영문 코멘트 원문
- **처리:** OpenAI GPT-4o에 번역+요약 프롬프트 전달
    - "Summarize this fashion buyer comment in Korean. Extract key action items. Return JSON: {summary, actionItems[]}"
- **출력:** `{ summary: string, actionItems: string[] }`
- **비즈니스 규칙:**
    - 요약은 3문장 이내
    - 액션 아이템은 "~해야 함" 형태로 추출

#### `detectTypos(labelFields: LabelFieldMap, masterData: MasterDataMap): Promise<TypoCheckResult>`

- **입력:** 라벨 필드 맵 (item_name, color_name, po_number 등), 마스터 데이터 맵 (products, colors, suppliers)
- **처리:** 각 필드를 마스터 데이터와 대조 (Levenshtein distance + exact match)
    - AI 호출 없이 로컬 비교 우선, 애매한 경우만 AI 호출
- **출력:** `{ typos: Array<{original, suggested, type: 'SPELLING'|'CODE_MISMATCH'|'MISSING', field}>, status: 'CLEAN'|'WARNING'|'ERROR' }`
- **비즈니스 규칙:**
    - 정확히 일치 → CLEAN
    - Levenshtein distance ≤ 2 → WARNING (추천 수정 제안)
    - 마스터 데이터에 없음 → ERROR (미등록 용어)

**에러 핸들링:**

- API 호출 실패 시 최대 2회 재시도 (exponential backoff: 1s, 3s)
- 모든 호출에 timeout 30초
- 실패 시 에러 로그 기록 + 사용자에게 fallback 메시지 반환

### 2.3 Gmail API 확장

**기존 파일:** `packages/shared/src/utils/gmail-client.ts` (이미 구현됨: refreshAccessToken, listMessages, getMessage, getAttachment, sendMessage)

**추가 함수:**

#### `applyLabel(accessToken: string, messageId: string, addLabelIds: string[], removeLabelIds?: string[]): Promise<void>`

- Gmail API `messages.modify` 엔드포인트 호출
- 라벨 추가/제거를 한 번의 API 호출로 처리

#### `listLabels(accessToken: string): Promise<GmailLabel[]>`

- Gmail API `labels.list` 엔드포인트 호출
- 사용자 라벨 목록 반환 (id, name, type)

### 2.4 스케줄러 (Supabase Edge Functions)

#### `supabase/functions/deadline-alerter/index.ts`

- **트리거:** pg_cron 매일 09:00 KST
- **로직:**
    1. `order_lines` 에서 `supplier_requested_etd IS NOT NULL AND status IN ('PENDING','PRODUCING')` 조회
    2. 각 오더 라인에 대해 D-7, D-3, D-1 체크
    3. 해당 일수에 도달한 오더 → `notifications` 테이블에 INSERT
        - type: 'DEADLINE_ALERT'
        - title: '{아이템명} 납기 D-{N}'
        - message: '{PO#} {칼라} — 납기일: {ETD}'
        - deep_link: '/po/{po_id}'
    4. 중복 알림 방지: 동일 order_line_id + 동일 deadline_alert_days 조합 체크

#### `supabase/functions/confirm-expiry-checker/index.ts`

- **트리거:** pg_cron 매일 09:00 KST
- **로직:**
    1. `order_lines` 에서 `confirm_expiry_date IS NOT NULL AND confirm_expiry_date < NOW()` 조회
    2. 만료된 오더 → status를 'CONFIRM_EXPIRED'로 업데이트하지 않음 (표시만)
    3. D-7, D-3 예정 오더 → `notifications` 테이블에 INSERT
        - type: 'CONFIRM_EXPIRY_ALERT'
        - title: '컨펌 만료 예정 D-{N}'

### 2.5 이미지 비교 유틸

**파일:** `apps/web/src/lib/image-compare.ts`
**의존:** Canvas API (브라우저 내 실행)

**설계:**

- `compareImages(imageA: string, imageB: string): Promise<CompareResult>`
    - 두 이미지 URL을 Canvas에 로드
    - 크기가 다르면 작은 쪽 기준으로 리사이즈
    - 픽셀별 RGB 차이 계산 (threshold: 30)
    - 변경 영역 감지 (연결 컴포넌트 분석)
    - 오버레이 이미지 생성 (변경 부분 빨간색 반투명)
- **출력:** `{ diffPercentage: number, changedRegions: number, overlayDataUrl: string, diffDataUrl: string }`

---

## 3. MK 개발팀 기능 상세 설계

### 3.1 재고 초과 전용 분석 (요구사항 1)

**데이터 흐름:**

```
order_lines (PO 아이템) + sample_inventory (현재 재고)
→ product_id 기준 JOIN
→ 재고 수량 - 오더 수량 = 초과/부족 계산
→ 초과 비율(%) = (재고 - 오더) / 오더 × 100
```

**Server Actions (`anomaly.ts` 확장):**

| 함수                            | 입력                                                                      | 출력                | 로직                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `analyzeStockExcess(poId)`      | PO ID                                                                     | `StockExcessItem[]` | 해당 PO의 order_lines 조회 → 각 product_id로 sample_inventory 조회 → 초과 여부 판정. 재고 미등록 아이템은 `status: 'NO_INVENTORY'`로 표시 |
| `getStockExcessReport(filters)` | `{season_id?, brand?, factory_id?, min_excess_ratio?, max_excess_ratio?}` | `StockExcessItem[]` | 전체 order_lines 대상 재고 비교. 필터 적용. 초과 비율 내림차순 정렬                                                                       |

**타입 정의 (`packages/shared/src/types/anomaly.ts` 확장):**

```typescript
interface StockExcessItem {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    order_quantity: number;
    current_stock: number;
    excess_quantity: number; // current_stock - order_quantity
    excess_ratio: number; // (excess / order) × 100
    status: 'EXCESS' | 'SHORTAGE' | 'BALANCED' | 'NO_INVENTORY';
    factory_name: string | null;
    season_code: string | null;
}
```

**페이지:** `/anomaly/stock-excess`

- 레이아웃: 테이블 중심 (`h-full overflow-hidden flex flex-col gap-4`)
- 상단: 필터 바 (시즌 Select, 브랜드 Select, 공장 Select, 초과비율 범위 슬라이더)
- 요약: 총 N건, 초과 N건, 부족 N건, 재고미등록 N건
- 테이블: VirtualDataTable — 컬럼: PO#, 아이템명, 칼라, 오더수량, 현재재고, 초과수량, 초과비율(%), 상태
    - 초과 행: 빨간 배경, 부족 행: 노란 배경, 재고미등록: 회색 텍스트
- 하단: 없음 (테이블이 flex-1 min-h-0으로 채움)

### 3.2 발주 필요 리스트 (요구사항 2)

**데이터 흐름:**

```
order_lines (승인된 PO) + sample_inventory (현재 재고) + products (MOQ, 리드타임)
→ product_id 기준 JOIN
→ 부족 수량 = order_quantity - current_stock (음수면 0)
→ 추천 발주량 = MAX(부족수량, MOQ) — MOQ 이상으로 올림
```

**Server Actions (`po.ts` 확장):**

| 함수                           | 입력                                | 출력            | 로직                                                                                                                                                    |
| ------------------------------ | ----------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `generateReorderList(filters)` | `{season_id?, brand?, factory_id?}` | `ReorderItem[]` | 승인된 PO의 order_lines 조회 → sample_inventory JOIN → 부족 수량 계산 → products.moq 참조 추천 발주량 계산. 재고 미확인 아이템은 `status: 'UNVERIFIED'` |

**타입:**

```typescript
interface ReorderItem {
    product_id: string;
    product_name: string;
    color_name: string | null;
    order_quantity: number;
    current_stock: number;
    shortage: number;
    moq: number | null;
    lead_time_days: number | null;
    recommended_order_qty: number;
    status: 'NEEDED' | 'SUFFICIENT' | 'UNVERIFIED';
}
```

**페이지:** `/po/reorder-list`

- 테이블 중심 레이아웃
- 상단: 필터 (시즌, 브랜드, 공장) + "엑셀 내보내기" 버튼
- 테이블: VirtualDataTable — 아이템명, 칼라, 오더수량, 현재재고, 부족수량, MOQ, 리드타임, 추천발주량, 상태
    - NEEDED 행: 노란 배경, UNVERIFIED: 회색 이탤릭
- 엑셀 내보내기: `exportToExcelWithTemplate(data, 'REORDER_LIST', '발주필요리스트.xlsx')`

### 3.3 코멘트 자동 분류 + 한국어 요약 + 개발차트 업데이트 (요구사항 3, 4, 5)

**데이터 흐름:**

```
color_comments (원본 코멘트)
→ AI classifyComment() → comment_classifications INSERT
→ confidence ≥ 0.85 → auto_confirmed = true → development_records UPDATE (dev_status)
→ confidence < 0.85 → 수동 확인 큐 (auto_confirmed = false)

color_comments (원본 코멘트)
→ AI summarizeToKorean() → comment_classifications.korean_summary UPDATE
→ action_items JSONB UPDATE

comment_classifications (확정된 분류)
→ classification = 'APPROVED' → development_records.dev_status = 'CONFIRMED'
→ classification = 'REJECTED' → development_records.dev_status = 'REVISION_REQUIRED'
→ audit_logs INSERT (변경 전/후, 트리거 코멘트 ID)
```

**Server Actions (`development.ts` 확장):**

| 함수                                   | 입력                         | 출력                                                | 로직                                                                                                                                                                                  |
| -------------------------------------- | ---------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `classifyComments(commentIds)`         | `string[]`                   | `ActionResult<ClassificationResult[]>`              | 각 comment_id로 color_comments 조회 → raw_content를 AI classifyComment()에 전달 → comment_classifications INSERT. confidence ≥ 0.85이면 auto_confirmed=true                           |
| `generateKoreanSummary(commentId)`     | `string`                     | `ActionResult<{summary, actionItems}>`              | color_comments.raw_content 조회 → AI summarizeToKorean() → comment_classifications.korean_summary, action_items UPDATE                                                                |
| `autoUpdateDevChart(classificationId)` | `string`                     | `ActionResult<{updated: boolean, changes: object}>` | comment_classifications 조회 → color_comment_id로 color_comments → development_record_id로 development_records 조회 → dev_status 업데이트 + audit_logs INSERT. 매칭 실패 시 알림 생성 |
| `getClassificationQueue(filters)`      | `{status?, auto_confirmed?}` | `ClassificationQueueItem[]`                         | comment_classifications LEFT JOIN color_comments LEFT JOIN development_records 조회. 미확인 건 우선 정렬                                                                              |

**페이지:** `/dev/comments/classify`

- 레이아웃: 테이블 중심
- 상단: 탭 (전체 / 미확인 / 자동확정 / 수동확인필요)
- 요약 카드: 총 분류 N건, 자동확정 N건, 수동대기 N건, 정확도 N%
- 테이블: VirtualDataTable — 코멘트 원문(truncate), 분류결과(Badge), 신뢰도(%), 한국어요약, 개발차트 상태, 액션
    - APPROVED: 초록 Badge, REJECTED: 빨간 Badge, PENDING: 노란 Badge
    - 액션 컬럼: "확인" 버튼 (수동 확인), "요약 생성" 버튼, "차트 업데이트" 버튼
- 행 클릭 → 상세 패널: 원문 전체, 한국어 요약, 액션 아이템 목록, 개발차트 변경 미리보기

### 3.4 라벨 오타 검출 (요구사항 6)

**데이터 흐름:**

```
labels (생성된 라벨) + products + colors + suppliers (마스터 데이터)
→ 라벨 필드별 마스터 데이터 대조 (item_name↔products.canonical_name, color_name↔colors.canonical_name, etc.)
→ Levenshtein distance 계산
→ label_typo_checks INSERT
```

**Server Actions (`labels.ts` 확장):**

| 함수                           | 입력     | 출력                            | 로직                                                                                                                                      |
| ------------------------------ | -------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `checkLabelTypos(labelId)`     | `string` | `ActionResult<TypoCheckResult>` | labels 조회 → item_name, color_name, po_number, from_company, to_company 추출 → 각 필드를 마스터 데이터와 대조 → label_typo_checks INSERT |
| `getLabelTypoHistory(labelId)` | `string` | `TypoCheck[]`                   | label_typo_checks WHERE label_id 조회                                                                                                     |

**UI 통합:**

- 라벨 생성 워크플로우에 "오타 검출" 단계 추가
- 라벨 미리보기 화면에서 오타 위치 하이라이트 (빨간 밑줄 + 툴팁으로 추천 수정)
- 라벨 목록에 상태 Badge: ✅ 오타없음, ⚠️ 경고(N건), ❌ 오류(N건)

### 3.5 도안 변경점 하이라이트 (요구사항 7)

**Server Actions (`designs.ts` 확장):**

| 함수                                 | 입력             | 출력                                   | 로직                                                                                                        |
| ------------------------------------ | ---------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `compareDesigns(imageAId, imageBId)` | `string, string` | `ActionResult<{imageAUrl, imageBUrl}>` | design_images에서 두 이미지의 storage URL 조회 → 클라이언트에 반환 (실제 비교는 클라이언트 Canvas에서 수행) |

**페이지:** `/designs/search/compare` (기존 확장)

- 이미지 선택 UI: 두 도안을 드래그앤드롭 또는 검색으로 선택
- 비교 뷰 모드 토글: "나란히(Side-by-side)" / "오버레이(Overlay)"
- Side-by-side: 좌측 원본, 우측 신규, 변경 영역 빨간 테두리
- Overlay: 원본 위에 변경 부분 빨간 반투명 오버레이
- 요약 정보: 변경 비율 N%, 변경 영역 N개소

### 3.6 AI 파일 추천 (요구사항 8)

**데이터 흐름:**

```
사용자가 아이템/오더/개발 레코드 조회
→ entity_type + entity_id로 file_attachments 조회
→ 동일 product_id / color_id / season_id를 가진 다른 엔티티의 파일도 조회
→ 관련도 점수 계산 (동일 product: 0.9, 동일 color: 0.8, 동일 season: 0.6, 태그 매칭: 0.5)
→ 관련도 ≥ 0.7인 파일만 반환
```

**Server Actions (`files.ts` 확장):**

| 함수                                           | 입력             | 출력                   | 로직                                                                                                                                                   |
| ---------------------------------------------- | ---------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getFileRecommendations(entityType, entityId)` | `string, string` | `FileRecommendation[]` | 해당 엔티티의 product_id, color_id, season_id 추출 → file_attachments에서 동일 키를 가진 파일 조회 → 관련도 점수 계산 → 0.7 이상만 반환, 점수 내림차순 |

**UI 통합:**

- 아이템/오더/개발 상세 페이지 우측에 "관련 파일" 사이드 패널 (Sheet 컴포넌트)
- 파일 목록: 파일명, 관련도(%), 파일 유형 아이콘, 업로드일
- 파일 없으면 "관련 파일 없음" 메시지

---

## 4. MK 오더팀 기능 상세 설계

### 4.1 위클리 기반 업체별 인보이스 (요구사항 9)

**데이터 흐름:**

```
order_lines WHERE status='PRODUCING' AND shipped_quantity > 0 AND invoice_number IS NULL
→ supplier_name 기준 GROUP BY
→ 각 그룹별 인보이스 헤더 생성 (shipments INSERT)
→ 인보이스 번호 채번: ST-{YY}-{지역코드}{순번} (예: ST-26-V0001)
  - 지역코드: K(한국), V(베트남), C(중국)
  - 순번: 해당 연도+지역 내 자동 증가
→ 각 오더 라인 → shipment_lines INSERT
→ order_lines.invoice_number UPDATE
```

**Server Actions (`shipment.ts` 확장):**

| 함수                                 | 입력                                                         | 출력                              | 로직                                                                                         |
| ------------------------------------ | ------------------------------------------------------------ | --------------------------------- | -------------------------------------------------------------------------------------------- |
| `generateWeeklyInvoices(filters)`    | `{brand?, season_id?, supplier_name?, date_from?, date_to?}` | `ActionResult<InvoicePreview[]>`  | 미인보이스 오더 라인 조회 → SP별 그룹핑 → 인보이스 미리보기 데이터 반환 (아직 DB 저장 안 함) |
| `confirmWeeklyInvoices(invoiceData)` | `InvoiceConfirmInput[]`                                      | `ActionResult<{created: number}>` | 미리보기 확정 → shipments + shipment_lines INSERT → order_lines.invoice_number UPDATE        |

**타입:**

```typescript
interface InvoicePreview {
    supplier_name: string;
    invoice_number: string; // 자동 채번된 번호
    lines: Array<{
        order_line_id: string;
        po_number: string | null;
        product_name: string;
        color_name: string | null;
        quantity: number;
        unit_price: number;
        amount: number;
    }>;
    total_amount: number;
    total_lines: number;
}
```

**페이지:** `/shipment/weekly-invoice`

- 상단: 필터 (브랜드, 시즌, 업체, 기간) + "인보이스 생성" 버튼
- 미리보기: 업체별 카드 → 각 카드 내 라인 테이블
- 수정: 라인별 수량/단가 인라인 편집
- 확정: "확정" 버튼 → 확인 다이얼로그 → DB 저장
- 다운로드: PDF/엑셀 버튼 (확정 후 활성화)
- 정보 누락 라인: 노란 배경 + "정보 누락" Badge

### 4.2 자재 자동 선별 (요구사항 10)

**데이터 흐름:**

```
사용자가 출고 등록 화면에서 업체(supplier) 선택
→ order_lines WHERE supplier_name = {선택업체} AND open_quantity > 0 AND status IN ('PENDING','PRODUCING')
→ 정렬: order_priority ASC, supplier_requested_etd ASC (납기 임박 우선)
→ 각 라인에 product_name, color_name, quantity, buying_price, selling_price 자동 기입
```

**Server Actions (`shipment.ts` 확장):**

| 함수                              | 입력     | 출력                  | 로직                                                                          |
| --------------------------------- | -------- | --------------------- | ----------------------------------------------------------------------------- |
| `autoSelectMaterials(supplierId)` | `string` | `MaterialSelection[]` | suppliers.name 조회 → order_lines 필터링 → products/colors JOIN → 정렬 → 반환 |

**타입:**

```typescript
interface MaterialSelection {
    order_line_id: string;
    po_number: string | null;
    product_name: string;
    color_name: string | null;
    open_quantity: number;
    unit: string | null;
    buying_price: number | null;
    selling_price: number | null;
    etd: string | null;
    priority: number | null;
    selected: boolean; // 기본 true, 사용자가 해제 가능
}
```

**UI 통합:** 기존 `/shipment/new` 페이지 확장

- 업체 Select 변경 시 → `autoSelectMaterials()` 호출
- 결과를 체크박스 테이블로 표시 (기본 전체 선택)
- 사용자가 체크 해제/수량 수정 가능
- "선별 가능 자재 없음" 시 빈 상태 메시지

### 4.3 PI 개발 상태 연동 (요구사항 11)

**데이터 흐름:**

```
PI 대상 order_lines
→ product_id + color_id로 development_records LEFT JOIN
→ dev_status 가져오기 (CONFIRMED/PENDING/REJECTED/null)
→ PI 대상 목록에 dev_status 컬럼 추가
```

**Server Actions (`pi.ts` 확장):**

| 함수                          | 입력 | 출력                | 로직                                                                                               |
| ----------------------------- | ---- | ------------------- | -------------------------------------------------------------------------------------------------- |
| `getPITargetsWithDevStatus()` | 없음 | `PITargetWithDev[]` | 기존 PI 대상 조회 + development_records LEFT JOIN (product_id + brand 매칭) → dev_status 포함 반환 |

**UI 통합:** 기존 `/pi` 페이지 확장

- 테이블에 "개발상태" 컬럼 추가
- PENDING: 노란 배경 + Badge, REJECTED: 빨간 배경 + Badge
- "컨펌 완료만" 필터 체크박스 추가
- PENDING/REJECTED 라인 PI 포함 시 → ConfirmDialog "미컨펌 오더가 포함되어 있습니다. 계속하시겠습니까?"
- 개발 정보 없음: 회색 텍스트 "개발 정보 없음"

### 4.4 컨펌 만료 오더 자동 구분 (요구사항 12)

**Server Actions (`order-lines.ts` 확장):**

| 함수                                         | 입력                                      | 출력                    | 로직                                                                                    |
| -------------------------------------------- | ----------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------- |
| `getExpiredConfirmOrders(filters)`           | `{brand?, season_id?, include_upcoming?}` | `ExpiredConfirmOrder[]` | order_lines WHERE confirm_expiry_date IS NOT NULL → 만료(< NOW()) + 예정(D-7 이내) 구분 |
| `updateConfirmExpiryDate(orderLineId, date)` | `string, string`                          | `ActionResult`          | order_lines.confirm_expiry_date UPDATE                                                  |

**UI 통합:**

- 위클리/오더 목록 테이블에서 컨펌 만료 오더 회색 배경 하이라이트
- "컨펌 만료" 전용 필터 추가
- 만료 오더 출고/PI 시도 시 → 경고 다이얼로그 "컨펌이 만료된 오더입니다. 재컨펌을 요청하세요."
- 스케줄러(confirm-expiry-checker) 연동: D-7, D-3 알림 자동 생성

### 4.5 Gmail 폴더 이동 (요구사항 13)

**Server Actions (`email.ts` 확장):**

| 함수                                  | 입력                                                                                              | 출력                              | 로직                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------- |
| `getGmailLabelRules()`                | 없음                                                                                              | `GmailLabelRule[]`                | gmail_label_rules 전체 조회                                                  |
| `createGmailLabelRule(data)`          | `{rule_name, sender_email?, sender_domain?, subject_keywords?, gmail_label_id, gmail_label_name}` | `ActionResult<GmailLabelRule>`    | gmail_label_rules INSERT                                                     |
| `updateGmailLabelRule(id, data)`      | `string, Partial<...>`                                                                            | `ActionResult`                    | gmail_label_rules UPDATE                                                     |
| `deleteGmailLabelRule(id)`            | `string`                                                                                          | `ActionResult`                    | gmail_label_rules DELETE                                                     |
| `applyGmailLabel(ruleId, messageIds)` | `string, string[]`                                                                                | `ActionResult<{applied: number}>` | gmail_label_rules 조회 → Gmail API applyLabel() 호출 → 성공/실패 카운트 반환 |

**페이지:** `/email/rules` (기존 확장)

- Gmail 라벨 규칙 관리 탭 추가
- 규칙 목록: VirtualDataTable — 규칙명, 발신자, 도메인, 키워드, Gmail 라벨, 활성 상태
- 규칙 추가/수정: Dialog 폼
- 이동 이력: 하단 탭으로 이동된 이메일 수, 대상 라벨, 시각 표시

---

## 5. 경리팀 기능 상세 설계

### 5.1 B&S 업체별 정리 시트 (요구사항 14)

**데이터 흐름:**

```
buying_selling + buying_selling_lines
→ supplier_name 기준 GROUP BY
→ 각 업체별: 매입 합계, 매출 합계, 마진 합계, 미수금/미지급금 (accounts_payable JOIN)
→ 기간 필터 적용 (processed_date 범위)
```

**Server Actions (`bs.ts` 확장):**

| 함수                                           | 입력                                      | 출력                    | 로직                                                                                     |
| ---------------------------------------------- | ----------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| `getBSBySupplier(filters)`                     | `{date_from?, date_to?, brand?, region?}` | `BSBySupplierSummary[]` | buying_selling GROUP BY supplier_name → 매입/매출/마진 합계 + accounts_payable 잔액 JOIN |
| `getBSDetailBySupplier(supplierName, filters)` | `string, {date_from?, date_to?}`          | `BSRecord[]`            | 특정 업체의 B&S 레코드 + lines 상세 조회                                                 |
| `exportBSBySupplier(supplierName, period)`     | `string, {from, to}`                      | `BSExportData`          | 엑셀 내보내기용 데이터 조회 (클라이언트에서 exportToExcelWithTemplate 호출)              |

**페이지:** `/bs/by-supplier`

- 상단: 기간 필터 (DateRangePicker) + 브랜드/지역 Select
- 업체별 요약 카드 그리드: 업체명, 매입합계, 매출합계, 마진, 미수금
- 업체 카드 클릭 → 해당 업체 상세 테이블 (VirtualDataTable)
- 엑셀 내보내기 버튼 (업체별 개별 또는 전체)
- 업체 미지정 레코드: "업체 미지정" 그룹으로 별도 표시

### 5.2 B&S 색상 기준 자동 입력 (요구사항 15)

**데이터 흐름:**

```
bs_color_rules (카테고리→색상→위치 매핑)
→ B&S 레코드 생성 시 category + supplier_type 매칭
→ 매칭된 규칙의 color_code를 행 배경색으로 적용
→ sort_position으로 정렬 순서 결정
```

**Server Actions (`bs.ts` 확장):**

| 함수                          | 입력                                                    | 출력                        | 로직                                                       |
| ----------------------------- | ------------------------------------------------------- | --------------------------- | ---------------------------------------------------------- |
| `getBSColorRules()`           | 없음                                                    | `BSColorRule[]`             | bs_color_rules WHERE is_active=true ORDER BY sort_position |
| `createBSColorRule(data)`     | `{category, supplier_type?, color_code, sort_position}` | `ActionResult<BSColorRule>` | bs_color_rules INSERT                                      |
| `updateBSColorRule(id, data)` | `string, Partial<...>`                                  | `ActionResult`              | bs_color_rules UPDATE                                      |
| `deleteBSColorRule(id)`       | `string`                                                | `ActionResult`              | bs_color_rules DELETE (soft)                               |

**UI 통합:**

- `/bs/by-supplier` 페이지에서 각 B&S 레코드 행에 매칭된 색상 배경 적용
- 색상 규칙 관리: `/bs/by-supplier` 내 "색상 규칙 설정" 버튼 → Dialog
    - 규칙 목록: 카테고리, 업체유형, 색상(컬러피커), 정렬순서
    - 추가/수정/삭제
- 미분류 레코드: "미분류" 알림 Badge

---

## 6. 코치 개발팀 기능 상세 설계

### 6.1 Submission form + 엑셀 (요구사항 16)

**Server Actions (`labels.ts` 확장):**

| 함수                                | 입력                                                                     | 출력                               | 로직                                                        |
| ----------------------------------- | ------------------------------------------------------------------------ | ---------------------------------- | ----------------------------------------------------------- |
| `generateSubmissionForm(labelData)` | `{item_name, color_name, t_code?, fabric_info, supplier_name, quantity}` | `ActionResult<SubmissionFormData>` | Coach submission form 양식 필드 매핑 → 미리보기 데이터 반환 |

**페이지:** `/labels/submission`

- 입력 폼: 아이템명, 칼라, T코드, 원단정보, 업체, 수량
- 미리보기: submission form 양식 테이블
- "엑셀 다운로드" 버튼 → `exportToExcelWithTemplate(data, 'SUBMISSION_FORM')`
- 라벨 생성과 연속 워크플로우: 라벨 생성 완료 → "Submission form도 생성하시겠습니까?" 프롬프트

### 6.2 오더정리파일 엑셀 (요구사항 17)

**Server Actions (`po.ts` 확장):**

| 함수                          | 입력                                        | 출력                 | 로직                                                                                     |
| ----------------------------- | ------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| `exportOrderSummary(filters)` | `{season_id?, plan_stage?, brand: 'COACH'}` | `OrderSummaryData[]` | order_lines WHERE brand='COACH' + products/colors JOIN → 코치 개발팀 양식 열 구조로 매핑 |

**페이지:** `/po/order-summary`

- 필터: 시즌, 플랜 Select
- 미리보기: VirtualDataTable (PO#, 아이템, 칼라, 수량, 단가, 금액, 납기, 상태)
- 누락 항목: 노란 하이라이트 + "미입력" 텍스트
- "엑셀 다운로드" → `exportToExcelWithTemplate(data, 'ORDER_SUMMARY')`

### 6.3 용도별 m 수 체크 (요구사항 18)

**데이터 흐름:**

```
사용자 입력: 용도(DEVELOPMENT/TEST/REPRODUCTION/OTHER), 칼라, 미터 수
→ sample_inventory 조회 (product_id + color_id)
→ 잔여 재고 체크 (qty_meters >= 입력 미터)
→ 부족 시 차단
→ inventory_transactions INSERT (transaction_type: 'USAGE', qty_meters: -입력값)
→ sample_inventory.qty_meters 차감
→ sample_inventory.usage_type, usage_meters UPDATE
```

**Server Actions (`sample-inventory.ts` 확장):**

| 함수                             | 입력                                              | 출력             | 로직                                                                        |
| -------------------------------- | ------------------------------------------------- | ---------------- | --------------------------------------------------------------------------- |
| `trackSampleUsage(data)`         | `{sample_inventory_id, usage_type, usage_meters}` | `ActionResult`   | 재고 체크 → inventory_transactions INSERT → sample_inventory UPDATE         |
| `getSampleUsageSummary(filters)` | `{usage_type?, season_id?, color_id?}`            | `UsageSummary[]` | sample_inventory + inventory_transactions GROUP BY usage_type, color → 집계 |

**페이지:** `/inventory/usage`

- 상단: 용도별 탭 (개발/테스트/재현/기타/전체)
- 입력 폼: 아이템 Select, 칼라 Select, 용도 Select, 미터 수 Input → "등록" 버튼
- 요약 테이블: VirtualDataTable — 용도, 칼라, 사용미터, 잔여재고, 시즌
- 엑셀 내보내기 버튼
- 재고 부족 시: 빨간 경고 토스트 "재고 부족: 잔여 N m"

### 6.4 납기 N일 전 알람 (요구사항 19)

**UI 통합:** 기존 `/notifications/settings` 페이지 확장

- "납기 알림 설정" 섹션 추가
- 알림 일수 체크박스: D-7, D-3, D-1 (기본 전체 선택)
- 사용자별 설정 저장 → notification_settings 테이블

**대시보드 위젯:** 기존 대시보드에 "납기 임박" 위젯 추가

- D-7 이내 오더 목록 (긴급도별 색상: D-1 빨강, D-3 주황, D-7 노랑)
- 클릭 시 해당 오더 상세로 이동

### 6.5 PSD 추출 엑셀 (요구사항 20)

**Server Actions (`transfer.ts` 확장):**

| 함수                                 | 입력       | 출력              | 로직                                                                                         |
| ------------------------------------ | ---------- | ----------------- | -------------------------------------------------------------------------------------------- |
| `exportPSDResults(transferPaperIds)` | `string[]` | `PSDExportData[]` | transfer_papers + transfer_orders JOIN → plate_count, separation_count, psd_parsed_data 추출 |

**페이지:** `/transfer/psd-export`

- 전사지 선택: 체크박스 테이블 (전사지 코드, 아이템, 칼라, 도수, 분판수)
- "일괄 엑셀 내보내기" → `exportToExcelWithTemplate(data, 'PSD_RESULT')`
- 추출 실패 전사지: 회색 + "추출 실패" Badge

### 6.6 VN 인보이스 SP별 (요구사항 21)

**Server Actions (`shipment.ts` 확장):**

| 함수                             | 입력                                   | 출력                 | 로직                                                                                                  |
| -------------------------------- | -------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------- |
| `generateVNInvoiceBySP(filters)` | `{date_from?, date_to?, supplier_id?}` | `VNInvoicePreview[]` | shipments WHERE origin='VN' + shipment_lines → supplier별 그룹핑 → 인보이스 번호 채번 ST-{YY}-V{순번} |
| `confirmVNInvoice(invoiceData)`  | `VNInvoiceConfirmInput`                | `ActionResult`       | shipments.invoice_number UPDATE                                                                       |

**페이지:** `/shipment/vn-invoice`

- SP별 인보이스 목록: VirtualDataTable — 인보이스#, SP명, 생성일, 금액, 상태
- 미리보기: 인보이스 상세 (라인별 아이템, 수량, 단가, 금액)
- PDF 다운로드 버튼
- SP 미지정 출고: "SP 미지정" 상태로 별도 표시

---

## 7. 코치 오더팀 기능 상세 설계

### 7.1 Weekly mail 자동 완성 (요구사항 22)

**데이터 흐름:**

```
사용자가 브랜드 + 주간 범위 선택
→ order_lines WHERE brand={브랜드} AND created_at BETWEEN {week_start} AND {week_end}
→ 집계: 신규 PO 건수, 출고 완료 건수, 미출고 잔량, 납기 임박 건수
→ 이메일 템플릿에 매핑 (HTML 본문 생성)
→ weekly_mail_logs INSERT (status: 'DRAFT')
→ 사용자 확인/수정 후 → Gmail API sendMessage() → status: 'SENT'
```

**Server Actions (`email.ts` 확장):**

| 함수                                   | 입력                                          | 출력                               | 로직                                                                                              |
| -------------------------------------- | --------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| `generateWeeklyMail(brand, weekRange)` | `string, {start: string, end: string}`        | `ActionResult<WeeklyMailPreview>`  | order_lines 집계 → HTML 템플릿 매핑 → weekly_mail_logs INSERT (DRAFT) → 미리보기 반환             |
| `updateWeeklyMail(mailId, updates)`    | `string, {subject?, body_html?, recipients?}` | `ActionResult`                     | weekly_mail_logs UPDATE                                                                           |
| `sendWeeklyMail(mailId)`               | `string`                                      | `ActionResult<{gmail_message_id}>` | weekly_mail_logs 조회 → Gmail API sendMessage() → status='SENT', sent_at, gmail_message_id UPDATE |
| `getWeeklyMailHistory(filters)`        | `{brand?, status?}`                           | `WeeklyMailLog[]`                  | weekly_mail_logs 조회                                                                             |

**페이지:** `/email/weekly-mail`

- 상단: 브랜드 Select + 주간 범위 DatePicker + "메일 생성" 버튼
- 미리보기: HTML 렌더링 (수신자, 제목, 본문)
- 편집: 제목/본문 인라인 편집 (rich text editor)
- "발송" 버튼 → 확인 다이얼로그 → Gmail API 발송
- 발송 이력: 하단 테이블 (발송일, 브랜드, 수신자, 상태)
- 데이터 없음: "해당 주간 데이터가 없습니다" 메시지

### 7.2 ECV 파일 엑셀 자동화 (요구사항 23)

**데이터 흐름:**

```
사용자가 ECV 파일(.xlsx) 업로드
→ Supabase Storage에 저장
→ ecv_uploads INSERT (status: 'PENDING')
→ SheetJS로 파일 파싱 → 데이터 필드 추출 (아이템, 칼라, 수량, 단가, 납기)
→ ecv_uploads UPDATE (status: 'PARSED', extracted_data: JSONB, extracted_count)
→ 사용자 확인 → 코치 오더팀 양식 엑셀 내보내기
```

**Server Actions (`po.ts` 확장):**

| 함수                      | 입력     | 출력                           | 로직                                                                                                       |
| ------------------------- | -------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `parseECVFile(fileId)`    | `string` | `ActionResult<ECVParseResult>` | file_attachments에서 파일 경로 조회 → Supabase Storage 다운로드 → SheetJS 파싱 → ecv_uploads INSERT/UPDATE |
| `exportECVData(uploadId)` | `string` | `ActionResult<ECVExportData>`  | ecv_uploads.extracted_data 조회 → 엑셀 내보내기용 데이터 반환                                              |
| `getECVUploadHistory()`   | 없음     | `ECVUpload[]`                  | ecv_uploads ORDER BY created_at DESC                                                                       |

**페이지:** `/po/ecv`

- 파일 업로드: 드래그앤드롭 영역 + 파일 선택 버튼
- 파싱 결과 미리보기: VirtualDataTable (아이템, 칼라, 수량, 단가, 납기)
- "엑셀 다운로드" → `exportToExcelWithTemplate(data, 'ECV_DATA')`
- 업로드 이력: 하단 테이블 (업로드일, 파일명, 추출건수, 상태)
- 파싱 실패: 빨간 에러 메시지 + 지원 형식 안내

---

## 8. 출고팀 기능 상세 설계

### 8.1 VN SP별 B&S 자동 생성 (요구사항 24)

**Server Actions (`bs.ts` 확장):**

| 함수                       | 입력                             | 출력                              | 로직                                                                                                         |
| -------------------------- | -------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `generateVNBS(filters)`    | `{date_from?, date_to?, brand?}` | `ActionResult<VNBSPreview[]>`     | shipments WHERE origin='VN' + shipment_lines → supplier별 그룹핑 → B&S 미리보기 데이터 (매입/매출 금액 계산) |
| `confirmVNBS(previewData)` | `VNBSConfirmInput[]`             | `ActionResult<{created: number}>` | buying_selling INSERT (region='VN') + buying_selling_lines INSERT                                            |

**페이지:** `/bs/vn-auto`

- 필터: 기간, 브랜드
- 미리보기: SP별 카드 (매입합계, 매출합계, 마진)
- 각 카드 내 라인 테이블 (인라인 수정 가능)
- "확정" → buying_selling 테이블에 저장
- 생성 이력: 하단 테이블

### 8.2 전사지 수량 정리 (요구사항 25)

**Server Actions (`transfer.ts` 확장):**

| 함수                                  | 입력                                                       | 출력                     | 로직                                                                                                                                                                        |
| ------------------------------------- | ---------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getTransferQuantityByType(planType)` | `'CONNIE'\|'RESERVATION'\|'RMPO'\|'OTHER_PLAN'\|'BLANKET'` | `TransferQuantityItem[]` | order_lines WHERE plan_stage 매칭 → transfer_papers LEFT JOIN (product_id + color_id) → 필요수량 = SUM(open_quantity), 현재재고 = fg_stock + film_stock, 부족 = 필요 - 현재 |
| `confirmTransferQuantity(items)`      | `TransferQuantityConfirm[]`                                | `ActionResult`           | transfer_papers.fg_stock/film_stock UPDATE                                                                                                                                  |

**페이지:** `/transfer/quantity-organize`

- 유형별 탭: Connie / Reservation / rmpo / 다른plan / Blanket
- 테이블: VirtualDataTable — 전사지코드, 아이템, 칼라, 필요수량, 현재재고, 부족수량
    - 부족 행: 빨간 배경
- 엑셀 내보내기 + "확정" 버튼 (재고 업데이트)
- 전사지 미매칭 라인: "전사지 미매칭" 상태로 하단 별도 그룹

### 8.3 베트남 재고 입력 (요구사항 26)

**Server Actions (`transfer.ts` 확장):**

| 함수                               | 입력                                            | 출력                                | 로직                                                                                                                     |
| ---------------------------------- | ----------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `importVNStock(data)`              | `{transfer_paper_id, fg_stock?, film_stock?}[]` | `ActionResult<{updated: number}>`   | 각 항목: transfer_stock_transactions INSERT (transaction_type: 'VN_IMPORT') → transfer_papers.fg_stock/film_stock UPDATE |
| `importVNStockFromExcel(fileData)` | `ArrayBuffer`                                   | `ActionResult<VNStockImportResult>` | SheetJS 파싱 → roll_number로 transfer_papers 매칭 → 일괄 업데이트                                                        |
| `getVNStockHistory(filters)`       | `{date_from?, date_to?}`                        | `VNStockTransaction[]`              | transfer_stock_transactions WHERE transaction_type='VN_IMPORT' 조회                                                      |

**페이지:** `/transfer/vn-stock`

- 입력 모드 탭: 수동 입력 / 엑셀 업로드
- 수동: 전사지코드 검색 Input + FG/FILM 수량 Input → "입력" 버튼
- 엑셀: 드래그앤드롭 업로드 → 파싱 결과 미리보기 → "일괄 입력" 버튼
- 입력 이력: VirtualDataTable — 입력일, 전사지코드, 변경전/후 수량, 입력자
- 미등록 전사지: 경고 + 신규 등록 안내 링크

### 8.4 위클리→전사지 자동 입력 (요구사항 27)

**Server Actions (`transfer.ts` 확장):**

| 함수                              | 입력                      | 출력                                    | 로직                                                                                                       |
| --------------------------------- | ------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `importWeeklyToTransfer(filters)` | `{date_from, plan_type?}` | `ActionResult<WeeklyTransferPreview[]>` | order_lines WHERE created_at >= date_from → product_id + color_id로 transfer_papers 매칭 → 미리보기 데이터 |
| `confirmWeeklyToTransfer(items)`  | `WeeklyTransferConfirm[]` | `ActionResult<{updated: number}>`       | transfer_papers UPDATE + transfer_orders INSERT/UPDATE                                                     |

**페이지:** `/transfer/weekly-import`

- 필터: 시점(DatePicker) + plan 유형 Select
- 미리보기: VirtualDataTable — 오더라인, 전사지코드, 아이템, 칼라, 수량
- "확정" → transfer_papers/transfer_orders 업데이트
- 전사지 미연결 라인: 건너뛰기 + 로그 기록
- 입력 이력: 하단 테이블

### 8.5 거래명세표 생성 (요구사항 28, 29)

**Server Actions (`shipment.ts` 확장):**

| 함수                                            | 입력                                                       | 출력                                        | 로직                                                                                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `generateTransactionStatement(target, filters)` | `'SIMONE'\|'PUNGKOOK', {date_from?, date_to?, season_id?}` | `ActionResult<TransactionStatementPreview>` | shipments + shipment_lines WHERE supplier 매칭 → 거래명세표 미리보기. 시몬느: 인스펙션 데이터(pending_factory_shipments) JOIN으로 롤/미터 데이터 반영 |
| `confirmTransactionStatement(data)`             | `TransactionStatementConfirm`                              | `ActionResult<{statement_id}>`              | transaction_statements INSERT + transaction_statement_lines INSERT. 번호 채번: ST-{YY}-G{순번}                                                        |

**페이지:** `/shipment/transaction-statement`

- 시몬느/풍국 탭
- 필터: 기간, 시즌
- 미리보기: 거래명세표 양식 (헤더 + 라인 테이블 + 합계)
- 인스펙션 미완료 건: "인스펙션 미완료" Badge
- PDF/엑셀 다운로드 + 발행 이력

### 8.6 출고예정 리스트 (요구사항 30, 31)

**Server Actions (`shipment.ts` 확장):**

| 함수                                            | 입력                                                       | 출력                 | 로직                                                                                                   |
| ----------------------------------------------- | ---------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------ |
| `generateShipmentListByTarget(target, filters)` | `'SIMONE'\|'PUNGKOOK', {season_id?, date_from?, date_to?}` | `ShipmentListItem[]` | order_lines WHERE supplier 매칭 AND open_quantity > 0 → 납기일 정렬. 납기 미설정 라인은 하단 별도 그룹 |

**페이지:** `/shipment/planned-list`

- 시몬느/풍국 탭
- 테이블: VirtualDataTable — 아이템명, 칼라, 오더수량, ETD, 공장명, 납기상태
- 납기 미설정: 하단 별도 그룹 (회색)
- 엑셀/PDF 내보내기

### 8.7 부킹 디테일 (요구사항 32, 35)

**Server Actions (`shipment.ts` 확장):**

| 함수                                   | 입력                                              | 출력                                 | 로직                                                                                                                   |
| -------------------------------------- | ------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `generateBookingDetail(type, filters)` | `'PUNGKOOK'\|'FORWARDER', {date_from?, date_to?}` | `ActionResult<BookingDetailPreview>` | PUNGKOOK: 출고예정 리스트 기반. FORWARDER: order_lines.factory_confirmed_etd 기준 sorting → 동일 공장/동일 납기 그룹핑 |
| `confirmBookingDetail(data)`           | `BookingDetailConfirm`                            | `ActionResult<{booking_id}>`         | booking_details INSERT + booking_detail_lines INSERT                                                                   |
| `generateForwarderBooking(filters)`    | `{date_from?, date_to?}`                          | `ActionResult<BookingDetailPreview>` | factory_confirmed_etd sorting → 부킹 디테일 생성 + 이메일 발송 옵션                                                    |

**페이지:** `/shipment/booking`

- 풍국/포워더 탭
- 미리보기: 부킹 디테일 양식 (출고예정일, 아이템, 수량, 롤수, 무게, 도착지, 운송방법)
- 운송 정보 누락: "미입력" 상태 표시 + 수동 입력 필드
- 수정 → 확정 → 엑셀/PDF 내보내기
- 포워더 탭: "이메일 발송" 버튼 (Gmail API)
- 이력: 하단 테이블

### 8.8 패킹리스트/Contract file (요구사항 33)

**Server Actions (`shipment.ts` 확장):**

| 함수                                     | 입력     | 출력                                   | 로직                                                                                                                             |
| ---------------------------------------- | -------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `generatePackingAndContract(shipmentId)` | `string` | `ActionResult<PackingContractPreview>` | shipments + shipment_lines 조회 → 패킹리스트(롤별 상세) + contract file(계약조건, 금액) 데이터 생성. 롤 상세 없으면 총 수량 기반 |

**페이지:** `/shipment/packing-contract`

- 출고 건 선택: 검색/Select
- 패킹리스트 미리보기: 롤별 상세 테이블 (롤번호, 미터수, 무게) + 합계
- Contract file 미리보기: 계약조건, 아이템 상세, 금액
- PDF 다운로드 (패킹리스트 + contract 세트)
- 롤 상세 미입력: "롤 상세 미입력" 경고 + 총 수량 기반 생성

### 8.9 인보이스 sorting B&S 자동 입력 (요구사항 34)

**Server Actions (`bs.ts` 확장):**

| 함수                                            | 입력                                                    | 출력                               | 로직                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `generateBSFromInvoiceSorting(sortBy, filters)` | `'DATE'\|'SUPPLIER'\|'INVOICE', {date_from?, date_to?}` | `ActionResult<BSSortingPreview[]>` | shipments WHERE status='CONFIRMED' → sortBy 기준 정렬 → B&S 미리보기 (매입/매출 금액 자동 계산) |
| `confirmBSSorting(previewData)`                 | `BSSortingConfirm[]`                                    | `ActionResult<{created: number}>`  | buying_selling + buying_selling_lines INSERT                                                    |

**페이지:** `/bs/auto-import`

- sorting 기준 Select: 날짜순 / 업체순 / 인보이스번호순
- 필터: 기간
- 미리보기: VirtualDataTable — 인보이스#, 업체, 아이템, 매입금액, 매출금액
- 단가 미입력 건: "단가 미입력" 상태로 제외
- 수정 → 확정 → 이력

---

## 9. 신규 공유 타입 정의

`packages/shared/src/types/` 에 추가/확장할 타입:

### `anomaly.ts` 확장

- `StockExcessItem`, `StockExcessFilters`

### `shipment.ts` 확장

- `InvoicePreview`, `InvoiceConfirmInput`, `MaterialSelection`
- `VNInvoicePreview`, `TransactionStatementPreview`, `ShipmentListItem`
- `BookingDetailPreview`, `PackingContractPreview`

### `bs.ts` 확장

- `BSBySupplierSummary`, `BSColorRule`, `VNBSPreview`, `BSSortingPreview`

### `development.ts` 확장

- `ClassificationResult`, `ClassificationQueueItem`, `KoreanSummaryResult`

### `email.ts` 확장

- `GmailLabelRule`, `WeeklyMailPreview`, `WeeklyMailLog`

### `transfer.ts` 확장

- `TransferQuantityItem`, `VNStockTransaction`, `WeeklyTransferPreview`, `PSDExportData`

### `po.ts` 확장

- `ReorderItem`, `OrderSummaryData`, `ECVParseResult`, `ECVUpload`

### `labels.ts` (신규)

- `SubmissionFormData`, `TypoCheckResult`, `LabelFieldMap`

### `design.ts` 확장

- `CompareResult`

### `files.ts` (신규)

- `FileRecommendation`

---

## 10. 사이드바 네비게이션 추가

기존 `app-sidebar.tsx`에 신규 페이지 메뉴 추가:

| 섹션      | 메뉴             | 경로                            | 아이콘           |
| --------- | ---------------- | ------------------------------- | ---------------- |
| 이상감지  | 재고 초과 분석   | /anomaly/stock-excess           | AlertTriangle    |
| PO 관리   | 발주 필요 리스트 | /po/reorder-list                | ClipboardList    |
| PO 관리   | 오더정리파일     | /po/order-summary               | FileSpreadsheet  |
| PO 관리   | ECV 파일         | /po/ecv                         | FileUp           |
| 개발 관리 | 코멘트 분류      | /dev/comments/classify          | MessageSquare    |
| 라벨      | Submission form  | /labels/submission              | FileText         |
| 출고 관리 | 위클리 인보이스  | /shipment/weekly-invoice        | Receipt          |
| 출고 관리 | VN 인보이스      | /shipment/vn-invoice            | Receipt          |
| 출고 관리 | 거래명세표       | /shipment/transaction-statement | FileText         |
| 출고 관리 | 출고예정 리스트  | /shipment/planned-list          | List             |
| 출고 관리 | 부킹 디테일      | /shipment/booking               | Ship             |
| 출고 관리 | 패킹/Contract    | /shipment/packing-contract      | Package          |
| B&S       | 업체별 정리      | /bs/by-supplier                 | Building         |
| B&S       | VN B&S 자동      | /bs/vn-auto                     | Zap              |
| B&S       | B&S 자동 입력    | /bs/auto-import                 | ArrowDownToLine  |
| 전사지    | 수량 정리        | /transfer/quantity-organize     | Calculator       |
| 전사지    | VN 재고 입력     | /transfer/vn-stock              | Warehouse        |
| 전사지    | 위클리 입력      | /transfer/weekly-import         | ArrowRightToLine |
| 전사지    | PSD 추출         | /transfer/psd-export            | FileImage        |
| 재고      | 용도별 사용량    | /inventory/usage                | BarChart3        |
| 이메일    | Gmail 규칙       | /email/rules                    | Mail             |
| 이메일    | Weekly mail      | /email/weekly-mail              | Send             |

---

## 11. 의존 관계 그래프

```
Task 1 (DB 마이그레이션) ← 완료
    │
    ├→ Task 2 (엑셀 유틸) ← 독립
    ├→ Task 3 (AI 클라이언트) ← 독립
    ├→ Task 4 (Gmail 확장) ← 독립
    ├→ Task 5 (스케줄러) ← 독립
    │
    ├→ Tasks 6-11 (MK 개발팀) ← Task 3 의존 (AI)
    ├→ Tasks 12-16 (MK 오더팀) ← Task 4 의존 (Gmail)
    ├→ Tasks 17-18 (경리팀) ← 독립
    ├→ Tasks 19-24 (코치 개발팀) ← Task 2 의존 (엑셀), Task 5 의존 (스케줄러)
    ├→ Tasks 25-26 (코치 오더팀) ← Task 2 의존 (엑셀), Task 4 의존 (Gmail)
    └→ Tasks 27-35 (출고팀) ← Task 2 의존 (엑셀)

    Task 36 (Checkpoint) ← 전체 완료 후
```
