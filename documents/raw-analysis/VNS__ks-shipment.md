# VNS-003: KS SHIPMENT SCHEDULE (step 1)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Related to KR file/2. KS SHIPMENT SCHEDULE... |
| 역할 | **Kate Spade 출하 스케줄** — VNS-002(Coach)와 동일 구조 |
| 시트 | Brief explanation + 12MAR (21행 × 52컬럼) |
| KR 연동 | **Related** — KS 위클리 기반 |

---

## VNS-002(Coach)와의 비교

| 항목 | Coach (VNS-002) | KS (VNS-003) |
|------|----------------|-------------|
| 데이터 행 | 616행 | **21행** (KS 규모 훨씬 작음) |
| 컬럼 수 | 53 | **52** (거의 동일) |
| CMP 형식 | T-79788-88-P15164 | **T-82443-88-P23916** (KS T코드) |
| 시트명 | 11MAR(283,856) | **12MAR(2,255)** |

→ **KS 출하 = 2,255m** vs Coach 283,856m → **Coach 대비 0.8% 수준**

---

## 데이터 헤더 (52컬럼 중 핵심)

| 컬럼 | 예시 | VNS-002 대비 추가 |
|------|------|----------------|
| CMP | T-82443-88-P23916 | 동일 구조 |
| **FY** | FY27 | ★ 추가 (Coach에는 없음) |
| **INTRO** | 8.1 | ★ 추가 (도입 시점) |
| **SEASON** | FALL27 OUTLET | ★ 추가 |
| **PLAN MONTH** | MAY PLAN | ★ 추가 |
| **LEADTIME** | 5 | ★ 추가 (주 단위) |
| **COMPOSITION** | | ★ 추가 |
| SP NAME | MONTEREY (SUPERL PH-) | 동일 |
| PO | ES-202601/00601 | SUPERL 계열 PO# |
| CM# / ITEM NAME | T-82443-88 | COO-005에서 확인한 KS T코드! |
| CM DESCRIPTION | SLG TEXTURED SPADE FLOWER | KS 아이템 |
| COLOR | KS DKBGE MLT SLG ST2 | KS 컬러 코드 |
| ORDER QTY | 70 | |
| PACKING STATUS | Packed | |

---

## 발견된 특이사항

### 1. KS 전용 컬럼 추가: FY, INTRO, SEASON, PLAN MONTH, LEADTIME, COMPOSITION
- Coach Shipment(VNS-002)에는 없는 6개 컬럼
→ KS는 Coach보다 **더 상세한 계획 정보** 포함

### 2. T-82443-88 = COO-005 연간 총정리에서 확인된 KS T코드
- COO-005: "KS SLG TEXTURED (T-82443-88)"
→ **KS SLG = Small Leather Goods** T코드 확정

### 3. KS 규모 = Coach의 0.8%
- KS 2,255m vs Coach 283,856m → Kate Spade는 솔토 비즈니스의 극히 일부

### 4. MONTEREY(SUPERL PH)가 KS도 거래
- PO#: ES-202601/00601 → PO-012에서 확인한 MONTEREY ES prefix

---

## ERP 설계 시사점

1. **KS 전용 필드**: FY, INTRO, PLAN MONTH, LEADTIME → Coach와 다른 컬럼 세트
2. **KS T코드**: T-82442-88(HB), T-82443-88(SLG) → `ks_item_master`
3. **브랜드별 Shipment 뷰**: Coach / KS / MK 별도 뷰

---

## 타 파일과의 연결고리
- `VNS__coach-shipment.md` (VNS-002): Coach 출하 (동일 구조, 다른 브랜드)
- `COO__annual-summary.md` (COO-005): T-82443-88 KS SLG 확인
- `COD__label-ks-p24840.md` (COD-002): KS 라벨 T-82442-88
