# IMPL05 — F-4 구현 결과 1차/2차/3차 문서 역검증

## 절대 기준 (CLAUDE.md 준수)

이 검증은 **기억이 아닌 문서**에 의존한다. 각 화면별로:
1. **3차** D09 Screen 스펙을 Read로 직접 확인
2. **2차** D08/D07/S문서 매핑 확인
3. **1차** raw-analysis (MKO/COO/SHP/VNS/MKD/INT-005) 1:1 대조
4. **현 구현** Read로 확인 후 갭 식별

코드 수정 없이 갭만 정리한다.

---

## 1. 통합 위클리 (`/weekly`) — Screen 03

### 1.1 D09 §3.6a 18개 기본 컬럼 vs 구현

| # | 컬럼 (D09 §3.6a) | DB 필드 | 구현 | 상태 |
|---|----------------|---------|------|------|
| 1 | 상태 | status | ✓ | OK |
| 2 | 브랜드 | brand | ✓ | OK |
| 3 | SP | sp_id → kr_display_name | ✓ | OK |
| 4 | 아이템 | item_id → common_name | ✓ | OK |
| 5 | 컬러 | color_id → color_name_en | ✓ | OK |
| 6 | PO# | po_number | ✓ | OK |
| 7 | 구분 | division | ✓ | OK |
| 8 | 오더 수량 | order_qty_m | ✓ | OK |
| 9 | 출고 수량 | shipped_qty_m | ✓ | OK |
| 10 | 잔여 수량 | open_qty_m | ✓ | OK |
| 11 | Selling | selling_price | ✓ | OK |
| 12 | Buying | buying_price | ✓ | OK |
| 13 | 공장 납기 | confirmed_xmill | ✓ | OK |
| 14 | SP 납기 | sp_request_date | ✓ | OK |
| 15 | 공장 | factory_name | ✓ | OK |
| 16 | 목적지 | ship_to_destination | ✓ | OK |
| 17 | 운송 | ship_mode | ✓ | OK |
| 18 | PI | pi_issued | ✓ | OK |

→ **18개 기본 컬럼은 모두 구현됨.**

### 1.2 D08 §2.2 38필드 매핑 vs 구현 — 누락 7개

| # | 필드 (D08) | DB 필드 | 구현 | 갭 |
|---|----------|---------|------|------|
| ⑩ | **단위** | unit | ❌ | M으로 고정 표시 안 됨 |
| ⑪ | **공장 매입가** | factory_price | ❌ | Coach 5단 가격 중 누락 |
| ⑭ | **Tooling** | tooling_cost | ❌ | Coach 5단 가격 중 누락 |
| ⑮ | **Surcharge** | surcharge | ❌ | Coach 5단 가격 중 누락 |
| ㉙ | **B&S 반영** | bs_processed | ❌ | 컬럼 자체 미표시 |
| ㊲ | **변동 이력 COMMENTS** | order_events | ❌ | 위클리에 컬럼 없음 (history 모달은 있음) |
| ㊳ | **결제 조건** | payment_terms | ❌ | 컬럼 자체 미표시 |

### 1.3 D08e §1 신규 8필드 vs 구현

| 필드 | 구현 | 상태 |
|------|------|------|
| OF Mois | ✓ | OK |
| 미 등록일 | ✓ | OK |
| STD | ✓ | OK |
| 미 인증 발송 | ✓ | OK |
| (pink) note 1, 2 | ✓ | OK |
| AD-COH | ✓ | OK |
| Bulk Status | ✓ | OK |

→ **D04e/D08e 신규 8필드 모두 반영.**

### 1.4 D09 §3.6 컬럼 설정 ⚙️ 모달

| 항목 | 구현 |
|------|------|
| 표시/숨김 토글 | ⚠️ ErpDataTable 기본 기능만, 별도 모달 X |
| 프리셋 (MK/Coach/출고/경리) | ❌ 미구현 |
| 사용자별 저장 (`user_profiles.ui_settings` JSONB) | ❌ 미구현 |
| 컬럼 순서 (drag) | ✓ enableColumnReorder |
| 폭 조정 | ✓ enableColumnResize |

