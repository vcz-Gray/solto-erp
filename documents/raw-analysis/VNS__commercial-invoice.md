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
