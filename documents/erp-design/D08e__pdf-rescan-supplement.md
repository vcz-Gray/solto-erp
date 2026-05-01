# D08e: 통합 위클리 PDF 풀스캔 보충 (F-3 cascade)

## 배경

D08 통합 위클리는 MK 32컬럼 + Coach 34컬럼을 **38필드**로 통합 매핑한 설계. PDF 풀스캔 결과 MK/Coach 양쪽에서 신규 컬럼이 발견되어 **38 → 46+ 필드**로 확장 필요.

## 기준 (1차 PDF 풀스캔 출처)

- `MKO__weekly.md` (MKO-001) PDF 풀스캔 — MK 위클리 신규 6컬럼
- `COO__weekly-main.md` (COO-001) PDF 풀스캔 — Coach Weekly 신규 발견
- `MKD__std-list.md` (MKD-006) PDF 풀스캔 — STD 자동 연동

---

## 1. 신규 추가 필드 (8개)

기존 D08 §2.2의 38필드 매핑표에 다음 8필드를 추가한다.

### 1.1 MK 위클리 신규 6필드

| # | D08 필드명 | DB 컬럼 | MK 위클리 컬럼 | Coach 위클리 | 의미 |
|---|----------|---------|--------------|------------|------|
| 39 | `of_mois` | sales_orders.of_mois | OF Mois | (없음) | 발주월 코드 (OCT/NOV/DEC) |
| 40 | `mk_registered_at` | sales_orders.mk_registered_at | 미 등록일 | (없음) | MK 시스템 등록일 (PO 등록일과 별도) |
| 41 | `std_status` | sales_orders.std_status | STD | (없음) | STD 승인 상태 — MKD-006 자동 조회 |
| 42 | `shipped_without_std` | sales_orders.shipped_without_std | 미 인증 발송 여부 | (없음) | 위험 발송 추적 (CEO KPI) |
| 43 | `custom_note_1` | sales_orders.custom_notes->note_1 | (pink) col 14 | (없음) | 사용자 임의 메모 1 |
| 44 | `custom_note_2` | sales_orders.custom_notes->note_2 | (pink) col 16 | (없음) | 사용자 임의 메모 2 |

### 1.2 Coach Weekly 신규 2필드

| # | D08 필드명 | DB 컬럼 | MK | Coach 위클리 컬럼 | 의미 |
|---|----------|---------|-----|----------------|------|
| 45 | `add_coh_code` | sales_orders.add_coh_code | (없음) | PO number 셀 빨강 텍스트 | AD-COH-### 변경 발주 그룹 |
| 46 | `bulk_status` | sales_orders.bulk_status | (없음) | confirmed x-mill = "NO BULK" 셀 | BULK / NO_BULK / SAMPLE_ONLY |

---

## 2. 기존 필드 의미 보강 (미변경)

다음 필드들의 의미/단위/표시 규칙이 PDF 풀스캔에서 확인되어 **D08 본문에 보강** 필요. 컬럼 자체는 그대로.

### 2.1 `lead_time_weeks` — Coach Weekly LT 컬럼

- 기존 D08: "Lead Time (주?)" 추정
- PDF 확인: **단위 = "W" (Week)**. 값 범위 4W ~ 7W. Coach 표준 = 5W.
- 표시 규칙: UI에 "5W"처럼 W suffix 명시.

### 2.2 `payment_terms` — MK/Coach 차이

- MK: FOB / CNF
- Coach: PDF에서 Box 9 Payment term이 **2줄**로 표기 ("By T/T 90 days after shipment" + "FOB HO CHI MINH")
- D08 매핑: `payment_terms_code` (FOB/CNF) + `payment_terms_extra_text` ("90 days T/T") 분리.

### 2.3 컬러 풀 표기 — Pantone/base 분리

- 기존 D08 `color_full_name` 단일
- PDF 확인: "PALE BLUE (base: ADMIRAL)" / "OBU CTYT LKKIMTI/LPK - P24134" 등 다양한 형식
- 표시 규칙: `color_full_name` (raw) + 자동 분해된 `color_id` / `base_color` / `pantone_code`
- 검색 시 raw + 분해 모두 매칭 가능해야 함

---

## 3. 행 색상 자동 매핑 규칙 (신규)

PDF에서 발견된 시각적 룰을 D08에 정형화.

### 3.1 MK 위클리 — SP별 행 배경색

```
규칙: business_partners.display_color → 위클리 행 배경
- YELLOW (대다수) — 기본 활성
- GREEN (연녹색) — 개발 단계 / 신규 추가
- ORANGE — DLUXE CAMBODIA 그룹
- DARK_GREEN — CASHCRE / FUKINGGI 등
- WHITE — 완료/마감
- GRAY — 보류/취소
```

### 3.2 Coach Weekly — 상태별 행 배경색

