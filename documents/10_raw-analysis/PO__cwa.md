# PO-008: CWA032461.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/CWA032461.pdf |
| SP | **Ventura Leatherware Limited** (홍콩) → Ship To: VENTURA (CD) = 캄보디아 |
| PO# | **CWA032461** |
| 형식 | PDF 2페이지 |
| 날짜 | 2026-01-09 |

---

## PO-007(BWA, BD) vs PO-008(CWA, CAM) 비교

| 항목 | BWA (방글라데시) | CWA (캄보디아) |
|------|-------------|-------------|
| PO# prefix | **BWA** | **CWA** |
| 발행자 | Ventura (HK) **Trading** Limited | Ventura **Leatherware** Ltd |
| Ship To | VENTURA MFY.(BD) — Nilphamari, Bangladesh | VENTURA MFY (CD) — Kampong Speu, **Cambodia** |
| Attention(SP) | WENDY | **SEAKLY** |
| 총 규모 | 16,500M / $137,675 | (소규모) |

→ **BWA = Bangladesh, CWA = Cambodia** prefix 확정

---

## Item Code + Description

| Item Code | Description | 중국어 | Color | QTY | Price |
|-----------|-------------|--------|-------|-----|-------|
| B02-SH5-**MK-B01** | MK SIG COATED TWILL-MD (OUTLET/OFF PRICE BACKING) 1.15MM 137CM | #BROWN**啡色** | BROWN | 500 | 8.35 |
| B02-SH5-**SMO-W02** | MK SIG SM (FELT BACKING) 1.15MM 139.5CM 未QA | #VANILLA**米白** | VANILLA | 500 | 8.15 |
| B02-SH5-**SEM-B01** | MK SIG SEMI LUX SM (OUTLET BACKING) 亮光效果 1.15MM 139.5CM | #BROWN**啡色** | BROWN | 189 | 8.55 |

---

## 발견된 특이사항

### 1. Ventura Item Code 체계 확장
| Code | 의미 |
|------|------|
| B02-SH5-**MK**-B01 | MK SIG MD (MK = Material Kors?) |
| B02-SH5-**SMO**-W02 | MK SIG SM Outlet (**W02** = White계열 2번?) |
| B02-SH5-**SMO**-B01 | MK SIG SM Outlet (PO-007에서 확인) |
| B02-SH5-**SEM**-B01 | MK SIG SEMI LUX SM |

→ **W02 vs B01**: W = White계열(VANILLA), B = Brown계열?

### 2. 중국어 컬러 번체
| 번체 | 의미 |
|------|------|
| 啡色 | 갈색 (BROWN) — PO-007과 동일 |
| **米白** | 쌀흰색 (**VANILLA** = 아이보리/크림) |
| MK**客** | MK 고객용 |

→ 米白 = VANILLA 매핑 신규 발견

### 3. "MK客" = MK 고객용 표기
- B02-SH5-SMO-W02 행에 "MK客" → 이 아이템이 MK 고객 전용임을 표시

### 4. 캄보디아 공장 주소 확인
- Plot No. K9, Street 41, Kampong Speu Province, Cambodia
- 위클리 DESTINATION "CAMBODIA" = 이 주소

---

## ERP 설계 시사점

1. **PO# prefix → 목적지 자동 매핑**: BWA=BD, CWA=CAM
2. **Ventura Item Code W/B suffix**: 컬러 계열 구분 (W=White, B=Brown)
3. **번체 중국어 컬러**: 啡色=BROWN, 米白=VANILLA → `color_translations_traditional`

---

## 타 파일과의 연결고리
- `PO__bwa-prebook.md` (PO-007): VENTURA BD 버전 — 양식 동일, 목적지만 다름
- `MKO__sp-distribution.md` (MKO-002): VENTURA(CAM), VENTURA(BD) 분리 확인
