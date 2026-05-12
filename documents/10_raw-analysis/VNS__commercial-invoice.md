# VNS-015: Solto Commercial Invoice (DLUXE BATAAN)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/14. Solto Commercial Invoice... |
| 역할 | **VN 발행 Commercial Invoice** — DLUXE BATAAN 출하 |
| 데이터 | 103행 × 9컬럼 — 실제 인보이스 데이터! |
| INV# | **ST-26-V001** |

---

## 인보이스 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Shipper | SOLTO INDUSTRIES CO LTD |
| Account | **D'LUXE GROUP LIMITED** (Kwun Tong, HK) |
| Consignee | **DLX BAGS PHILIPPINES INC** (Mariveles, Bataan, PH) |
| Port of loading | **HCM/VIET NAM** |
| Final destination | MANILA/PHILIPPINES |
| Forwarder | **FV/MP** |
| Sailing | 07 JAN ETD VESSEL |
| Payment | **T/T 90 days after shipment** |
| INV# | ST-26-V001 / 2026-01-02 |
| A/C | 311-062859-56-00015 (법인 계좌) |
| Description of goods | **WOVEN FABRIC** |
| Remark | **2026 APR PLAN** |

### 라인아이템

| PO# | CM# | COLOR | QTY(MTS) | Unit Price | Total |
|-----|-----|-------|---------|-----------|-------|
| 1300023155CCHTE B | **T-79788-88** | SIGCTEXT BROWN/KAHKI - P13772 | 359 | 10.2 | 3,661.80 |
| **TOTAL** | | | **359** | | **3,661.80** |

---

## 발견된 특이사항

### 1. ST-26-V001 = 2026년 첫 VN 인보이스
- V001 = 베트남 1번째 인보이스

### 2. 포워더 "FV/MP"
- VNS-017(CUT OFF)에서 확인: FV/MP = 다수 SP의 기본 포워더

### 3. "WOVEN FABRIC" 품명
- VNS-006(Booking)과 동일 — 통관용 품명

### 4. "2026 APR PLAN" 리마크
- 어떤 Plan 단계의 출하인지 인보이스에 기재

### 5. T/T 90 days = Coach/KS 결제 조건
- COD-008에서도 확인된 90일 T/T

---

## ERP 설계 시사점

1. **VN 인보이스 자동생성**: Shipment 파일 → 인보이스 필드 자동 매핑
2. **포워더 코드**: FV/MP → `forwarder_master` 테이블
3. **Plan 리마크**: 인보이스에 Plan 정보 자동 기재

---

## 타 파일과의 연결고리
- `VNS__booking-request.md` (VNS-006): 부킹 → 인보이스 순서
- `VNS__packing-list.md` (VNS-016): 인보이스+PL 세트
- `COD__invoice-vn-sample.md` (COD-008): VN 인보이스 구조 비교

---

## 🆕 2026-04-29 PDF 풀스캔 (Commercial Invoice 양식 정밀 분석)

### 분석 배경
xlsx Python 분석은 16번 박스 그리드 구조를 텍스트 나열로만 인식. PDF로 정밀 재확인.

### 1) ★ 16-Box 그리드 구조 (KR 인보이스와 거의 동일하나 차이 존재)

