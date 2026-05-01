# VNS-016: Solto Packing List (DLUXE BATAAN)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/15. Solto Packing List... |
| 역할 | VN 발행 Packing List — VNS-015(Invoice)와 세트 |
| 데이터 | 89행 × 23컬럼 |
| INV# | ST-26-V001 (동일) |

---

## 핵심

VNS-015(Commercial Invoice)와 동일 INV#의 Packing List.
Invoice + PL = 세트로 발행 (SHP-007에서도 확인된 패턴).

89행 × 23컬럼 → 롤별 상세 패킹 정보 (NW/GW/CBM).

VNS-001 cross-reference: 12, 14와 연결.

---

## 타 파일과의 연결고리
- `VNS__commercial-invoice.md` (VNS-015): 동일 INV# 인보이스
- `VNS__full-packing-list.md` (VNS-013): FULIN 패킹 상세 → 이 PL의 원천
- `SHP__sample-invoice-stella.md` (SHP-007): Invoice+PL 세트 구조

---

## 🆕 2026-04-29 PDF 풀스캔 (Packing List 양식 정밀 분석)

### 분석 배경
xlsx Python 분석은 23컬럼 그리드 + 16박스 헤더의 시각적 결합을 텍스트 나열로 표현. 
PDF로 전체 양식 정밀 재구성.

### 1) ★ 양식 = "Commercial Invoice + 롤별 상세 데이터" 통합 (16박스 헤더 동일)

PL은 Commercial Invoice와 **박스 1~12 모두 완전히 동일한 헤더** 사용:
- Box 1 Shipper, Box 2 Account & Risk, Box 3 Consignee+B/L Consignee
- Box 4~7 운송 정보 (Port/Final dest/Forwarder/Sailing)
- Box 8 No. & date of invoice, Box 9 Payment term (T/T 90 + FOB HCM)
- Box 10 Bank info, Box 11 Remarks (2026 APR PLAN)
- Box 12 Marks and numbers, Box 13 Description (WOVEN FABRIC), Box 14 Commodities
- Box 15 Tel/Fax/Email + Box 16 Signed by

→ **인보이스/PL = 같은 양식, 라인아이템 영역만 다름**.
→ ERP 구현: **공통 헤더 컴포넌트** 1개 + 라인 그리드 변형(`<InvoiceLineGrid />` vs `<PackingLineGrid />`).

### 2) ★ 라인 그리드 — 11컬럼 (Invoice 7컬럼보다 4개 더)

```
PO ORDER │ CM │ COLOR │ ORDER QTY │ ROLL NO │ ROLL'S Q'TY (MTS) │ CPS (MTS) │ TOTAL QTY (MTS) │ N/W (KGS) │ G/W (KGS) │ ROLL Q'TY
```

| # | 컬럼 | Invoice | PL | 의미 |
|---|------|--------|----|------|
| 1 | PO ORDER | ✓ | ✓ | Buyer PO# |
| 2 | CM | ✓ | ✓ | Coach Material 코드 (T-79788-88) |
| 3 | COLOR | ✓ | ✓ | 컬러 + Pantone |
| 4 | ORDER QTY | ✓ | ✓ | 주문 수량 (MTS) |
| 5 | **ROLL NO** | ✗ | ✓ | 롤 번호 (NO.1, NO.2, ...) |
| 6 | **ROLL'S Q'TY (MTS)** | ✗ | ✓ | 정상 롤 미터 |
| 7 | **CPS (MTS)** | ✗ | ✓ | **CPS = 보상(Compensation) 미터** |
| 8 | **TOTAL QTY (MTS)** | ✗ | ✓ | 정상 + CPS = 총 미터 |
| 9 | **N/W (KGS)** | ✗ | ✓ | 순중량 |
| 10 | **G/W (KGS)** | ✗ | ✓ | 총중량 |
| 11 | **ROLL Q'TY** | ✗ | ✓ | 1 (롤 단위 카운트) |

→ **CPS = Compensation** 컬럼이 핵심. 이미 D04d에서 `compensation_qty_m`로 invoice_lines에 추가됨, 동일 컬럼이 PL에도 사용됨.

### 3) ★ 라인 데이터 패턴 — 1개 PO×CM×COLOR에 N개 롤 (이번 예시 = 15개 롤)

```
NO.5  │ 25 │ 0.5 │ 25.5 │ 34.20 │ 34.70 │ 1
NO.6  │ 25 │ 0   │ 25   │ 33.50 │ 34.00 │ 1
NO.7  │ 25 │ 0   │ 25   │ 33.50 │ 34.00 │ 1
...
NO.15 │ 26 │ 1   │ 27   │ 36.50 │ 37.00 │ 1   ← 마지막 롤은 보통 26m + CPS 1m = 27m
NO.1  │ 25 │ 0   │ 25   │ 33.50 │ 34.00 │ 1
NO.2  │ 25 │ 0   │ 25   │ 33.50 │ 34.00 │ 1
NO.3  │ 25 │ 1   │ 26   │ 34.50 │ 35.00 │ 1
NO.4  │  8 │ 0   │  8   │ 11.50 │ 12.00 │ 1   ← 잔량 8m
─────────────────────────────────────────
TOTAL │ 359.0 (Order) │ 359.0 │ 3 (CPS) │ 361.5 │ 487.00 │ 494.50 │ 15
```