### 1.5 D09 §3.7 인라인 편집 13개 필드

| 필드 | 스펙 | 구현 |
|------|------|------|
| 오더 수량 | 숫자 | ✓ editable |
| Selling 단가 | 숫자 | ✓ |
| Buying 단가 | 숫자 | ✓ |
| 공장 배정 | **드롭다운** (유성/씨원/CNS/FULIN) | ⚠️ 텍스트 (드롭다운 아님) |
| 공장 확정 납기 | 날짜 | ✓ |
| 목적지 | **드롭다운** (SP 마스터) | ⚠️ 텍스트 |
| 운송 방식 | **드롭다운** (SEA/AIR/COURIER) | ⚠️ 텍스트 |
| 인보이스# | 텍스트 | ✓ |
| **PI 발행** | **체크박스** | ❌ read-only |
| 출고 수량 | 숫자 | ✓ |
| 실출하일 | 날짜 | ✓ |
| **패킹 상태** | 드롭다운 | ❌ 컬럼 없음 |
| **B&S 반영** | 체크박스 | ❌ 컬럼 없음 |
| **COMMENTS** | 텍스트 + 날짜 자동 삽입 | ❌ 컬럼 없음 |

→ **드롭다운 3개 + 체크박스 1개 + 컬럼 자체 누락 3개**.

### 1.6 D09 §3.10 Realtime 동기화

| 항목 | 구현 |
|------|------|
| Supabase Realtime channel 구독 | ⚠️ `createBrowserSupabaseClient` import만, 실제 channel 코드 미확인 |
| 변경 행 노란 배경 2초 하이라이트 | ❌ |
| 동시 편집 충돌 알림 ("Stanley가 수정") | ❌ |

### 1.7 D09 §3.11 에지 케이스

| 케이스 | 구현 |
|--------|------|
| 18,000행 가상 스크롤 | ✓ (pagination="virtual") |
| **좌측 5컬럼 sticky** | ❌ ErpDataTable 옵션 미적용 (또는 미확인) |
| 모바일 카드 뷰 | ❌ |
| 동시 수정 충돌 감지 | ❌ |
| 수량 변경 "100-5" 형태 이력 | ⚠️ logOrderEvent 호출 — `field_changes` 형식 |
| 신규 오더 수동 추가 폼 | ⚠️ createOrder action 있음, UI 모달 미확인 |
| nuqs URL 상태 | ✓ |

### 1.8 D08e §3 셀별 강조

| 조건 | 구현 |
|------|------|
| 수량 변경 시 분홍 글자 | ❌ |
| 납기 지연 시 빨강 글자 | ❌ |
| 납기 임박 (D-3 이내) 주황 배경 | ❌ |
| 단가 이상치 (평균 ±20%) 빨강 | ❌ |
| 미 인증 발송 빨강 배경 | ✓ (행 색상으로 구현) |

### 1.9 INT-005 위클리 관련 요구사항

| 요구 | 팀 | 구현 |
|------|----|------|
| MK 오더팀 #2: PI 일괄 + PENDING/STD 차트 연동 | MK오더 | ⚠️ STD 자동 매칭은 추가, PI 화면 연동 별도 |
| 코치 오더팀 #2: 시즌별/1년치 추출 | Coach오더 | ✓ Excel 내보내기 |
| 코치 오더팀 #3: Daily Report 자동 | Coach오더 | ❌ |
| 코치 오더팀 #4: Weekly Mail 자동 | Coach오더 | ❌ |
| 출고팀 #5: 시몬느 거래명세표 | 출고 | ❌ |
| 출고팀 #6: 풍국 거래명세표 | 출고 | ❌ |
| 출고팀 #7~8: 출고예정 리스트 | 출고 | ❌ |
| 출고팀 #11: 포워더 부킹 자동화 | 출고 | ⚠️ AutoBookingModal 있음, 위클리 트리거 |