```
┌──── COMMERCIAL INVOICE ─────────────────────────────────────────┐
│ 1. Shipper/Exporter            │ 8. Number & Date of Invoice    │
│   SOLTO INDUSTRIES CO LTD       │   ST-26-V001    2-Jan-2026     │
│   4/5 Floor, KIMA BLDG...       ├────────────────────────────────┤
│   Tel/Fax                       │ 9. Payment term:                │
│                                 │   * By T/T 90 days after ship   │
│                                 │   * FOB HO CHI MINH             │
├─────────────────────────────────┼────────────────────────────────┤
│ 2. Account & Risk of Messrs     │ 10. Beneficiary Bank info       │
│    (bill to):                   │   Company: SOLTO ...            │
│   D'LUXE GROUP LIMITED          │   Bank: Industrial Bank of Korea│
│   ROOMS 1001-1005, NANYANG...   │   ADD: 684-1, Dungchon-Dong...  │
│   HONG KONG                     │   A/C No: 311-062859-56-00015   │
│                                 │   Swift: IBKOKRSEXXX            │
├─────────────────────────────────┼────────────────────────────────┤
│ 3. Consignee & Notify Party     │ 11. Remarks:                    │
│    (ship to):                   │   2026 APR PLAN                 │
│   B/L Consignee:                │                                 │
│   DLX BAGS PHILIPPINES INC      │                                 │
│   SFB No.3 Luzon Avenue...      │                                 │
├──────────────┬──────────────────┤                                 │
│ 4. Port of   │ 5. Final dest    │                                 │
│   loading    │ MANILA/PHIL.     │                                 │
│   HCM/VIETNAM│                  │                                 │
├──────────────┼──────────────────┤                                 │
│ 6. Forwarder │ 7. Sailing on    │                                 │
│   FV/MP      │ 07 JAN ETD VESSEL│                                 │
├──────────────┴──────────────────┼────────────────────────────────┤
│ 12. Marks and numbers           │ 13. Description of goods   │14.│
│   of PKGS                       │   WOVEN FABRIC             │Comm│
│   PO#:                          ├────────────────────────────┴───┤
│   PRD CODE:                     │ ★ 데이터 테이블 (라인아이템)    │
│   MATERIAL CODE:                │ ┌──────┬───┬─────┬─────┬────┐ │
│   SIZE:                         │ │ PO# │CM │COLOR│Q'TY │... │ │
│   COLOR:                        │ ├──────┼───┼─────┼─────┼────┤ │
│   Q'TY:                         │ │..    │   │     │     │    │ │
│   ROLL NO.:                     │ ├──────┴───┴─────┼─────┼────┤ │
│   N.W:                          │ │     TOTAL      │ 359 │... │ │
│   G.W:                          │ └────────────────┴─────┴────┘ │
│   ORIGINAL COUNTRY: VIETNAM     │                               │
│   <DLX BAGS PHILS. INC.>        │                               │
├─────────────────────────────────┴───────────────────────────────┤
│ 15. Tel/Fax/Email               │ 16. Signed by                  │
│   michael@solto.biz             │ (서명란)                        │
└─────────────────────────────────────────────────────────────────┘
```

### 2) ★ 라인아이템 컬럼 — 7컬럼 (VN 버전)

```
PO# │ CM │ COLOR │ ORDER Q'TY (MTS) │ Tooling Cost (USD) │ UNIT PRICE (USD) │ TOTAL AMOUNT (USD)
```

KR 버전과의 차이:
| 컬럼 | KR (8컬럼) | VN (7컬럼) |
|------|-----------|-----------|
| PO# | ✓ | ✓ |
| Item Code/Name | ✓ | ✗ (Description은 박스 13에서 통합) |
| CM (Coach Material) | ✗ | ✓ — Coach는 CM코드(T-79788-88) |
| COLOR | ✓ (별도 박스) | ✓ (라인 컬럼) |
| ORDER Q'TY | ✓ | ✓ |
| Tooling Cost | ✗ | ✓ — Coach 개발 도구비 별도 |
| UNIT PRICE | ✓ | ✓ |
| TOTAL AMOUNT | ✓ | ✓ |

→ **VN 인보이스만의 특수 컬럼**:
- `cm_code` (Coach Material 코드 — T-79788-88 형식)
- `tooling_cost_usd` (Coach 개발 시 별도 청구)

### 3) ★ Box 12 (Marks and numbers of PKGS) — Booking Request와 동일

| 항목 | 값 |
|------|-----|
| PO# | (CM Buyer PO#) |
| PRD CODE | |
| MATERIAL CODE | |
| SIZE | |
| COLOR | |
| Q'TY | |
| ROLL NO. | |
| N.W | |
| G.W | |
| ORIGINAL COUNTRY | VIETNAM |
| Shipping Mark | `<DLX BAGS PHILS. INC.>` |

→ Booking Request의 Marks & Numbers와 **동일한 11항목 라벨** — 양식 통일.

### 4) ★ Box 9 (Payment term) — 2줄 구조

```
* By T/T 90 days after shipment       ← 결제 조건
* FOB HO CHI MINH                      ← 인코텀즈 + 출발항
```

- 2개 별표(*) 라인 — Payment term 박스 안에 **인코텀즈도 함께 표기**
- KR 버전은 INCOTERM이 별도 마커. VN 버전은 박스 9에 통합.

### 5) ★ Box 10 (Beneficiary Bank info) — 5줄 고정

```
Company: SOLTO INDUSTRIES CO LTD
Bank Name: Industrial Bank of Korea (Gayang-Dong Branch)
ADD: 684-1, Dungchon-Dong, Gangseo-Gu, Seoul, Korea
A/C No: 311-062859-56-00015
Swift Code: IBKOKRSEXXX
```

