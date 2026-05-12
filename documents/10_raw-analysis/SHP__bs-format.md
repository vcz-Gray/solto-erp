# SHP-002: 바잉엔 셀링 자동화를 위한 바잉엔셀링 양식.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/바잉엔 셀링 자동화를 위한 바잉엔셀링 양식.xlsx |
| 역할 | **한국 B&S 보고서** — 사장님 보고용 매출/매입 장부 |
| 시트 | 프린트용, 2021년 1월 ~ Bulk |
| 성격 | 핵심 재무 문서 — CEO가 "돈 남는지"를 파악하는 파일 |

---

## 컬럼 구조 (프린트용)

```
BUYING AND SELLING REPORT
                                           담당  차장  사장
                                           DATE: 2026-03-05

DATE | INV NO. | ETD | ITEM | THICK. | Q'TY | FAC. | U/PRICE(₩) | AMOUNT(₩) | BUYER | U/PRICE($) | AMOUNT($)
     |         |     |      |        |      | 공장  | 매입단가    | 매입금액   | SP    | 판매단가    | 판매금액
```

### Buying(매입) = 원화(₩) / Selling(판매) = USD($)
- **FAC.** = 공장명 (선우테크, 유성, 씨원 등) → 원화
- **BUYER** = SP명 (FULIN㈜ 등) → 달러

---

## 데이터 샘플

| DATE | INV NO. | ITEM | Q'TY | FAC. | 매입(₩) | BUYER | 판매($) |
|------|---------|------|------|------|---------|-------|---------|
| 2025-11-27 | ST-25-K1448 | POLYPROPYLENE FILM | 6,000 | 선우테크 | 4,800,000 | FULIN㈜ | 19,200 |
| | | POLYPROPYLENE FILM | 10,500 | | 10,605,000 | | 33,600 |
| | | 택배비 | | | 100,000 | | |
| | | 수출용 파렛 | | | 38,000 | | |
| | | 부가세(SEA 출고) | | | 1,554,300 | | |
| **소계** | | | 16,500 | | **17,097,300** | | **52,800** |

---

## 발견된 특이사항

### 1. 한국 B&S = 원화(₩) 매입 + USD($) 판매
- Buying: 공장에 원화로 매입
- Selling: SP에 달러로 판매
- 마진 = USD 판매 - KRW 매입 (환율 적용 필요)

### 2. 부가 항목 포함
- 택배비, 수출용 파렛, 부가세(SEA/AIR) → B&S에 원가 항목으로 포함
- ERP에서: `cost_items` 테이블 (물류비, 부가세 등)

### 3. 전사지(PP FILM) 거래
- 선우테크(제조) → FULIN㈜(중간) → 최종 SP
- 전사지 전용 B&S 라인

### 4. 거래명세표 번호 = 인보이스와 별도
- "거래명세표" + "㈜ 솔토" → 국내 거래용 문서

### 5. 결재 구조: 담당 → 차장 → 사장
- CEO(사장)가 직접 보는 보고서

---

## ERP 설계 시사점

1. **`buying_selling` 테이블**: 
   - `date`, `invoice_no`, `etd`, `item`, `thickness`
   - `qty`, `factory` (매입처), `buying_unit_price_krw`, `buying_amount_krw`
   - `buyer` (판매처), `selling_unit_price_usd`, `selling_amount_usd`
2. **부가 비용**: `additional_costs` (택배비, 파렛, 부가세, 통관비 등)
3. **마진 계산**: USD → KRW 환산 → 매출 - 매입 - 부가비용 = 순이익
4. **결재 워크플로우**: 담당 → 차장 → 사장 승인

---

## 타 파일과의 연결고리
- `SHP__bs-weekly-format.md` (SHP-001): 위클리 → B&S 변환 원천
- `SHP__a1-spec.md` (SHP-003): 변환 매핑 상세
- `SHP__vn-bs-feb2026.md` (SHP-009): 베트남 B&S (FAC/BUYER 역전)
- `ACC__bs-korea.md`: 경리팀 한국 B&S (동일 파일의 경리 시각)

---

## 🆕 2026-04-29 PDF 풀스캔 (B&S 양식 정밀 분석)

### 분석 배경
xlsx → Python 분석 시 셀 병합/색상/하이라이트/서식이 손실되어 양식의 시각적 구조를 놓침.
LibreOffice로 PDF 변환 후 첫 3페이지(양식 템플릿)만 정밀 재분석.

### 1) 헤더 영역 — 결재란 + 날짜

```
                              ┌─────┬─────┬─────┐
                              │담당 │차장 │사장 │   ← 3-cell 결재 row (sign space)
                              ├─────┼─────┼─────┤
                              │     │     │     │
                              └─────┴─────┴─────┘

BUYING AND SELLING REPORT     DATE: 2026-05-01
```

- 결재란은 우측 상단, **3칸(담당/차장/사장)** — STPO(4칸)와 다름
- "BUYING AND SELLING REPORT" = 좌측, 큰 굵은 글자
- DATE = 우측, 결재란 아래 — **보고서 작성일**(매출 발생일 아님)

### 2) 11컬럼 구조 (xlsx 분석본의 12컬럼이 아님)

```
DATE | INV NO. | ETD | ITEM | THICK. | Q'TY | FAC. | BUYING U/PRICE | BUYING AMOUNT | BUYER | SELLING U/PRICE | SELLING AMOUNT
```

- THICK. 컬럼: 두께(0.8 / 1.2 등) — 별도 컬럼으로 명시
- BUYING U/PRICE / AMOUNT: **₩ (원화)**
- SELLING U/PRICE / AMOUNT: **$ (USD)**
- BUYER 위치: SELLING 그룹 안 (이전 분석본과 동일)

