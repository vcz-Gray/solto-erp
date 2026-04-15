# PO-010: EH-202602_00231 MK SOLTO TAKE OVER PH.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/EH-202602_00231--MK--SOLTO TAKE OVER PH.pdf |
| SP | **SUPERL (CAMBODIA) CO., LTD.** |
| PO# | **EH-202602/00231** |
| 형식 | PDF 5페이지 (텍스트 인코딩 깨짐 — 폰트 임베딩 문제) |
| 날짜 | 2026-02-24 |

---

## PO 구조 (인코딩 문제로 부분 복원)

### 헤더
| 필드 | 값 |
|------|-----|
| Issuer | SUPERL (CAMBODIA) CO., LTD. |
| 주소 | National Road No.4, Trapeang Saing Cheak Village, Kampong Speu Province, Cambodia |
| PO# | EH-202602/00231 |
| Payment Term | TT |
| Shipping Method | By Sea-4 |
| Shipping Term | FOB |
| Payment Time Limit | Net 60 |
| Currency | USD |
| Department | KH Purchasing Bulk |
| Purchaser | **YouKolin** |
| Create Date | 2026/02/24 |
| ShipTo | 동일 캄보디아 주소 |

### 라인아이템

| Item Code | Description | HS Code | Cust Code | Color Code | Qty | Unit | Price |
|-----------|-------------|---------|-----------|-----------|-----|------|-------|
| **TPMK0051** | MK SIG COATED TWILL SM (OUTLET/OFF PRICE BACKING) (SOLTO) 1.15MM 137CM | **392112** | **C004715** | VANILLA | 45 | M | 8.15 |
| TPMK0051 | MK SIG COATED TWILL SM | 392112 | C004715 | (다수 컬러) | | | 8.15 |
| **TPMK01** | (MK SIG MD 추정) | | **C004717** | | | | 8.8 |

---

## 발견된 특이사항 ★★★

### 1. SUPERL Item Code: TPMK0051, TPMK01
- **TP** = Tapestry? 또는 Trade Partner?
- **MK** = Michael Kors
- **0051 / 01** = 아이템 번호
→ SUPERL 그룹 공통 아이템 코드 체계

### 2. HS Code: 392112
- **3921.12** = PVC 기반 원단의 국제 HS 코드
- "PVCLEATHRETTE" → PVC 인조가죽 관세 분류
- MKO-009(샘플 인보이스)의 "5903 10 0000"과 다른 HS코드!
→ **SP마다 다른 HS코드를 사용** — 확인/통일 필요

### 3. Cust Code: C004715, C004717
- SUPERL 시스템의 고객(솔토) 아이템 코드
- → `superl_customer_codes` 매핑

### 4. "TAKE OVER PH" = Philippines 인수?
- 파일명: "SOLTO **TAKE OVER PH**" → 필리핀 거래를 솔토가 인수(take over)?
- 다른 공급자 → 솔토로 변경된 건?

### 5. "COUNTRY OF ORIGIN: Korea" + "PORT: BUSAN"
- 한국산, 부산항 출고 — FOB BUSAN

### 6. PDF 폰트 인코딩 문제
- 한자/특수문자가 "啡", "粉", "色", "底", "夕" 등으로 대체
- OCR이 아닌 폰트 매핑 문제 → PDF 파싱 시 폰트 테이블 참조 필요

---

## ERP 설계 시사점

1. **SUPERL TPMK 코드 매핑**: TPMK0051→MK SIG SM, TPMK01→MK SIG MD
2. **HS Code 불일치**: 392112 vs 5903.10.0000 → `hs_code_master` 정합성 확인
3. **PDF 폰트 문제**: SUPERL PDF 파싱 시 특수 폰트 처리 필요
4. **Cust Code**: SP별 고객 코드 매핑 테이블

---

## 타 파일과의 연결고리
- `PO__ek.md` (PO-011): SIGLO(CAM) PO — 동일 SUPERL 그룹
- `PO__es.md` (PO-012): MONTEREY(PH) PO — 동일 그룹
- `PO__cp-solto.md` (PO-024): SUPERL(HK) PO — 동일 그룹 HK 법인
- `MKO__ceo-report.md` (MKO-008): SUPERL PO# "EP-" 형식 (EH와 약간 다름)
