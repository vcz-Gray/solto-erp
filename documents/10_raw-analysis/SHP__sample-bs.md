# SHP-006: 샘플 바잉앤셀링 (다은-샘플).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/1. 샘플 바잉앤셀링/샘플 바잉앤셀링 BUYING AND SELLING (2022.02~) 다은-샘플.xlsx |
| 역할 | **샘플 전용 B&S** — 2022년 2월~ 현재까지 누적 |
| 시트 | Sheet1 (16,315행 원본), 23.03.31 (2), B&S REPORT (25행 정리 양식) |
| 담당 | 다은 (담당자명) |

---

## B&S REPORT 시트 (정리된 양식, 12컬럼)

### 컬럼 구조
```
BUYING AND SELLING REPORT
      SAMPLE                              담당  차장  사장
                                          DATE: 2026-03-03

DATE | INV NO. | ITEM | THICK. | Q'TY | FAC. | U/PRICE | AMOUNT | BUYER | U/PRICE | AMOUNT
```

→ 정규 B&S(SHP-002)와 **동일한 형식**, "SAMPLE" 표기 추가

### 데이터 샘플

| DATE | INV# | ITEM | QTY | FAC. | Buy₩ | BUYER | Sell$ |
|------|------|------|-----|------|------|-------|-------|
| 2026-02-20 | ST-26-K104 | MK SIG SEMI LUX SM | 120 | 유성 씨앤에프 | 7.25/870 | HUA QIANG (HONG KONG) SHOES | 8.55/1,026 |
| | ㈜ 솔토 | MK SIG SM | 120 | | 6.75/810 | | 8.15/978 |
| | | COURIER FEE | | | | | 2,876.56 |
| **소계** | | | 240 | | **1,680** | | **4,880.56** |
| 2026-02-27 | ST-26-K130 | MK SIG SM | 2 | 유성 씨앤에프 | 6.75/13.5 | PT.YOUNG TREE (STELLA) | 8.15/16.3 |
| | ㈜ 솔토 | MK SIG SM (50G NONWOVEN) | 2 | | 5.95/11.9 | | 7.45/14.9 |
| 2026-02-27 | ST-26-K132 | CHEETAH HEARTS OVER MK SIG | 1 | 씨앤에스 | (없음) | FUQING YONGXIU SHOES | 13.4 |
| 2026-02-26 | 거래명세표 | SOLID MK PEBBLE PVC | 1 | 씨원케미칼 | 5.15 | 풍국 | 6.4 |

### Sheet1 (원본 데이터, 16,315행)

2022년 2월부터 현재까지의 샘플 B&S 원본 이력. B&S REPORT와 동일 형식이지만 전체 기간 누적.

---

## 발견된 특이사항

### 1. 공장 정식명칭 확인
| 약칭 | 정식명 |
|------|--------|
| 유성 | **유성 씨앤에프** (유성 C&F) |
| 씨원 | **씨원케미칼** |
| 씨앤에스 | **씨앤에스** (CNS) |

### 2. "㈜ 솔토" = 국내 거래 표기
- INV# 다음 행에 "㈜ 솔토" 표기 = 거래명세표 겸용

### 3. COURIER FEE = 판매 측 비용
- COURIER FEE → SELLING AMOUNT에만 기재 → SP에게 청구

### 4. 거래명세표 건 = G코드
- 국내 거래(풍국)는 INV# 위치에 "거래명세표", 끝에 ST-26-G082 기재

### 5. 16,315행 = 4년치 샘플 B&S
- 샘플도 비즈니스의 상당 부분 차지

---

## ERP 설계 시사점

1. **샘플 B&S**: `is_sample` boolean으로 정규와 구분
2. **부가비용**: COURIER FEE → `cost_items` 테이블
3. **공장 정식명 매핑**: FAC 약칭 → 정식 법인명
4. **담당자별 B&S**: "다은" → `assigned_to` 필드

---

## 타 파일과의 연결고리
- `SHP__bs-format.md` (SHP-002): 정규 B&S (동일 양식)
- `SHP__sample-invoice-stella.md` (SHP-007): ST-26-K130 인보이스 원본
- `MKO__sample-invoice.md` (MKO-009): MK 샘플 인보이스
