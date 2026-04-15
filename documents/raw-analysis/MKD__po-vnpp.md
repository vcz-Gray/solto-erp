# MKD-004: VNPP26030040 - SOLTO.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/1. PO 분석 자동화/PO/VNPP26030040 - SOLTO.pdf |
| 형식 | PROPERWELL VIETNAM 샘플 PO (PDF 2페이지) |
| PO# | VNPP26030040 |
| 날짜 | 2026-03-03 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Buyer | PROPERWELL VIETNAM CO., LTD |
| Supplier | SOLTO INDUSTRIES CO., LTD |
| Contact(Buyer) | DiemTTB |
| Contact(Supplier) | **Kelly** |
| Brand | (없음) |
| Payment | **TT BEFORE SHIPMENT** (선불!) |
| Ship Via | FOB |
| Ship To | PROPERWELL VIETNAM, Quang Ngai Province, Vietnam |
| PO Type | **NEW ORDER** |

### 라인아이템

| # | Fac. No. | Description | Color | Unit | QTY | Price | Amount | Expected Date | Remark |
|---|---------|-------------|-------|------|-----|-------|--------|-------------|--------|
| 1 | TEC1 | 139.5+/-2CM MK SIG COATED TWILL-SM (OUTLET/OFF PRICE BACKING) | VANILLA | M | 2 | 8.15 | 16.30 | 2026-03-10 | MK F26 CONFIRMATION & ADVERTISING SAMPLE |
| 2 | TEC1 | 139.5+/-2CM MK SIG COATED TWILL-SM (OUTLET/OFF PRICE BACKING) | BROWN | M | 3 | 8.15 | 24.45 | 2026-03-10 | |
| 3 | TEC1 | 0.75MM 139.5+/-2CM MK SIG COATED TWILL SM-THINNER PVC (50G NON WOVEN) | BROWN | M | 1 | 7.45 | 7.45 | 2026-03-10 | |

---

## 발견된 특이사항

### 1. Fac. No. = TEC1
- PROPERWELL이 솔토를 "TEC1"으로 등록
- SP 시스템에서의 솔토 공급자 코드

### 2. Description에 폭+두께+소재+backing 모두 포함
- `139.5+/-2CM MK SIG COATED TWILL-SM (OUTLET/OFF PRICE BACKING)`
- `0.75MM 139.5+/-2CM MK SIG COATED TWILL SM-THINNER PVC (50G NON WOVEN)`
- 폭(139.5cm), 공차(+/-2cm), 아이템명, backing 정보 일체형
→ Description 정규화(RPT-001)의 전형적 사례

### 3. "COATED TWILL" = 위클리의 "MK SIG SM"에 대응
- PROPERWELL: "MK SIG COATED TWILL-SM"
- 솔토 위클리: "MK SIG SM"
- 동일 제품, 다른 이름 → Description 정규화 핵심 사례

### 4. TT BEFORE SHIPMENT (선불)
- MK SP 결제: 보통 T/T 60일 후불
- PROPERWELL: **선불** → SP별 결제 조건이 다름

### 5. Contact: Kelly
- 솔토 측 개발팀 담당자 "Kelly" 확인

---

## ERP 설계 시사점

1. **Description 매핑**: "MK SIG COATED TWILL-SM" → "MK SIG SM" 자동 변환
2. **SP별 결제 조건**: PROPERWELL = TT BEFORE SHIPMENT (선불)
3. **공급자 코드**: `sp_vendor_codes` (TEC1 등)
4. **폭/두께/backing 파싱**: Description에서 스펙 정보 자동 추출

---

## 타 파일과의 연결고리
- `MKD__po-analysis-req.md` (MKD-002): 이 PO를 참조하는 요청서
- `RPT__ax-priority-report.md` (RPT-001): Description 정규화 사례
- `PO__all-formats.md`: VNPP PO# 형식 (PROPERWELL)