---

## 2. 컬러 트라이얼 (`/development/trials`) — Screen 11

### 2.1 D09 §11.3 목록 9컬럼 vs 구현

| 컬럼 (D09) | 구현 | 갭 |
|----------|------|------|
| 상태 | ✓ status_color | OK |
| 브랜드 | ⚠️ Season cell 안에 표시 | 별도 컬럼이 더 명확 |
| 시즌 | ✓ | OK |
| **단계 (dev_stage)** | ⚠️ proto/mkt 분리되어 있음 | 4단계 (Proto/LO/DP2/MW) 명시 컬럼 X |
| 아이템 | ✓ | OK |
| 컬러 | ✓ | OK |
| **차수 (trial_number)** | ❌ | 별도 컬럼 없음 (events에서만) |
| 담당 (requester) | ✓ | OK |
| **승인자 (approver)** | ❌ | 컬럼 자체 없음 |
| 날짜 | ✓ created_at | OK |

### 2.2 D09 §11.4 상세 화면 — 별도 라우트

| 항목 | 스펙 | 구현 |
|------|------|------|
| URL `/development/trials/{trial_id}` | 별도 라우트 | ❌ 사이드 패널만 |
| 기본 정보 박스 | 아이템/컬러/브랜드/시즌/타입/요청자/담당 | ⚠️ 사이드 패널에 일부 |
| 트라이얼 이력 타임라인 | 차수별 ETD/도착/MK Comment 원문/AI 한국어 요약/결과 | ⚠️ events 표시, base/tonal/optic 분리 X |
| **연관 정보 (관련 오더/테스트/벌크/FDS 링크)** | 4개 링크 | ❌ |
| "코멘트 수동 입력" 버튼 | ✓ 코멘트 스레드 | OK |
| **"이메일에서 가져오기 (AI)"** | LLM 분석 | ❌ |
| **"다음 차수 생성"** | 차수 자동 증가 | ❌ |

### 2.3 D09 §11.5 MK Comment AI 가져오기 (전체 미구현)

| 단계 | 스펙 | 구현 |
|------|------|------|
| 이메일 텍스트 입력 폼 | textarea | ❌ |
| Gmail 자동 가져오기 | gmail-client.ts 활용 | ❌ |
| LLM 분석 (base/tonal/optic) | Anthropic API | ❌ |
| 한국어 요약 자동 생성 | ai_summary_kr 컬럼 채움 | ❌ |
| 트라이얼 자동 매칭 | item × color × season × 차수 | ❌ |
| 반영 시 status/comment_*/ai_summary_kr 자동 채움 | INSERT/UPDATE | ❌ |

### 2.4 D09 §11.6 Coach 전용 필드

| 필드 | 구현 |
|------|------|
| dev_stage (Proto/LO/DP2/MW) | ✓ DB 컬럼 존재, UI 컬럼 X |
| trial_type LAB_DIP | ✓ DB 컬럼 |
| **FULIN 내부 승인 (Jay 승인)** | ❌ |
| **STD Card 상태 (done/hold)** | ❌ |
| **Script 여부 (WITH_SCRIPT/NO_SCRIPT)** | ❌ |

### 2.5 D09e §5 신규 / 1차 MKD-012 PDF 풀스캔 vs 구현

| 항목 | 구현 |
|------|------|
| 4단계 상태 색상 행 | ✓ |
| KPI 박스 (4상태 + 4사업부) | ✓ |
| 컬러 스와치 이미지 표시 | ✓ |
| **컬러 스와치 업로드 UI** | ❌ |
| PROTO/MKT 분리 | ✓ |
| events 타임라인 (사이드 패널) | ✓ |
| 코멘트 스레드 (MS 위젯 스타일) | ✓ |
| **Pantone 변경 추적 모달** | ❌ |
| **Requester 부서 자동 매핑 (MMK/MKO)** | ⚠️ 표시 없음 |

