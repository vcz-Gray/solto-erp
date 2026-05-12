# PO-001~030: 각종 PO장 예시 (30개 파일 통합 분석)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/ |
| 파일 수 | 30개 (PDF 22 + XLSX 4 + XLS 2 + JPG 2) |
| 역할 | **20+ SP의 PO 양식 샘플** — PO 자동 파싱 엔진 설계의 입력 데이터 |
| 성격 | 모든 SP가 다른 양식, 다른 형식, 다른 언어로 PO를 보냄 |

---

## SP별 PO 양식 분류

### 1. SUPERL 그룹 (SUPERL/SIGLO/MONTEREY)

| 파일 | SP | PO# 형식 | 형식 | 양식 특징 |
|------|-----|---------|------|---------|
| PO-005 | D'LUXE (SUPERL 계열) | 1000105385**MKTE B** | PDF 6p | 바이어 시스템 출력, 체계적 |
| PO-006 | D'LUXE (SUPERL 계열) | 1000105386**MKTE P** | PDF 3p | B=Blank, P=Print 구분 |
| PO-010 | SUPERL(CAM) | **EH-**202602/00231 | PDF 5p | EH prefix = SUPERL CAM |
| PO-011 | SIGLO(CAM) | **EK-**202602/00887 | PDF 5p | EK prefix = SIGLO |
| PO-012 | MONTEREY(PH) | **ES-**202601/01263 | PDF 5p | ES prefix = MONTEREY |
| PO-024 | SUPERL(HK) | **CP-**202602/00384 | PDF | CP prefix = SUPERL HK |

> **SUPERL 그룹 PO# 규칙**: `[2글자 prefix]-YYYYMM/NNNNN`
> - EH = SUPERL(CAM), EK = SIGLO(CAM), ES = MONTEREY(PH), CP = SUPERL(HK)

### 2. JS CORPORATION

| 파일 | SP | PO# 형식 | 형식 | 양식 특징 |
|------|-----|---------|------|---------|
| PO-001 | JS (Dongguan=JSB) | (JSB) 자체 양식 | XLSX | "JS CORPORATION, Head Office: JS BUILDING" |
| PO-002 | JS (Jakarta=JSJ) | (JSJ) 자체 양식 | XLSX | JSB/JSJ = 동관/자카르타 구분 |

### 3. POWER LOONG SHOES

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-004 | BL260130/260131-NNNN | XLSX | "POWER LOONG SHOES CO., LTD" 중국어+영어 혼합 |

### 4. VENTURA 그룹

| 파일 | SP | PO# 형식 | 형식 | 양식 특징 |
|------|-----|---------|------|---------|
| PO-007 | VENTURA(BD) | **BWA**048945 | PDF 2p | "Ventura (HK) Trading Limited" → BD 발송 |
| PO-008 | VENTURA(CAM) | **CWA**032461 | PDF 2p | "Ventura Leatherware Limited" → CAM 발송 |

> **VENTURA PO# 규칙**: `[BWA/CWA]NNNNNN`
> - BWA = Bangladesh, CWA = Cambodia

### 5. STELLA INTERNATIONAL

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-009 | **DDPOGD**26020238 | PDF 1p | "STELLA INTERNATIONAL Purchase Order" |
| PO-027 | **TPPOGD**26020439+545+546 | PDF | "CERES FOOTWEAR TRADING (MACAU)" = STELLA 계열 |

> **STELLA PO# 규칙**: `[DDPOGD/TPPOGD]YYMMNNNN`
> - DD = STELLA 마카오, TP = CERES FOOTWEAR (베트남 태평)

### 6. PT.QUEEN PACIFIC SUKSESABADI

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-003 | **F26 - C002** SAMPLE | PDF 1p | 인도네시아, 중국계 담당자 (MS YAO) |

### 7. CNDEGRE (중국)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-015 | **ISO**26003 | PDF | 중국어 CONTRACT(合同书) 형식 |
| PO-016 | **ISO**26006 | PDF | 중국어 계약서 형식 |

### 8. SUNGJIN INC

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-017 | S26MK0021 | PDF | 한국 업체, 서울 동대문구 |

### 9. K H EXPORTS (인도)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-018 | **MK77382** | XLS | "K H EXPORTS INDIA PRIVATE LIMITED", 인도 첸나이 |
| PO-025 | **KH260206-017** | PDF | 중국어(MK订单) — KH가 중국 법인을 통해 발행 |

### 10. DONGGUAN LIDUO SHOES (중국)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-019 | **MKF26**260306-1 | XLSX | 중국 동관, 16컬럼 체계적 양식 |

> 컬럼: Item, BRAND, SEASON/GENDER/DIVISION, STYLE, FACTORY, Material Article Name, COLOR, QTY, CUTTABLE WIDTH, Unit Price

### 11. HUA QIANG (홍콩)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-025 | KH260206-017 | PDF | 중국어 "订购单(PURCHASE ORDER)" — 화강 홍콩 |

### 12. MERIT ASCENT (중국)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-013 | **JT**260302012 | JPG | 사진 캡처, "MERIT ASCENT LIMITED" 동관 중국 |

### 13. JY LUX FOOTWEAR (중국)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-014 | **JY**260302004 | JPG | 사진 캡처, "DIM TAI INDUSTRIAL LIMITED" 홍콩 |

### 14. PROSPECT/TRIPLE FOCUS (중국)

