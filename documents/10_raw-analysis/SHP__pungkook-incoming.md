# SHP-016: MK 풍국 입고 예정 목록.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/7. 풍국 출고예정 리스트/MK 풍국 (3월 05일) 입고 예정 목록.xlsx |
| 역할 | 풍국(PUNGKOOK) 입고 예정 리스트 + 부킹 정보 |
| 시트 | Sheet1 (38행×12컬럼), 부킹 (16행×6컬럼), 목록(2) |

---

## 컬럼 구조

### Sheet1 (입고 예정)
```
DESTINATION | PO# | ITEM NAME | COLOR | QTY | D/O | SHIP MODE | roll | cbm | weight | 공장 | REMARK
PKBT-B | PN-20260202-3185 | MK SIG SM | AMAZON GREEN | 2 | | DAL | 1 | | | | 
```

### 부킹 시트
```
DO NO | DO REV NO | WAREHOUSE | CT | CBM | KGS
```

---

## 발견된 특이사항

### 1. DESTINATION 코드
- PKBT-B = PUNGKOOK 벤째(Bentre) B 라인?
- PKIG = PUNGKOOK IG 공장

### 2. 물류 상세 (roll, cbm, weight)
- 시몬느 리스트에는 없는 **물류 상세정보** 포함
- roll = 롤 수, cbm = 부피(입방미터), weight = 중량

### 3. SHIP MODE: DAL
- DAL = Delivery Air/Land? 또는 물류사 코드

### 4. 부킹 = 물류업체 예약
- 창고(WH-PKIG, WH-PKBT)별 컨테이너/부피/중량 합계

---

## ERP 설계 시사점

1. **물류 상세**: `shipments` 테이블에 roll, cbm, weight_kg 컬럼
2. **창고 부킹**: `warehouse_bookings` 테이블

---

## 타 파일과의 연결고리
- `SHP__simone-outgoing.md` (SHP-015): 시몬느와 동일 패턴
- `SHP__a1-impl.md` (SHP-004): 포워더 부킹과 연동
