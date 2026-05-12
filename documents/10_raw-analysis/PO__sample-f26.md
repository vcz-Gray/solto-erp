# PO-003: 01 PO F26 to Supplier Solto Sample.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/01 PO F26 to Supplier Solto Sample 030326.pdf |
| SP | **PT.QUEEN PACIFIC SUKSESABADI** (인도네시아) |
| PO# | **F26 - C002 SAMPLE** |
| 형식 | PDF 1p |
| 날짜 | 2026-03-03 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| CONTACT | **MS YAO** (중국계 담당자, 86-137-9999-1775) |
| SUPPLIER | SOLTO INDUSTRIES CO, LTD |
| PIC | STANLEY (stanley@solto.biz) |
| PO CUSTOMER | F26 - C002 SAMPLE |
| CURRENCY | USD |
| PAYMENT TERM | **T/T within 60 days after shipment** |
| Price | **FOB FUZHOU - CHINA** |
| SHIPMENT | BY SEA |

### 라인아이템

| BRAND | DESCRIPTION | COLOR | QTY | UNIT | FOB(USD) | TOTAL |
|-------|------------|-------|-----|------|---------|-------|
| Michael Kors | MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING) | VANILLA | 1 | Meter | 8.55 | 8.55 |
| | MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING) | BURNT KHAKI/LIGHT TONAL | 1 | | 8.55 | 8.55 |
| | MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING) | CHARTREUSE/DARK TONAL | 1 | | 8.55 | 8.55 |
| | MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING) | DEEP RED/LIGHT TONAL | 1 | | 8.55 | 8.55 |
| **TOTAL** | | | **4** | | | **34.20** |

### MK Reference (하단)
| # | 항목 | 값 |
|---|------|-----|
| 1 | Customer | Michael Kors |
| 2 | Division | **Footwear** |
| 3 | Season | FALL 26 |
| 4 | Gender/Channel | Women's - Mainland |
| 5 | MK Order Date | 26/02/2026 |
| 6 | Vendor/COO | **QPS Indonesia** |
| 7 | Maker Number | 1094 |

---

## 발견된 특이사항

### 1. Description: "MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING)"
- 솔토 위클리: "MK SIG SEMI LUX SM"
- PT.QUEEN: "(MAINLINE/OFF PRICE BACKING)" 추가 → 사업부+backing 정보
- → Description 정규화 대상

### 2. FOB FUZHOU - CHINA
- 중국 복주(FUZHOU)로 FOB → PT.QUEEN이 중국 경유?
- 인도네시아 SP인데 중국 FOB → 3자 무역 또는 중국 사무소 경유

### 3. MS YAO = 중국 모바일 (+86)
- 인도네시아 법인이지만 중국인 담당자 → 중국계 자본 SP

### 4. PO# "F26 - C002 SAMPLE"
- MKO-008 CEO 보고의 "F26 - C002"와 일치 — PT.QUEEN의 PO# 형식

### 5. STANLEY = 솔토 담당자
- stanley@solto.biz → 솔토 영업 담당

### 6. "Lastest delivery - ETD 6-Mar-26"
- 최종 납기: 2026-03-06 → 3일 내 출고 필요 (긴급 샘플)

---

## ERP 설계 시사점

1. **Description 변형**: "(MAINLINE/OFF PRICE BACKING)" → 토큰 제거 규칙
2. **FOB 항구**: SP별 FOB 항구 다름 (BUSAN, FUZHOU 등) → `sp_fob_port` 마스터
3. **MK Reference 블록**: PO 하단에 MK 시스템 참조 정보 포함 — 파싱 대상

---

## 타 파일과의 연결고리
- `PO__jsb-outlet-fa26.md` (PO-001): JS Description 변형과 비교
- `MKO__ceo-report.md` (MKO-008): "F26 - C002" PO# 확인
- `MKD__test-form-new.md` (MKD-015): $8.55 = FDS FOB 가격과 일치!