### 2.6 INT-005 개발팀 요구

| 요구 | 팀 | 구현 |
|------|----|------|
| MK 개발팀 #2 MK Comment 자동 정리 | MK개발 | ❌ |
| MK 개발팀 #5 테스트 자동 정리 | MK개발 | Screen 12 별도 |
| 코치 개발팀 #1~7 Coach 트라이얼 다양 | Coach개발 | 부분 |

---

## 3. STD list (`/development/std-list`) — Screen 21 (신규, D09e §6)

### 3.1 D09e §6 핵심 항목

| 항목 | 구현 |
|------|------|
| 10컬럼 그리드 | ✓ (registered_date/season/item/color/submit/approval/trial/code 등) |
| 행 색상 (yellow/gray/white) | ✓ |
| 7,000행 가상 스크롤 | ✓ pagination="virtual" |
| 시즌/상태/아이템/컬러 필터 | ⚠️ 일부 (status filter만 / 시즌 없음) |
| Carry-Over 자동 감지 | ⚠️ checkCarryOver action 있음, UI 트리거 X |
| **"too old" 자동 알림** | ⚠️ anomaly_rules 등록, 배치 작업 없음 |
| Excel 가져오기 | ❌ |
| Excel 내보내기 | ✓ |
| 컬러 스와치 업로드 | ❌ |

### 3.2 1차 MKD-006 PDF 풀스캔 — 10컬럼 매핑

| MKD-006 컬럼 | DB 필드 | UI 표시 |
|-------------|---------|--------|
| DATE | registered_date | ✓ |
| SEASON | season_code | ✓ |
| (suffix MAINLINE/OUTLET) | season_suffix | ✓ |
| ITEM NAME | item_name_full + items.common_name | ✓ |
| COLOR | color_name_full + base_color + pantone | ✓ |
| Submit date | submit_date | ✓ |
| Approval date | approval_date | ✓ |
| Trial # (자유 메모) | current_trial_note | ✓ |
| Approval Code | approval_code | ✓ |
| Approval Swatch | approval_swatch_path | ⚠️ DB 있음, 업로드 UI X |
| MILL (자유 메모) | mill / notes | ✓ |

→ **10컬럼 모두 표시됨.**

---

## 4. 출하 (`/shipment`) — Screen 06

### 4.1 D09 §6.3 칸반 vs 구현

| 항목 | 구현 |
|------|------|
| 칸반 4단계 (부킹 대기/패킹/출하/인도) | ✓ |
| 테이블 뷰 토글 | ✓ |
| KPI 카드 6단계 | ✓ |
| 새 출하 등록 | ⚠️ 버튼만 |
| 부킹 자동 생성 | ✓ AutoBookingModal |

### 4.2 D09e §2 신규 항목

| 항목 | 구현 |
|------|------|
| **Vessel Schedule 캘린더** | ❌ 캘린더 X, **테이블 형태**로만 (VesselScheduleList) |
| 카톡 텍스트 입력 폼 | ✓ KakaoInboxDialog |
| **카톡 이미지 OCR (Vision 모델)** | ❌ — text only |
| Tet 자동 강조 (행 오렌지) | ✓ |
| LCL/FCL 토글 | ❌ — 컬럼 둘 다 표시만, 토글 X |
| Cutoff 24h 빨강 강조 | ✓ |

### 4.3 PDF 출력

| PDF | 템플릿 | 화면 트리거 |
|-----|------|-----------|
| Booking Request | ✓ booking-template.tsx | ❌ 화면에서 호출 미확인 |
| Packing List | ✓ packing-list-template.tsx | ❌ 화면에서 호출 미확인 |

→ **PDF 템플릿은 작성됨, 화면에서 다운로드 버튼/액션 연결 미확인**.

