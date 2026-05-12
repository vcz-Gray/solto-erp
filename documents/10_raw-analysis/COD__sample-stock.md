# COD-007: 시즌별 샘플 오더 재고 차트.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/2. 자료정리자동화/시즌별 샘플 오더 재고 차트.xlsx |
| 역할 | 시즌별 샘플 재고/사용량 추적 |
| 데이터 | 100행 × 9컬럼 |

---

## 컬럼 구조

| 컬럼 | 예시 | 내용 |
|------|------|------|
| CM# | T-82664-88 | T-코드 |
| ITEM NAME | 10.6cm Lghtwght PVC | 아이템명 |
| COLOR CODE | SIGCTEXT BROWN/KAHKI | 컬러 |
| SR# | SR0055098 | Sample Request 번호 |
| **SR STOCK** | 16 | **SR 기준 재고** |
| **FALL FY27 LO Sample** | 5 | **이번 시즌 사용량** |
| PO-CODE | PS4BD1055-2 | PO 코드 |
| **ACTUAL STOCK** | 10 | **실재고** |
| REMARK | | 비고 |

---

## 데이터 샘플

| CM# | Color | SR STOCK | FY27 LO | ACTUAL |
|-----|-------|---------|---------|--------|
| T-82664-88 | SIGCTEXT BROWN/KAHKI | 16 | | 10 |
| T-82664-88 | SIG TEXTURE CHARCOAL | 32 | | 39 |
| T-82664-88 | SIG TEXTURE SAND | 39 | 5 | |

→ SR STOCK vs ACTUAL STOCK 차이 = 시즌 간 사용/수급 변동

---

## ERP 설계 시사점

1. **`sample_inventory` 테이블**: CM# × Color × SR재고 × 실재고 × 시즌 사용량
2. **재고 부족 알림**: ACTUAL STOCK < 최소 수량 → 발주 필요

---

## 타 파일과의 연결고리
- `COD__sample-order.md` (COD-006): SR#로 연결되는 오더 이력
- `COD__ai-needs.md` (COD-001): "샘플 용도별 m수 체크" 요청
