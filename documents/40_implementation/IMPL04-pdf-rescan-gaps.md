# IMPL04: PDF 풀스캔 결과 — 현 구현 갭 검증

## 배경

D04e + D08e + D09e (PDF 풀스캔 cascade) 발견사항을 현재 구현과 대조하여 갭을 식별. F-2 (PDF 풀스캔) → F-3 (cascade) 후 마지막 단계.

## 분석 범위

- 마이그레이션: 00001~00019 (현재 적용분)
- 화면: 25개 published (mock 데이터 기준)
- Server Actions: 약 37개

---

## 1. 마이그레이션 갭

### 1.1 미적용 — D04e 7개 마이그레이션

| 번호 | 내용 | D04e 출처 | 우선순위 |
|------|------|---------|---------|
| 00020 | items / color_variants / business_partners 컬럼 추가 | D04e §1 | High |
| 00021 | sales_orders 신규 8컬럼 (위클리) | D04e §2 | **Critical** |
| 00022 | shipments / vessel_schedule(신규) / invoices / lines | D04e §3 | **Critical** |
| 00023 | buying_selling 컬럼 추가 | D04e §4 | High |
| 00024 | color_standards 재설계 / color_trials 컬럼 / events/comments 신규 | D04e §5 | **Critical** |
| 00025 | rmpo_imports 컬럼 / vessel_schedule_inbox 신규 | D04e §6 | Medium |
| 00026 | code_master 카테고리 7개 추가 | D04e §7 | High |

→ **모두 미작성 상태**. 본 IMPL04 후속으로 7개 SQL 파일 작성 필요.

### 1.2 기존 마이그레이션과의 충돌 검토

| 기존 | 영향 | 처리 |
|------|------|------|
| 00017 d04c_supplement | color_standards/development_charts/development_trials/pdt_following 추가 | **00024와 충돌** — color_standards 재설계 시 00017 데이터 마이그레이션 필요 |
| 00018 approval_system | 영향 없음 | 그대로 유지 |
| 00019 stpo_invoice_full_format | invoice_lines.compensation_qty_m / group_no 등 추가 | **D04e §3.5와 부분 중복** — cps_qty_m이 compensation_qty_m으로 이미 존재할 가능성. 컬럼명 통일 필요 |

→ 00024 작성 시 00017 → 00024 데이터 이전 스크립트 포함 필수.

---

## 2. 화면 갭 (D09e 기반)

### 2.1 Screen 03 통합 위클리 — `/weekly`

현재 구현 (`apps/web/src/app/(dashboard)/weekly/page.tsx`) 점검 필요:

| D08e 신규 항목 | 구현 갭 |
|--------------|--------|
| OF Mois 컬럼 | ❌ 누락 추정 (마이그레이션 미적용) |
| 미 등록일 컬럼 | ❌ 누락 추정 |
| STD 컬럼 + 자동 연동 | ❌ 누락 추정 (color_standards FK 없음) |
| 미 인증 발송 여부 | ❌ 누락 추정 |
| (pink) 사용자 메모 컬럼 x2 | ❌ 누락 추정 |
| AD-COH 코드 | ❌ 누락 추정 |
| NO BULK 마커 | ❌ 누락 추정 |
| LT 단위 W suffix | ❌ 미확인 |
| 행 색상 자동 매핑 (SP별) | ❌ business_partners.display_color 없음 |
| 셀별 강조 (수량 변경/지연) | ❌ 미확인 |
| 사용자 컬럼 설정 UI | ❌ 미확인 |

**조치 필요**: 마이그레이션 00020/00021 적용 후 위클리 화면에 11개 기능 추가.

### 2.2 Screen 06 출하 — `/shipment`

현재 구현 점검:

| D09e 신규 항목 | 구현 갭 |
|--------------|--------|
| Vessel Schedule 캘린더 위젯 | ❌ vessel_schedule 테이블 없음 |
| 카톡 OCR 입력 폼 | ❌ vessel_schedule_inbox 없음 |
| Booking Request PDF 출력 | ❌ `renderBookingPdf()` 없음 (현재 STPO/Invoice만) |
| Tet 명절 자동 강조 | ❌ tet_phase 컬럼 없음 |
| LCL/FCL 토글 | ❌ |