| 파일 | SP | PO# 형식 | 형식 | 양식 특징 |
|------|-----|---------|------|---------|
| PO-021 | PROSPECT FOCUS | PO#**408666** | PDF | D1 BULK, 중국계 (Matthew Zou) |
| PO-022 | TRIPLE FOCUS | PO#**605929** | PDF | D3D4 BULK |

### 15. BELT MASTER (대만/중국)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-023 | **BMS**20260203 | XLS | 대만 "萬益皮革實業股份有限公司", 중국어 |

### 16. TANGERINE SKIES (인도)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-028 | TSC-7089 | PDF | 인도 하리아나 |

### 17. THUAN PHAT (=FUQING, 베트남/중국)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-026 | XINGHAI | PDF | 중국어 "大货采购单", THUAN PHAT SHOES COMPANY |

### 18. SHEEN BRIDGE (대만)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-029 | **VN**20260203001SO | PDF | 대만 대중 "SHEEN BRIDGE MANAGEMENT LIMITED" |

### 19. PROPERWELL VIETNAM

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-030 | **VNPP**26020228 | PDF | 베트남 빈즈엉성, "NEW ORDER" 표기 |

### 20. 기타 SP (Official order)

| 파일 | PO# 형식 | 형식 | 양식 특징 |
|------|---------|------|---------|
| PO-020 | EK853 | PDF | "Official purchase order", ATTN: JAMES LEE / KELLY JUNG |

---

## 양식 형식 통계

| 형식 | 수 | 비율 |
|------|-----|------|
| PDF | 22 | 73% |
| XLSX | 4 | 13% |
| XLS | 2 | 7% |
| JPG | 2 | 7% |

---

## 언어 통계

| 언어 | SP 수 | 비고 |
|------|------|------|
| 영어 | ~15 | SUPERL, VENTURA, STELLA, TANGERINE 등 |
| 중국어+영어 | ~8 | POWER LOONG, CNDEGRE, HUA QIANG, PROSPECT, BELT MASTER 등 |
| 영어(인도) | 2 | KH EXPORTS, TANGERINE SKIES |
| 한국어+영어 | 1 | SUNGJIN INC |

---

## PO# 형식 패턴 분류

| 패턴 유형 | SP | 형식 | 파싱 난이도 |
|----------|-----|------|----------|
| 체계적 코드 | SUPERL/SIGLO/MONTEREY | `[XX]-YYYYMM/NNNNN` | ★☆☆ 쉬움 |
| 체계적 코드 | STELLA | `[XXPOGD]YYMMNNNN` | ★☆☆ |
| 체계적 코드 | VENTURA | `[BWA/CWA]NNNNNN` | ★☆☆ |
| 날짜+일련번호 | POWER LOONG | `BL260130-NNNN` | ★★☆ |
| SP코드+날짜 | MERIT ASCENT | `JT260302NNN` | ★★☆ |
| 단순 번호 | PROSPECT/TRIPLE | `PO#NNNNNN` | ★★☆ |
| 시즌+코드 | PT.QUEEN | `F26-CNNN` | ★★☆ |
| 중국식 | CNDEGRE | `ISONNNNNN` | ★★★ 어려움 |
| 자유양식 | KH EXPORTS | `MK77382` / `KH260206-017` | ★★★ |
| 사진 | MERIT/JY LUX | JPG 캡처 | ★★★ OCR 필요 |

---

## 핵심 발견사항

### 1. 20+ SP × 모두 다른 양식 = PO 자동 파싱의 핵심 난제
- RPT-001에서 "Description 정규화"가 1순위였지만, PO 파싱은 2순위
- 양식 표준화 불가능 → LLM 기반 동적 파싱이 유일한 해법

### 2. PDF가 73%로 압도적
- 대부분 SP가 자사 시스템에서 PDF 출력 → 이메일 첨부
- → PDF 파싱(OCR + 구조 인식)이 PO 자동화의 핵심 기술

### 3. SUPERL 그룹 = 가장 체계적
- EH/EK/ES/CP prefix로 하위 법인 구분
- YYYYMM/NNNNN 형식 = 가장 파싱하기 쉬운 구조

### 4. 중국계 SP = 중국어 혼재
- CNDEGRE, HUA QIANG, POWER LOONG, PROSPECT, THUAN PHAT 등
- 合同书, 订购单, 大货采购单 등 중국어 표기 → 다국어 파싱 필요

### 5. JPG 캡처 = OCR 필수
- MERIT ASCENT, JY LUX = 스마트폰으로 PO 사진 촬영 후 전송
- → OCR + 기울기 보정 필요

### 6. MKTE B / MKTE P 구분
- D'LUXE 계열: B=Blank(단색), P=Print(프린트) 구분을 PO#에 포함

---

## ERP 설계 시사점

1. **PO 파싱 엔진**: SP별 Template 기반 + LLM 폴백
2. **SP별 PO# 형식 마스터**: `sp_po_format` 테이블 (prefix, 날짜형식, 일련번호 규칙)
3. **다국어 OCR**: 영어 + 중국어 + 한국어 지원
4. **JPG→텍스트**: 이미지 PO 처리 파이프라인
5. **파싱 확신도**: 자동(90%+) → 확인(80~90%) → 수동(80% 미만)

---

## 타 파일과의 연결고리
- `RPT__ax-priority-report.md` (RPT-001): PO 자동 파싱 = 2순위 과제
- `MKO__weekly.md` (MKO-001): 파싱 결과 → 위클리 자동 입력
- `MKO__gmail-new-order.md` (MKO-013): Gmail로 수신되는 PO 프로세스
- `MKO__ceo-report.md` (MKO-008): 각 SP의 PO# 형식 확인