### 4.4 1차 VNS-006/015/016/017 PDF 풀스캔 매핑

| 항목 | 구현 |
|------|------|
| VNS-006 빨강 강조 8셀 | ✓ booking-template.tsx에 RED 스타일 |
| VNS-006 BL Nature Code/Final destination | ✓ shipments 컬럼 + UI? — UI 미확인 |
| VNS-015 16박스 + Box 3 B/L Consignee | ⚠️ DB 컬럼은 있음, invoice-template.tsx 보강 미확인 |
| VNS-015 Coach CM/Tooling 컬럼 | ⚠️ DB 컬럼 있음, UI 미반영 |
| VNS-016 패킹 11컬럼 + CPS | ✓ packing-list-template.tsx |
| VNS-017 LCL/FCL 이중 컷오프 | ⚠️ DB 컬럼만 |
| VNS-017 Tet Before/After | ✓ tet_phase 컬럼 |

---

## 5. 인보이스 (`/shipment/invoice`) — Screen 07

### 5.1 D04e §3.4 invoices 신규 컬럼 vs UI 적용

| 컬럼 | DB 적용 | UI/PDF 반영 |
|------|--------|-----------|
| bl_consignee_name | ✓ | ⚠️ invoice-template.tsx 보강 미확인 |
| payment_term_extra | ✓ | ⚠️ |
| beneficiary_bank_* | ✓ | ⚠️ |
| plan_remark | ✓ | ⚠️ |
| signature_image_url | ✓ | ❌ |
| invoice_lines.cm_code | ✓ | ⚠️ |
| invoice_lines.tooling_cost_usd | ✓ | ⚠️ |

→ **마이그레이션은 적용. 인보이스 페이지/PDF에 신규 필드 반영 여부 미확인**.

---

## 6. B&S (`/finance/bs`) — Screen 08

### 6.1 D09 §8.3 화면 + D09e §4 vs 구현

| 항목 | 구현 |
|------|------|
| 11컬럼 그리드 (THICK. 추가) | ✓ |
| 좌측 4컬럼 sticky | ❌ 명시적 sticky 옵션 미적용 |
| INV NO. 자동 그룹핑 + 소계 | ✓ |
| 색상 토글 (yellow/red) | ✓ |
| 부가 비용 라인 추가 모달 | ✓ |
| line_type 분기 (TRADE/COST/DOMESTIC) | ✓ |
| G-code 거래명세표 KRW only | ✓ 표시 |
| 한국 vs 베트남 라벨 역전 자동 | ⚠️ buying_currency/selling_currency 분리 가능, 자동 처리 미확인 |
| 마진 자동 계산 | ⚠️ buying_selling.margin_amount 컬럼 사용? |

### 6.2 D09 §8.4 자동 생성 매핑

| B&S 필드 | 매핑 | 자동 생성 구현 |
|---------|------|------------|
| 출하 확정 → buying_selling 자동 INSERT | SHP-003 8필드 | ❌ TODO 표시 |

→ **B&S 자동 생성 (출하→인보이스→B&S 체인) 미구현**.

### 6.3 D09 §8.5 CEO 결재 플로우

| 단계 | 구현 |
|------|------|
| approval_status 'DRAFT' → 'SUBMITTED' | ⚠️ button 있음 |
| CEO 알림 (인앱 + 카카오톡) | ❌ |
| CEO 'APPROVED'/'REJECTED' | ❌ Submit 버튼만, decide flow 미연결 |
| D11 approval_system 연동 | ❌ B&S target_type 미등록 |

### 6.4 1차 SHP-002/003 + INT-005 경리팀

| 항목 | 구현 |
|------|------|
| SHP-002 결재 3칸 PDF | ✓ bs-template.tsx |
| SHP-002 11컬럼 | ✓ |
| SHP-002 노랑/빨강 강조 | ✓ |
| SHP-002 부가 비용 라인 | ✓ |
| SHP-002 G-code 분기 | ✓ |
| SHP-003 8필드 자동 매핑 | ❌ |
| INT-005 경리팀 #1 B&S → 물품대 자동 | ❌ |

