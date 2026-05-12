# ACC-001: BUYING AND SELLING 한국.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/경리/BUYING AND SELLING 한국.xlsx |
| 역할 | **한국 B&S 경리팀 공식 본** — SHP-002와 동일 양식의 경리팀 관리 파일 |
| 시트 | 2025년 7월~ Sample, 2025년 7월~ Bulk, Bulk-선우 |
| 기준일 | 2026-03-05 |

---

## 시트 구조

| 시트명 | 내용 |
|--------|------|
| 2025년 7월 ~ Sample | 2025.07~ 샘플 B&S |
| 2025년 7월 ~ Bulk | 2025.07~ 벌크 B&S |
| **Bulk-선우** | **선우테크 전사지 전용 B&S** |

---

## 컬럼 구조

SHP-002와 동일:
```
DATE | INV NO. | ITEM | THICK. | Q'TY | FAC. | U/PRICE | AMOUNT | BUYER | U/PRICE | AMOUNT
                                        (Buying: KRW)           (Selling: USD)
```

→ 출고팀(SHP-002)이 작성한 B&S를 경리팀이 받아서 관리하는 구조

---

## 데이터 샘플

| DATE | INV# | ITEM | QTY | FAC. | Buy단가 | BUYER | Sell단가 |
|------|------|------|-----|------|---------|-------|---------|
| 2025-07-01 | ST-25-K850 | MK SIG SM | 8 | 유성 씨앤에프 | 6.9 | TANGERINE SKIES PVT. LTD | 8.4 |
| | ㈜ 솔토 | MK SIG SM | 2 | 씨원케미칼 | 6.9 | | 8.4 |

---

## 발견된 특이사항

### 1. Bulk-선우 시트 = 전사지 전용
- 선우테크(전사지 공장) 거래만 별도 시트
- → B&S에서 전사지(PP Film) 사업이 별도 관리됨을 확인

### 2. 2025년 7월~ = 경리팀 기준 시작점
- 이전 데이터는 이전 파일에 있거나 이관됨

---

## ERP 설계 시사점

1. **B&S 자동 이관**: 출고팀(SHP-002) 작성 → 경리팀(ACC-001) 자동 연동
2. **선우 전사지 B&S 분리**: `bs_category` (SAMPLE/BULK/FILM)

---

## 타 파일과의 연결고리
- `SHP__bs-format.md` (SHP-002): 출고팀 B&S (동일 양식)
- `ACC__bs-vietnam.md` (ACC-002): 베트남 B&S (FAC/BUYER 역전)
- `ACC__payments.md` (ACC-003): B&S → 물품대(입출금 추적)
