# SHP-012: 시몬느 거래명세표 0128_SIMONE INN.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/5. 시몬느 거래명세표/0128_SIMONE INN.xlsx |
| 역할 | SIMONE INN(인도네시아) 공장 검사 보고서 — 거래명세표 기초 데이터 |
| 시트 | 41개 (Sheet + Sheet1~Sheet40) |

---

## 구조

### 인덱스 시트 (Sheet, 44행 × 22컬럼)
- FACTORY NAME, FACTORY ISSUED PO#, MK ARTICLE NAME, MATERIAL COLOR, MATERIAL ORDER QUANTITY
- 각 PO 라인이 어떤 시트(Sheet1~40)에 대응하는지 매핑

#### 인덱스 데이터 샘플

| Sheet | SP | PO# | Item | Color | QTY |
|-------|-----|-----|------|-------|-----|
| sheet1 | SIMONE INN | M0096821 | MK SIG SEMI LUX SM | BROWN | 23 |
| sheet2 | SIMONE INN | M0096823 | MK SIG SEMI LUX SM | BROWN | 128 |
| sheet3 | SIMONE INN | M0096824 | MK SIG SEMI LUX SM | BROWN | 21 |
| sheet5 | SIMONE INN | M0096821 | MK SIG SEMI LUX SM | VANILLA | 46 |

### 개별 검사 시트 (Sheet1~40, 각 54행 × 21컬럼)
**INSPECTION REPORT (4 POINT SYSTEM)**

```
검사보고서 헤더:
  SP: SIMONE INN
  PO#: M0096821
  ITEM: MK SIG SEMI LUX SM
  COL: BROWN

ROLL | 1      | 2      | 3      | 4      | 5      | 6      | 7
     | DEFECT | PO | DEFECT | PO | ...
6M   | (결함)  |    |        |    |
12M  | (결함)  |    |        |    |
```

- **ROLL 1~7**: 롤 번호 (최대 7롤/시트)
- **DEFECT**: 결함 수
- **PO**: 포인트 (4 Point System 점수)
- **6M / 12M**: 검사 구간 (6미터/12미터 단위)
- 4포인트 시스템 = 국제 원단 검사 표준 — 결함 길이별 1~4점 부여

---

## 발견된 특이사항

### 1. 거래명세표 = 검사 기반
- 단순 수량이 아닌 **공장 검사 결과**가 거래명세표의 기초
- 롤 단위로 검사 → 합격분만 거래명세표에 반영

### 2. 4 Point System
- 국제 원단 검사 표준 — 결함 길이에 따라 1~4점 부여
- 일정 점수 이하만 출하 가능

---

## ERP 설계 시사점

1. **`inspections` 테이블**: PO별 롤 단위 검사 (defect_points, pass/fail)
2. **검사 → 거래명세표 연동**: 검사 합격분 → 자동 거래명세표 생성

---

## 타 파일과의 연결고리
- `SHP__simone-delivery-note2.md` (SHP-013): 거래명세표 최종 양식
- `SHP__simone-weekly-ref.md` (SHP-014): MK Bulk weekly 참조