**조치 필요**: 00022 적용 후 `/shipment`에 캘린더 + 카톡 폼 + 부킹 PDF 신규 작업.

### 2.3 Screen 07 인보이스/PL — `/shipment/invoice`

현재 구현 (`invoice-template.tsx` 16박스) 점검:

| D09e 신규 항목 | 구현 갭 |
|--------------|--------|
| 16박스 헤더 | ✅ 이미 구현 (E-3 단계) |
| Box 3 "B/L Consignee" 라벨 | ❌ 미확인 — 단순 Consignee로만 표기 가능성 |
| Box 9 Payment term 2줄 (T/T + 인코텀즈) | ❌ payment_term_extra 컬럼 없음 |
| Box 10 Bank info 5줄 | ⚠️ 구현 확인 필요 |
| Box 11 Plan Remark | ❌ plan_remark 컬럼 없음 |
| Box 16 서명 이미지 | ❌ signature_image_url 없음 |
| CM (Coach Material) 컬럼 | ❌ invoice_lines.cm_code 없음 |
| Tooling Cost 컬럼 + "$ -" 표기 | ❌ tooling_cost_usd 없음 |
| Packing List 11컬럼 | ❌ shipment_lines 컬럼 부족 |
| Packing List PDF 신규 (`renderPackingPdf()`) | ❌ 없음 |

**조치 필요**: 00022 + 00023 적용 후 invoice-template 보강 + packing-list-template 신규.

### 2.4 Screen 08 B&S — `/finance/bs`

현재 구현 점검:

| D09e 신규 항목 | 구현 갭 |
|--------------|--------|
| 11컬럼 그리드 (THICK. 추가) | ❌ thickness 컬럼 없음 |
| 좌측 4컬럼 sticky | ⚠️ 미확인 |
| 행 그룹핑 + 자동 소계 | ⚠️ 미확인 |
| 색상 토글 (yellow/red) | ❌ highlight_color 없음 |
| 부가 비용 라인 분리 (line_type) | ❌ |
| G-code 거래명세표 분기 (KRW only) | ❌ |
| 결재 3칸 (담당/차장/사장) PDF | ❌ B&S PDF 없음 |

**조치 필요**: 00023 적용 후 `/finance/bs` 보강.

### 2.5 Screen 11 컬러 트라이얼 — `/development/trials`

현재 구현 점검:

| D09e 신규 항목 | 구현 갭 |
|--------------|--------|
| 4단계 상태 색상 행 (DROP/PENDING/SENT/APPROVED) | ❌ status enum 미정의 추정 |
| 사업부 KPI 박스 (OUTLET/MAINLINE/AW/CDLOD) | ❌ division 컬럼 없음 |
| 컬러 스와치 이미지 | ❌ swatch_image_url 없음 |
| Requester 부서 자동 매핑 | ⚠️ 미확인 |
| PROTO: SPC vs MKT 분리 | ❌ |
| 트라이얼 events 타임라인 | ❌ color_trial_events 없음 |
| 코멘트 스레드 사이드 패널 | ❌ color_trial_comments 없음 |
| Pantone 변경 추적 | ❌ previous_pantone 없음 |
| 컬러 스와치 업로드 | ❌ |

**조치 필요**: 00024 적용 후 `/development/trials` 대폭 재작업. **현재 구현은 이 화면에서 가장 갭이 큼**.

### 2.6 Screen 21 (신규) STD list 전용 — `/development/std-list`

| 항목 | 상태 |
|------|------|
| 라우트 | ❌ 미존재 |
| 10컬럼 그리드 | ❌ |
| Carry-Over 자동 감지 | ❌ |
| too-old 알림 | ❌ |
| Excel 가져오기/내보내기 | ❌ |

**조치 필요**: 00024 적용 후 `/development/std-list` 신규 작업. 7,000행 가상 스크롤 대응.

---

## 3. PDF 출력 갭