```
규칙: bulk_status / row_status_color → 위클리 행 배경
- YELLOW — 활성 진행 (기본 ~70%)
- WHITE — 완료
- GRAY — bulk_status='NO_BULK'
- GRADIENT — add_coh_code 있음 (변경 발주)
```

### 3.3 셀별 강조 (양쪽 공통)

| 조건 | 셀 강조 |
|------|--------|
| `qty != previous_qty` | 분홍 글자 (수량 변경) |
| `actual_etd > factory_deadline` | 빨강 글자 (납기 지연) |
| `factory_deadline - today <= 3` | 주황 배경 (임박) |
| `unit_price` 평균 ±20% 벗어남 | 빨강 글자 (단가 이상치) |
| `shipped_without_std = true` | 빨강 배경 (위험 발송) |

---

## 4. STD 자동 연동 규칙 (신규)

위클리 입력 시 `item_id` × `color_id` 조합으로 `color_standards` 조회:

```
- color_standards.status = 'APPROVED' 행이 존재 → std_status = 'APPROVED'
- color_standards.status = 'PENDING' / 'OBSOLETE' → std_status = 'PENDING'
- 매칭 행 없음 → std_status = 'MISSING'

→ std_status = 'MISSING'일 때 출하 시도 → 경고 모달
   "이 컬러의 STD가 등록되지 않았습니다. 미 인증 발송으로 처리하시겠습니까?"
   "예" 선택 → shipped_without_std = true (CEO KPI 카운트)
```

---

## 5. 위클리 그리드 구조 변경 (D09 Screen 03 영향)

### 5.1 컬럼 그룹 (브랜드별 펼침/접힘)

PDF 풀스캔으로 **Coach 전용 / MK 전용 / 공통** 컬럼이 명확해짐:

```
[공통 그룹 (양쪽 표시)]
  TYPE / 브랜드 / SP / PO# / Item / Color / Qty / 납기 / Invoice / Unit Price / Amount
  /Destination / Ship Method / Status

[MK 전용 그룹 (Coach 행에서는 숨김)]
  OF Mois / 미 등록일 / 미 인증 발송 여부 / (pink) x2 / 한국 시트 ETD 중복

[Coach 전용 그룹 (MK 행에서는 숨김)]
  CM# / Tooling Cost / Plan Month / Intro & Blanket / STPO / Lead Time W / AD-COH

[STD/품질 그룹 (양쪽)]
  STD / 미 인증 / Development Status / Physical Test / Chemical Test
```

### 5.2 사용자 컬럼 선택 UI

`(pink)` 컬럼은 사용자 정의 영역. UI에서:
- 컬럼 헤더 우클릭 → "이 컬럼 이름 변경" / "이 컬럼 숨기기"
- 위클리 상단 "컬럼 설정" 버튼 → 표시/숨김 + 순서 + 폭 조정
- 사용자별 설정 저장 (`user_preferences.weekly_columns` JSONB)

---

## 6. 결제/사업부/시즌 코드 정합

PDF 풀스캔에서 시즌 표기가 다양함:
- MK STD list: Holiday'17 / FALL'18 / SP'19 / TR'20 / TRANS'19 / NATIONAL AD
- MK 위클리: T26 (Transition 2026) / T26 W / T26 M / T26 S
- Coach Weekly: 2024 MAY PLAN / FA'26 / SP'27

→ D08 + code_master 조정:
```
SEASON_CODE: T26 / FA26 / HO26 / SP27 / SU26 (5 base)
SEASON_SUFFIX: MAINLINE / OUTLET / PROJECTION / for Footwear / NATIONAL_AD
```

위클리 입력 시 `season_code` (dropdown) + `season_suffix` (선택) 분리.

---

## 7. 검증 매트릭스 업데이트

D08 §3 검증 매트릭스에 다음 행 추가:

| 검증 항목 | 규칙 | PDF 출처 |
|---------|------|---------|
| OF Mois 자동 계산 | PO 등록일 → 월 코드 자동 추출 | MKO-001 |
| 미 등록일 = MK 등록일 | PO 등록일과 다른 날짜 (한국어) | MKO-001 |
| STD 자동 연동 | item × color → color_standards 조회 | MKD-006 |
| 미 인증 발송 KPI | std_status='MISSING' + shipped 시 카운트 | MKO-001 |
| AD-COH 그룹 | 같은 코드끼리 합계/그룹 표시 | COO-001 |
| NO BULK 마커 | confirmed x-mill 셀 텍스트 | COO-001 |
| 행 색상 자동 매핑 | SP/상태별 배경색 자동 | MKO-001/COO-001 |
| 단가 이상치 빨강 | 평균 ±20% 벗어남 | COO-001 |

---

## 8. 사후 작업

- D04e 마이그레이션 적용 후 D08e 반영
- D09 Screen 03 (통합 위클리)에 38→46 필드 + 컬럼 그룹 + 사용자 컬럼 설정 + 행 색상 + STD 연동 추가
- 현재 구현된 위클리 화면 점검 시 IMPL04에서 신규 8필드 누락 여부 확인
