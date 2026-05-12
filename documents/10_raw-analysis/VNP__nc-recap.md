# VNP-003: HENRY-Solto NC recap

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/3. HENRY-Solto NC recap... |
| 역할 | **Non-Conformance(부적합) 전체 이력** — Coach+MK+KS 통합 |
| 시트 | explain + **2024-2025-NC & PAYMENT DETAILS** (1,013행×33컬럼!) + PAYMENT DETAILS + KR NC + ADVICE |
| 담당 | **HENRY** |

---

## 시트 구조

| 시트명 | 내용 |
|--------|------|
| explain | 컬럼 설명 |
| **2024-2025-NC & PAYMENT** | ★ NC 이력 1,013행 + 보상 결제 상세 |
| PAYMENT DETAILS | 보상 결제 상세 (별도) |
| **KR NC** | ★ **한국 NC** (한국 출고 건의 NC!) |
| ADVICE | 참고 사항 |
| XOA SAU KHI ON DINH | 베트남어 (= "안정 후 삭제") — 해결된 건 |

---

## NC 데이터 컬럼 (33컬럼 중 핵심)

### ORIGINAL SHIPMENT (col1~11)

| 컬럼 | 내용 | 입력 방식 |
|------|------|---------|
| Date called out | NC 발생일 | 수동 |
| Brand | Coach/MK/KS | 수동 |
| Country | SP 국가 | SP 주소 기반 |
| SP | SP명 | 수동 |
| PO# | | shipment file 기반 |
| **CM#** | T-코드 | shipment file 기반 |
| Article name | | shipment file 기반 |
| Color | | shipment file 기반 |
| Order quantity | | shipment file 기반 |
| Month plan/Season | | |
| INVOICE# | | |

### NC DETAILS (col12~20)

| 컬럼 | 내용 |
|------|------|
| **NC code** | NC 유형 코드 (Article, Color, Defect 등) |
| **NC details** | NC 상세 설명 |
| **NC TYPE** | NC 분류 |
| **RESULT** | 처리 결과 |
| **CPS QTY** | 보상 수량 |
| CPS CUT OFF DATE | 보상 마감일 |
| SHIPPING MODE | 보상 운송 |
| RETURNED ROLL/SWATCHES | 반품 롤/스워치 |
| INVOICE NO (CPS) | 보상 인보이스 |

---

## 데이터 샘플

| Date | Brand | SP | CM# | Article | Color | NC code | Season |
|------|-------|-----|-----|---------|-------|---------|--------|
| 2024-12-02 | Coach | SUPERL HK | T-82664-88 | 10.6CM LGHTWGHT PVC | SIGCTEXT WALNUT-P24089 | Article | 2025 FEB PLAN |

---

## 발견된 특이사항 ★★★

### 1. **NC = Non-Conformance (부적합)**
- 출하 후 SP에서 발견한 품질 문제
- MKO-001 위클리의 "콜아웃&출고지연" 시트와 대응!
- 1,013행 = 2024-2025년 NC 이력 전체

### 2. **KR NC 시트** — 한국 출고 건도 NC 관리
- 한국 출고 건의 NC → INT-007의 "콜아웃&출고지연"(1,410행)과 연결

### 3. NC code = "Article"
- NC 유형: Article(아이템 오류), Color(컬러 오류), Defect(결함) 등
→ `nc_code` ENUM

### 4. CPS = Compensation (보상)
- CPS QTY = 보상 수량
- CPS CUT OFF DATE = 보상 마감일
→ NC → 보상 출고 → 인보이스 발행 프로세스

### 5. "XOA SAU KHI ON DINH" = 베트남어
- = "안정 후 삭제" → 해결된 NC 건을 이 시트로 이동

---

## ERP 설계 시사점

1. **`non_conformance` 테이블**: NC code, NC details, NC type, result, CPS qty
2. **NC → 보상 프로세스**: NC 등록 → CPS 수량 결정 → 보상 출고 → 인보이스
3. **KR NC + VN NC 통합**: 한국/베트남 양쪽 NC를 하나의 테이블에서 관리

---

## 타 파일과의 연결고리
- `INT__ai-sample-weekly.md` (INT-007): 콜아웃&출고지연 시트 (한국 NC 1,410행)
- `MKO__gmail-callout.md` (MKO-016): SP 클레임 이메일
- `VNP__nc-before-shipment.md` (VNP-010): 출하 전 NC 확인
