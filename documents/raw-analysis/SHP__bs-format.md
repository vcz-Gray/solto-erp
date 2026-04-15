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