---

## 7. CEO 대시보드 (`/`) — Screen 10

### 7.1 D09 §10 vs 구현

| KPI | 데이터 소스 | 구현 |
|-----|----------|------|
| 마진율 | sales_orders/buying_selling 집계 | ❌ MOCK_DASHBOARD |
| 납기 준수율 | shipments | ❌ MOCK |
| NC 비율 | non_conformances | ❌ MOCK |
| ML 소진율 | ml_inventory | ❌ MOCK |
| **미 인증 발송 (D09e §10)** | shipped_without_std | ✓ RiskShipmentKpi |
| **시즌별 개발 진행률 (D09e §10)** | color_trials | ✓ RiskShipmentKpi |
| 브랜드별 마진 차트 | buying_selling GROUP BY brand | ❌ MOCK |
| Activity Feed | order_events | ❌ MOCK |

→ **신규 KPI 2개만 live, 나머지는 mock**.

---

## 8. 알림/위험 감지 (D09 N1, IMPL04 §5)

### 8.1 anomaly_rules 등록 (DB)

| 규칙 | 등록 | 실행/감지 |
|------|------|----------|
| STD 미승인 출하 | ✓ rule_id 7 | ⚠️ 컬럼 채움만, 알림 미발송 |
| Cutoff 임박 24h/48h | ✓ rule_id 8/9 | ❌ 배치 X |
| Tet 영향 항해 | ✓ rule_id 10 | ❌ |
| STD too old (4년) | ✓ rule_id 11 | ❌ |
| Pantone 변경 추적 | ✓ rule_id 12 | ❌ |
| 단가 이상치 ±20% | ✓ rule_id 13 | ❌ |

→ **규칙은 DB에 등록. 실제 감지 배치/Edge Function 없음. 알림 발송 없음.**

---

## 9. 갭 통계

| 카테고리 | 갭 건수 |
|---------|--------|
| 위클리 누락 컬럼 (D08 38필드) | 7개 |
| 위클리 인라인 편집 부족 | 4개 (드롭다운 3 + 체크박스 1 + 컬럼 X 3) |
| 위클리 Realtime/sticky/모바일 | 5개 |
| 위클리 셀별 강조 | 4개 |
| 트라이얼 상세 라우트 | 1개 (`/development/trials/{id}`) |
| 트라이얼 MK Comment AI | 5개 (전체) |
| 트라이얼 Coach 전용 | 3개 |
| 트라이얼 D09e 신규 | 2개 (스와치 업로드 / Pantone 변경 모달) |
| STD list 누락 | 3개 (Carry-Over UI / Excel 가져오기 / too-old 배치) |
| 출하 카톡 OCR (이미지) | 1개 |
| 출하 PDF 화면 트리거 | 2개 (Booking/Packing) |
| 인보이스 신규 필드 UI/PDF 반영 | 7개 |
| B&S 자동 생성 | 1개 (큰 작업) |
| B&S CEO 결재 플로우 | 1개 (D11 연동) |
| 대시보드 mock → live | 6개 |
| anomaly 감지/알림 | 6개 (배치 + Edge Function) |
| INT-005 미구현 | 6개 (Daily/Weekly Mail / 시몬느·풍국 거래명세표/출고리스트 / B&S→물품대) |

**총 갭: 약 70+ 항목**

---

## 10. 우선순위 (CEO/현업 영향 기준)

### 10.1 즉시 수정 권장 (기본 화면 결함)
1. 위클리 누락 컬럼 7개 (특히 COMMENTS, B&S 반영, Tooling/Surcharge)
2. 위클리 인라인 편집 드롭다운 3개 (공장/목적지/운송)
3. 위클리 PI 체크박스 (현재 read-only)
4. 위클리 좌측 5컬럼 sticky
5. 위클리 셀별 강조 (단가 이상치/납기 지연)

