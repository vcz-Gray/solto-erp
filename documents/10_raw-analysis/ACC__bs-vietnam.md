# ACC-002: BUYING AND SELLING 베트남.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/경리/BUYING AND SELLING 베트남.xlsx |
| 역할 | **베트남 B&S 경리팀 공식 본** — SHP-009의 경리팀 관리 파일 |
| 시트 | 2025년 1월~ BULK (8,903행 × 22컬럼), 2025년 7월~ SAMPLE |
| 기준일 | 2026-03-05 |

---

## 컬럼 구조 — **한국과 헤더 라벨이 역전됨!**

```
한국 B&S: ... FAC.(Buying) | U/PRICE | AMOUNT | BUYER(Selling) | U/PRICE | AMOUNT
베트남 B&S: ... BUYER(Buying) | U/PRICE | AMOUNT | FAC.(Selling)  | U/PRICE | AMOUNT
```

### 헤더 (Row 6)
```
DATE | INV NO. | ETD | ITEM | THICK. | Q'TY | BUYER | U/PRICE | AMOUNT | FAC. | U/PRICE | AMOUNT
                                                (Buying: USD)           (Selling: USD)
```

### 역전 관계 확정

| 구분 | 한국 B&S | 베트남 B&S |
|------|---------|-----------|
| Buying 측 라벨 | **FAC.** (공장) | **BUYER** |
| Buying 측 실체 | 유성/씨원/선우 (한국 공장) | **FULIN** (베트남 공장) |
| Buying 통화 | KRW | USD |
| Selling 측 라벨 | **BUYER** (SP) | **FAC.** |
| Selling 측 실체 | 해외 SP | **GOLDEN STAR (STELLA)** 등 해외 SP |
| Selling 통화 | USD | USD |

→ 데이터 흐름은 동일 (공장에서 사서 SP에 판매), **라벨만 역전**
→ INT-006 AX설문에서 "FAC/BUYER 역전" 언급 = 이것

---

## 데이터 샘플 (2025년 1월~ BULK)

| DATE | INV# | ETD | ITEM(T-code) | Color | QTY | BUYER(=매입) | Buy$ | FAC.(=매출) | Sell$ |
|------|------|-----|-------------|-------|-----|-------------|------|-----------|-------|
| 2025-01-20 | ST-25-V074 | 01-20 | T-84269-88 | KS BLACK SLG SCPT 3-P23 | 129 | FULIN | 13.45 / 1,735 | GOLDEN STAR (STELLA) | 14.9 / 1,922 |
| 2025-01-21 | ST-25-V217 | 01-25 | T-86415-01 | SIG STP THIN WLNTTAN | 1,274 | FULIN | 27.04 / 34,449 | PERPETUAL PRIME MFG (STELLA) | 30.5 / 38,857 |

### 추가 정보
- **SUB-TOTAL OF BWH OUTBOUND**: 보세창고(BWH) 출고 소계 — 별도 추적
- **Plan month 표기**: "2025 APR PLAN" → 소계 행에 Plan 정보 기재

---

## 발견된 특이사항

### 1. 라벨 역전 확정 (INT-006 확인 완료)
- 베트남 B&S 작성자(출고팀)가 한국 B&S 양식을 재사용하면서 라벨 위치를 바꾸지 않고 내용만 교체
- ERP에서는 통합 테이블 + `region=KR/VN` 필드로 해결

### 2. BWH(Bonded Warehouse) 소계
- "SUB-TOTAL OF BWH OUTBOUND" → 보세창고 경유 출고분 별도 집계
- 관세/세무 관련 필요

### 3. KS(Kate Spade) 포함
- T-84269-88: "KS BLACK SLG SCPT 3" → Kate Spade 제품도 베트남 B&S에 포함
- 코치 + KS = Tapestry 그룹 통합 관리

### 4. 8,903행 = 1년 2개월 분량
- 2025.01~2026.03 베트남 벌크 오더 이력

---

## ERP 설계 시사점

1. **B&S 통합 테이블**: `region` 필드(KR/VN)로 구분, 라벨 차이 무시
2. **BWH 출고 구분**: `is_bwh_outbound` boolean
3. **Plan 소계**: 소계 행을 별도 집계 뷰로 처리

---

## 타 파일과의 연결고리
- `SHP__vn-bs-feb2026.md` (SHP-009): 출고팀 작성 베트남 B&S (동일 양식)
- `ACC__bs-korea.md` (ACC-001): 한국 B&S와 라벨 역전 비교
- `COO__weekly-main.md` (COO-001): T-코드 원천