| PDF | 현재 상태 | 갭 |
|------|---------|-----|
| PI (Proforma Invoice) | ❌ 미구현 (templates에 없음) | INT-008 풀 양식 신규 |
| STPO (공장 발주서) | ✅ 이미 구현 | 일부 디테일 보강 |
| Commercial Invoice (16박스) | ✅ 이미 구현 | Tooling/CM 컬럼 + B/L Consignee 라벨 |
| Packing List (11컬럼) | ❌ 미구현 | 신규 작업 |
| Booking Request | ❌ 미구현 | 신규 작업 |
| B&S Report | ❌ 미구현 | 결재 3칸 + 11컬럼 + 색상 |

→ 6개 중 1개만 완전 구현. **5개 PDF 신규/보강 필요** (Phase D 작업).

---

## 4. AI 활용 갭 (D06 / D09e §8)

| 활용 | 현재 | 우선순위 |
|------|------|---------|
| 카톡 이미지 OCR (vessel_schedule) | ❌ Edge Function 없음 | High |
| 한국어 메모 자동 번역 | ❌ | Medium |
| Pantone 변경 추적 | ❌ | Low (룰 기반) |
| Tet 영향 자동 감지 | ❌ | High (배치 작업) |
| Description 정규화 (폭/등급/표면) | ⚠️ token_dictionary 일부 구현 | Medium |
| 컬러 스와치 자동 매핑 | ❌ | Low |
| MS 코멘트 요약 | ❌ | Low |

---

## 5. 위험 발송 KPI 갭

D09e Screen 10 CEO 대시보드의 신규 KPI:

| KPI | 데이터 소스 | 구현 갭 |
|-----|---------|---------|
| 미 인증 발송 건수 (월간) | sales_orders.shipped_without_std | ❌ 컬럼 없음 |
| 시즌별 개발 진행률 | color_trials KPI | ❌ status/division 없음 |
| STD 미승인 컬러 추적 | color_standards × sales_orders | ❌ 자동 조회 룰 없음 |

---

## 6. 권장 작업 순서

### Phase F-4-1: 마이그레이션 (1주)
1. 00020~00026 SQL 작성
2. 00017과 00024 충돌 해결 (color_standards 데이터 마이그레이션)
3. 00019와 00022 컬럼명 통일 (cps_qty_m vs compensation_qty_m)
4. 적용 + 검증

### Phase F-4-2: 핵심 화면 보강 (2주)
1. `/weekly` — 11개 항목 추가 (OF Mois/미 등록일/STD/미 인증/pink x2/AD-COH/NO BULK/LT W/행 색상/셀 강조/컬럼 설정)
2. `/development/trials` — 대폭 재작업 (4단계 상태/KPI/스와치/이벤트/코멘트)
3. `/development/std-list` — 신규 화면

### Phase F-4-3: 출하/물류 (1주)
1. `/shipment` — vessel_schedule 캘린더 + 카톡 OCR
2. Booking Request PDF + Packing List PDF 신규

### Phase F-4-4: 정산 (1주)
1. `/finance/bs` — 11컬럼 + 색상 토글 + G-code 분기
2. B&S PDF 출력 (결재 3칸)

### Phase F-4-5: AI / KPI (1주)
1. 카톡 OCR Edge Function
2. Tet 자동 감지 배치
3. CEO 대시보드 위험 발송 KPI

**총 예상**: 6주

---

## 7. 결론

| 항목 | 상태 |
|------|------|
| 마이그레이션 | 7개 미적용 (그중 4개 Critical) |
| 화면 갭 | 5개 화면 보강 + 1개 신규 |
| PDF 출력 갭 | 5개 신규/보강 |
| AI 활용 갭 | 7개 중 5개 미구현 |
| 위험 KPI 갭 | 3개 모두 데이터 모델 없음 |

→ 현재 구현은 **인프라(Phase 0)는 안정적이지만, PDF 풀스캔에서 발견된 운영 디테일이 다수 미반영**.
→ 핵심 화면 5개(위클리/트라이얼/STD/B&S/출하)에 6주 추가 작업 필요.
→ 마이그레이션 00020~00026 우선 적용이 모든 후속 작업의 전제조건.