- VN 인보이스는 **솔토 한국 본사 계좌** 사용 (FOB HCM이지만 송금은 한국으로)
- A/C No가 박스 안 별도 라인 — Bill to(D'LUXE GROUP)와 명확히 분리
- KR 버전(INT__pi-format.md PDF 풀스캔)은 A/C No에 파란 하이라이트 — VN은 강조 없음

### 6) Box 3 (Consignee & Notify Party) — "B/L Consignee" 명시

```
B/L Consignee:        ← ★ 신규 발견 — B/L 표시 라벨
DLX BAGS PHILIPPINES INC
SFB No. 3 Luzon Avenue, FAB Mariveles, Bataan 2106, Philippines
```

- `Account & Risk(Box 2)` = D'LUXE GROUP (HK 본사, 청구 대상)
- `B/L Consignee(Box 3)` = DLX BAGS PHILS (실제 도착지 수하인)
- → **3자 무역 — Bill to ≠ Ship to**

### 7) ★ Box 11 (Remarks) — Plan 표기

```
2026 APR PLAN
```

- 어떤 Plan 단계의 출하인지 표시 (월간 Plan 단위)
- ERP: `invoices.plan_remark` 또는 자동 생성("YYYY MMM PLAN" 포맷)

### 8) ★ Sign-off — Michael

```
15. Tel: (822)2658-2042
    Fax: (822)2658-3717
    E-Mail: michael@solto.biz
4/5 Floor, KIMA BLDG...

16. Signed by
    (서명 공간)
```

- 작성자 이메일 = **michael@solto.biz** (Box 15 명시)
- Box 16 = 서명 영역 (디지털 서명 이미지 또는 인쇄 후 수기 서명)
- → ERP `invoices.issued_by_email` + `signature_image_url`

### 9) 신규 발견 디테일

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | 박스 번호 (1~16) | 미언급 | KR 인보이스와 동일한 16박스 구조 |
| 2 | Tooling Cost 컬럼 | 누락 | Coach 개발 도구비 별도 컬럼 |
| 3 | CM(Coach Material) 컬럼 | "CM#"만 언급 | 정식 "CM" 컬럼 헤더 |
| 4 | Box 9 Payment term 2줄 | 결제일만 | T/T + FOB 인코텀즈 함께 |
| 5 | Box 10 Bank 5줄 구조 | 일부만 | 5라인 고정 (Company/Bank/ADD/A/C/Swift) |
| 6 | "B/L Consignee" 라벨 | 미언급 | Box 3 안 라벨로 명시 |
| 7 | Box 12 Marks 11항목 | 미언급 | Booking과 동일한 11항목 |
| 8 | michael@solto.biz | 미언급 | Box 15 작성자 = Michael (KR 출고팀) |
| 9 | Box 16 서명란 | 미언급 | 별도 서명 박스 |
| 10 | Tooling Cost = "$ -" | 미언급 | 비어있을 때 "$ -" 표기 (0 아님) |

### 10) ERP 설계 보완 (D04 §4 invoices/invoice_lines)

```sql
ALTER TABLE invoices
  ADD COLUMN bl_consignee_name TEXT,        -- Box 3 B/L Consignee (≠ bill_to)
  ADD COLUMN bl_consignee_address TEXT,
  ADD COLUMN payment_term_extra VARCHAR(100),  -- "FOB HO CHI MINH" 같은 인코텀즈
  ADD COLUMN beneficiary_bank_name TEXT,
  ADD COLUMN beneficiary_bank_address TEXT,
  ADD COLUMN beneficiary_account_no VARCHAR(50),
  ADD COLUMN beneficiary_swift VARCHAR(20),
  ADD COLUMN plan_remark VARCHAR(50),         -- "2026 APR PLAN"
  ADD COLUMN issued_by_email VARCHAR(100),    -- michael@solto.biz
  ADD COLUMN signature_image_url TEXT;        -- Storage 서명 이미지

ALTER TABLE invoice_lines
  ADD COLUMN cm_code VARCHAR(30),             -- Coach Material 코드 (T-79788-88)
  ADD COLUMN tooling_cost_usd DECIMAL(12,2);  -- Coach 개발 도구비
```

### 11) 화면 구현 시사점 (D09 Screen 07 Invoice 보완)

이미 `apps/web/src/lib/pdf/invoice-template.tsx`에 16박스 구현됨.
**보완 필요**:
- `cm_code` / `tooling_cost_usd` 컬럼 추가 (KR/VN 분기)
- `B/L Consignee` 라벨 표시 (Box 3 안)
- Payment term 2줄 구조 (T/T + 인코텀즈)
- Box 12 Marks 11항목 자동 채움 (Booking Request 동일 데이터)
- "2026 APR PLAN" 자동 생성 (출하월 기준)
- Tooling Cost 빈값 시 "$ -" 표기