### 10.2 핵심 자동화 (현업 일상 업무 직결)
6. B&S 자동 생성 (출하 확정 → 인보이스 → B&S 체인) — INT-005 경리팀 #1
7. MK Comment AI 가져오기 (이메일 → LLM → 트라이얼 반영) — INT-005 MK개발팀 #2
8. 트라이얼 상세 라우트 + 연관 정보 링크
9. anomaly 감지 배치 (Cutoff 알림/Tet 감지/단가 이상치)

### 10.3 INT-005 기능 미구현
10. 시몬느/풍국 거래명세표 자동 생성 (출고팀 #5/#6)
11. 출고예정 리스트 자동 (출고팀 #7/#8)
12. 코치 Daily Report / Weekly Mail 자동 (코치오더팀 #3/#4)
13. Coach 트라이얼 FULIN 승인 / STD Card / Script 필드

### 10.4 대시보드 정확도
14. CEO 대시보드 mock → live 데이터 (6개 KPI)
15. 인보이스/PI 신규 필드 UI/PDF 반영 (B/L Consignee 라벨, Tooling, Plan Remark)
16. 카톡 이미지 OCR Edge Function (Vision 모델)

### 10.5 보조 기능
17. 컬러 스와치 업로드 UI
18. Pantone 변경 추적 모달
19. STD Carry-Over UI 트리거 + Excel 가져오기
20. 사용자 컬럼 설정 (프리셋 + user_profiles.ui_settings 저장)

---

## 11. 참조 체인 검증

각 화면별로 1차→2차→3차 문서 거슬러 올라가 매핑 확인:

| 화면 | 1차 | 2차 | 3차 | 갭 발견 |
|------|-----|-----|-----|--------|
| /weekly | MKO-001/COO-001/INT-005 | S02 / D08 §2.2 | D09 Screen 03 + D08e | ✓ 7+4+5+4 |
| /development/trials | MKD-008/MKD-012/INT-005 | S06 §1 | D09 Screen 11 + D09e §5 | ✓ 1+5+3+2 |
| /development/std-list | MKD-006 | S06 (STD 4년) | D09e §6 (신규) | ✓ 3 |
| /shipment | VNS-006/015/016/017/INT-005 | S04 / D09e §2 | D09 Screen 06 | ✓ 1+2 |
| /shipment/invoice | VNS-015/COD-008 | S04 / D04e §3.4 | D09 Screen 07 | ✓ 7 |
| /finance/bs | SHP-002/003/INT-005/ACC-003 | S05 / D04e §4 | D09 Screen 08 + D09e §4 | ✓ 1+1 |
| /(dashboard)/ | INT-001 | S05 §1.4 / D05 §8 | D09 Screen 10 | ✓ 6 |

---

## 12. 결론

F-4 단계에서 **7개 화면 핵심 D04e/D08e/D09e 신규 항목은 대부분 구현됨** (위클리 8필드 / 트라이얼 4단계+KPI / STD list 10컬럼 / Vessel + PDF 3종 / B&S 색상+그룹 / Risk KPI).

그러나 D09 본문(원본 스펙)의 핵심 기능 중 다음이 누락:
- **인라인 편집 드롭다운** (3개)
- **MK Comment AI 가져오기** (전체 미구현 — INT-005 핵심 요청)
- **B&S 자동 생성** (출하→B&S 체인 미연결 — 현업 가장 큰 자동화 요구)
- **anomaly 감지 배치** (규칙 등록만, 실제 감지 X)
- **CEO 대시보드 6개 KPI mock**
- **INT-005 출고팀 4개 미구현** (시몬느/풍국 자동화)

**추정 추가 작업량**: 약 4~6주 (10개 우선순위 1~3 항목 처리).

본 보고서는 **현재 상태 갭 식별 전용**. 실제 코드 수정은 사용자 지시에 따라 별도 진행.