★ **신규 발견**:
- **롤 번호가 NO.5~NO.15 → NO.1~NO.4 순으로 정렬** — 단순 1~15 순서 아님
  - 추측: 컨테이너 적재 순서 / 발주차수 순서일 가능성 → ERP는 **사용자 입력 순서 보존** (정렬 X)
- **CPS는 일부 롤만 발생** — 전체 15롤 중 3롤(NO.5/NO.15/NO.3)에 CPS 0.5/1/1m
- **마지막 잔량 롤(NO.4)** = 8m (정상 25m보다 작음) — 발주 수량 359 채우기 위한 잔량
- **TOTAL 행 5컬럼 합계**: ORDER(359) / TOTAL_QTY(361.5) / CPS(3) / N/W(487.00) / G/W(494.50) / ROLL Q'TY(15)

### 4) ★ TOTAL 행 구조 — Invoice와 다름

PL의 TOTAL은 **6개 합계** 동시 표시:
```
TOTAL │ ORDER 359.0 │     │ TOTAL_QTY 359.0 │ CPS 3 │ TOTAL 361.5 │ NW 487.00 │ GW 494.50 │ ROLL 15
```

- ORDER QTY 합계 (359.0) = 발주 합계
- TOTAL QTY 합계 (361.5) = 실제 적재 합계 (ORDER + CPS)
- CPS 합계 (3) = 보상 미터 합계
- N/W 합계 (487.00) = 순중량 합계
- G/W 합계 (494.50) = 총중량 합계
- ROLL Q'TY 합계 (15) = 총 롤수

### 5) ★ Marks and Numbers (Box 12) — Invoice/Booking과 동일 11항목

```
PO#:           
PRD CODE:      
MATERIAL CODE: 
SIZE:          
COLOR:         
Q'TY:          
ROLL NO.:      
N.W:           
G.W:           
ORIGINAL COUNTRY: VIETNAM
<DLX BAGS PHILS. INC.>
```

→ Booking → Commercial Invoice → Packing List **3개 양식 모두 박스 12가 동일** = 양식 통일성.

### 6) 신규 발견 디테일

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | 헤더 = Invoice와 동일 16박스 | "동일" 정도만 | **박스 1~16 완전히 동일** (Box 11 Remarks까지) |
| 2 | 11컬럼 라인 | "23컬럼"으로만 표기 | 정확히 11컬럼 (NO~ROLL Q'TY) |
| 3 | CPS 컬럼 의미 | 불분명 | **Compensation** 미터 = 보상 길이 |
| 4 | 롤 번호 정렬 | 미언급 | NO.5~NO.15 → NO.1~NO.4 (순서 보존 필요) |
| 5 | 잔량 롤 처리 | 미언급 | 마지막 롤은 발주량 채우는 잔량 (예: 8m) |
| 6 | TOTAL 6개 합계 | 미언급 | ORDER/TOTAL_QTY/CPS/NW/GW/ROLL_QTY |
| 7 | CPS 비어있을 때 | 미언급 | "0" 표기 (NULL 아님) |

### 7) ERP 설계 보완 (D04 §4 invoice_lines / shipment_lines)

```sql
ALTER TABLE shipment_lines  -- 또는 별도 packing_list_rolls 테이블
  ADD COLUMN roll_no            VARCHAR(20),       -- "NO.5"
  ADD COLUMN roll_sequence      INT,                -- 사용자 입력 순서 (정렬 보존)
  ADD COLUMN rolls_qty_m        DECIMAL(10,2),      -- ROLL'S Q'TY (정상 미터)
  ADD COLUMN cps_qty_m          DECIMAL(10,2) DEFAULT 0,  -- CPS 보상 미터
  ADD COLUMN total_qty_m        DECIMAL(10,2),      -- ROLL'S + CPS
  ADD COLUMN net_weight_kg      DECIMAL(10,2),      -- N/W
  ADD COLUMN gross_weight_kg    DECIMAL(10,2),      -- G/W
  ADD COLUMN roll_count         INT DEFAULT 1;      -- 롤 단위 카운트 (보통 1)
```

### 8) 화면 구현 시사점 (D09 Screen 06/07 PL/Invoice 보완)

- **공통 헤더 컴포넌트** 만들기:
  ```tsx
  <SixteenBoxHeader 
    document={invoice} 
    showBLConsignee 
    showPaymentTerm 
    showBankInfo 
  />
  // Invoice / PackingList / BookingRequest 3개에서 재사용
  ```
- **PL 라인 그리드**: 11컬럼 + 사용자 입력 순서 보존 + TOTAL 행 자동 계산
- **CPS 입력 UX**: 롤별 보상 미터 직접 입력 (기본 0)
- **잔량 롤 자동 계산**: 발주량 - sum(이전 롤들) = 마지막 롤 미터
- **PDF 출력**: `renderPackingPdf()` — 16박스 헤더 + 11컬럼 그리드 + TOTAL 6합계
  - 현재 `invoice-template.tsx`는 인보이스만 → **`packing-list-template.tsx` 신규 작업** 필요 (Phase D)

