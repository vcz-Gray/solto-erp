# COD-006: 샘플오더정리파일.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/2. 자료정리자동화/샘플오더정리파일.xlsx |
| 역할 | **코치 개발팀 샘플 오더 정리 마스터** |
| 데이터 | 726행 × 26컬럼 |

---

## 컬럼 구조 (Row 4 헤더)

| # | 컬럼명 | 예시값 | 내용 |
|---|--------|--------|------|
| 0 | I/O | 2025-05-30 | 입/출고 날짜 |
| 1 | ETD | 2025-06-03 | 출고 예정일 |
| 2 | SP NAME | TBS | SP명 |
| 3 | PO | 3220134918 | PO번호 (RMPO#) |
| 4 | **SR NO** | SR0055098 | **Sample Request 번호** |
| 5 | DONE ALLOCATION | DONE | 배분 완료 여부 |
| 6 | Update ECV | | ECV 시스템 업데이트 |
| 7 | **CM#** | T-82664-88 | T-코드 |
| 8 | ITEM NAME | 10.6cm Lghtwght PVC | 아이템명 |
| 9 | COLOR FULL NAME | SIGCTEXT BROWN/KAHKI | 풀 컬러명 |
| 10 | SEASON | LO SPFY26 | 시즌+단계 (LO=Line Opening) |
| 11 | PO-CODE | PS4BD1055-2 | PO 코드 |

---

## 데이터 샘플

| I/O | ETD | SP | PO | SR# | CM# | Item | Color | Season |
|-----|-----|-----|-----|-----|-----|------|-------|--------|
| 2025-05-30 | 06-03 | TBS | 3220134918 | SR0055098 | T-82664-88 | 10.6cm Lghtwght PVC | SIGCTEXT BROWN/KAHKI | LO SPFY26 |

---

## 발견된 특이사항

### 1. SR# = Sample Request 번호
- 코치 시스템에서 발행하는 샘플 요청 고유 번호
- PO와 별도 관리

### 2. SEASON 형식: "LO SPFY26"
- LO = Line Opening
- SP = Spring
- FY26 = Fiscal Year 2026

### 3. 726행 = 대규모 샘플 오더 이력
- MKD-005(MK 샘플 784행)와 유사 규모

---

## ERP 설계 시사점

1. **`coach_sample_orders` 테이블**: SR#, PO#, CM#, 컬러, 시즌, 배분상태
2. **ECV 업데이트 추적**: 시스템 동기화 상태

---

## 타 파일과의 연결고리
- `COD__ai-needs.md` (COD-001): "Sample PO 자동 정리" 요청
- `COD__sample-stock.md` (COD-007): 시즌별 샘플 재고
- `MKD__sample-order-list.md` (MKD-005): MK 샘플 오더 (대응)