### 3) ★ 색상 코딩 규칙 (xlsx 분석에서 누락된 핵심)

| 색상 | 의미 | 예시 | ERP 처리 |
|------|------|------|---------|
| 🟡 노란 하이라이트 | FAC. 셀의 특정 공장 | "육성", "씨엔에프" | `factory_codes.is_highlight = true` 또는 표시용 강조 |
| 🔴 빨강 하이라이트 (ITEM 행 전체) | 특수 처리 품목 — POLYPROPYLENE FILM 등 보관/출고 분리 | "선우에서 보관 예정", "선우 보관문에서 출고" | `bs_lines.special_flag = 'WAREHOUSE_SPLIT'` + `note` 컬럼 |
| 검정 | 일반 거래 | 일반 라인 | — |

### 4) ★ 부가 비용 라인 패턴

ITEM 컬럼에 다음 키워드가 들어가면 **거래 라인이 아닌 비용 라인**:

```
택배비 / 수출용 파렛 / 부가세(SEA 출고) / 부가세(AIR 출고) / 통관비
```

- Q'TY/THICK./BUYER/SELLING 비어 있음 (BUYING AMOUNT만 채움)
- 같은 INV NO. 그룹의 합계(소계)에 포함됨
- ERP: `cost_items` 별도 테이블 또는 `bs_lines.line_type IN ('TRADE','COST')` 분기

### 5) ★ 거래명세표 라인 (G-code 변형)

PDF 후반부에 KRW만 있는 라인 발견 — **국내 거래(거래명세표)**:

```
DATE | 거래명세표 NO. | ITEM | Q'TY | FAC. | AMOUNT(₩) | BUYER(국내 업체)  | (USD 컬럼 비어 있음)
```

- 인보이스 번호 prefix가 **G-** (예: G-26-001) — 국내(Domestic, 거래명세표)
- BUYING/SELLING 모두 KRW (USD 컬럼 빈칸)
- ERP: `invoices.invoice_code IN ('K','V','G','0')` 중 **G**가 거래명세표
- B&S에서: `currency = 'KRW_ONLY'` 플래그로 판매도 KRW 처리

### 6) 행 그룹핑 — INV NO. 단위 소계

같은 INV NO.에 여러 ITEM 행이 묶이며, 마지막에 **소계(합계)** 행:

```
ST-25-K1448 │ POLYPROPYLENE FILM │  6,000 │ 선우테크 │  4,800,000 │ FULIN │ 19,200
            │ POLYPROPYLENE FILM │ 10,500 │          │ 10,605,000 │       │ 33,600
            │ 택배비             │        │          │    100,000 │       │
            │ 수출용 파렛        │        │          │     38,000 │       │
            │ 부가세(SEA)        │        │          │  1,554,300 │       │
─────────── │ ────────────────── │ ────── │ ──────── │ ────────── │ ───── │ ──────
소계         │                    │ 16,500 │          │ 17,097,300 │       │ 52,800
```

- 소계 행: bold + 회색 배경 (시각적 구분)
- ERP: 화면 렌더링 시 INV NO. groupBy → 합계 행 자동 삽입 (DB 저장 X)

### 7) 신규 발견된 디테일 정리

| # | 항목 | 기존 분석 | PDF 재분석 결과 |
|---|------|---------|----------------|
| 1 | 결재란 위치 | 명시 안 됨 | 우측 상단, 3칸(담당/차장/사장) |
| 2 | THICK. 컬럼 | 누락 | 독립 컬럼으로 존재 |
| 3 | 노란 하이라이트 | 미발견 | 특정 FAC.(육성/씨엔에프) 강조 |
| 4 | 빨강 하이라이트 | 미발견 | POLYPROPYLENE FILM 보관/출고 분리 |
| 5 | 부가 비용 라인 | 별도 테이블 제안만 | 같은 INV NO. 안에 직접 라인으로 들어감 |
| 6 | G-code 거래명세표 | INT-001에서만 언급 | B&S에 KRW-only 라인으로 나타남 |
| 7 | 소계 행 | 미언급 | INV NO. 그룹별 자동 합계 표시 |
| 8 | DATE 의미 | 매출일로 추정 | 보고서 작성일(헤더) — 라인별 ETD 따로 |

### 8) ERP 설계 보완 사항

기존 D04 §5 `buying_selling` 테이블에 추가/수정 필요:

```sql
-- 추가 컬럼
ALTER TABLE buying_selling
  ADD COLUMN thickness        VARCHAR(20),                 -- THICK. (0.8/1.2 등)
  ADD COLUMN line_type        VARCHAR(20) DEFAULT 'TRADE', -- TRADE | COST | DOMESTIC
  ADD COLUMN special_flag     VARCHAR(30),                 -- WAREHOUSE_SPLIT 등
  ADD COLUMN special_note     TEXT,                        -- "선우에서 보관 예정"
  ADD COLUMN highlight_color  VARCHAR(10);                 -- 'YELLOW' | 'RED' | NULL

-- COST 라인 시 NULL 허용 컬럼
-- qty, thickness, buyer, selling_unit_price_usd, selling_amount_usd
```

### 9) 화면 구현 시사점 (D09 Screen 08 보완)

- **컬럼 11개 + 결재란 3칸**: 가로 스크롤 + 좌측 4컬럼 sticky 권장
- **하이라이트 토글 UI**: FAC. 셀 우클릭 → 노란 강조 / ITEM 행 → 빨강 강조 (수동)
- **소계 행**: TanStack Table groupBy + 자동 footer row
- **비용 라인 추가 버튼**: "+ 비용 추가(택배비/파렛/부가세)" 별도 액션
- **PDF 출력**: `renderBsPdf()` — 결재란 + 11컬럼 + 색상 + 소계까지 재현 (Phase D 추가 작업)

