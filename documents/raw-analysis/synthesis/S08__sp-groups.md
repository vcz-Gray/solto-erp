# S08: SP(거래선) 그룹 구조

> **목적**: 20+ SP의 그룹/법인/공장 관계, PO# 형식, 코드 체계를 종합한다.

---

## 1. SUPERL 그룹

| 법인 | 국가 | PO# prefix | 위클리 표기 |
|------|------|-----------|-----------|
| SUPERL (CAMBODIA) CO., LTD. | 캄보디아 | **EH** | SUPERL(CAMBODIA) |
| SIGLO (CAMBODIA) CO., LTD. | 캄보디아 | **EK** | SIGLO(CAMBODIA) |
| MONTEREY MANUFACTURING PHILIPPINES | 필리핀 | **ES** | MONTEREY |
| SUPERL (HONG KONG) LIMITED | 홍콩 | **CP** | SUPERL(HONG KONG) |
| ANGELES ALLIANCE LEATHER | 필리핀 | | ANGELES |

- **공통 벤더코드**: 000400_085
- **공통 Material Code**: TPMK + 4자리
- **공통 양식** (EH/EK = 인코딩 깨짐, ES = 정상)
- **Incoterms**: 대부분 FOB, HK만 **EXW** (PO-024)
- **출처**: PO-010~012, PO-024, MKO-002

---

## 2. D'LUXE 그룹

| 법인 | 국가 | PO# 형식 | 위클리 표기 |
|------|------|---------|-----------|
| D'LUXE GROUP LIMITED (CAM) | 캄보디아 | 1000######MKTE **B/P** | DLUXE CAMBODIA |
| D'LUXE GROUP LIMITED (PH/BATAAN) | 필리핀 바탄 | 동일 | DLUXE BATAAN |
| D'LUXE GROUP LIMITED (PH/TARLAC) | 필리핀 타를락 | | DLUXE TARLAC |
| D'LUXE GROUP LIMITED (HK) | 홍콩 | | DLUXE HK |

- **솔토 벤더코드**: 1111061
- **Material Code**: S-02-NNNN(솔토) / TE########(D'LUXE)
- **B = Blank(단색), P = Print(프린트)** PO# suffix로 구분
- **실제 법인명**: D'luxe international Co LTD (CAM), D'Luxe Bags Philippines (PH)
- **출처**: PO-005/006, COO-001(ECV 시트)

---

## 3. STELLA 그룹

| 법인 | 국가 | PO# prefix | 비고 |
|------|------|-----------|------|
| STELLA INTERNATIONAL TRADING (MACAO) | 마카오 | **DDPOGD** | "DD" = 마카오 법인 |
| CERES FOOTWEAR TRADING (MACAU) | 마카오 | **TPPOGD** | "TP" = 베트남 Thai Binh |
| **GOLDEN STAR CO., LTD** | 베트남 | | 실제 생산 공장 |
| PT.YOUNG TREE INDUSTRIES | 인도네시아 | | 수화인 (Notify Party) |

- **3자 구조**: Bill to = STELLA 마카오 / Ship to = PT.YOUNG TREE 인도네시아
- **Model Name 포함**: KAIA TRAINER OAF26-16 (완제품 스타일)
- **"SMAIL" 오타** 발견 (SMALL → SMAIL)
- **출처**: PO-009, PO-027, SHP-007

---

## 4. Fashion Focus 그룹 ★ (PO-021/022에서 발견)

| 법인 | 국가 | PO# | 용도 |
|------|------|-----|------|
| PROSPECT FOCUS LIMITED | 홍콩 | 408666 | **D1(1차 배송)** |
| TRIPLE FOCUS LIMITED | 홍콩 | 605929 | **D3D4(3~4차 배송)** |
| FMF MANUFACTURING CO., LTD | 캄보디아 | | 실제 공장 |
| FPF CORPORATION | 필리핀 바탄 | | 실제 공장 |

- **공통 벤더코드**: 102SO003 (= 102 + SO(Solto) + 003)
- **EntryPerson**: Matthew Zou 邹晓彬 (공통)
- **D1→캄보디아, D3D4→필리핀**: 배송 단계별 다른 법인+다른 국가!
- **출처**: PO-021, PO-022

---

## 5. VENTURA 그룹

| 법인 | 국가 | PO# prefix |
|------|------|-----------|
| Ventura (HK) Trading Limited | 홍콩 | **BWA** (→ 방글라데시) |
| Ventura Leatherware Limited | 홍콩 | **CWA** (→ 캄보디아) |
| VENTURA LEATHERWARE MFY.(BD)LTD. | 방글라데시 | |
| VENTURA MFY (CD) CO. LTD. | 캄보디아 | |

- **BWA = Bangladesh, CWA = Cambodia** PO# prefix
- **Item Code**: B02-SH5-SEM-B01 (B02=분류, SH5=?, SEM=SEMI LUX, B01=Brown?)
- **번체 중국어**: 亮光效果, 未QA, 啡色, 米白
- **PREBOOK 상태**: QA 미완료 사전 발주
- **출처**: PO-007, PO-008

---

## 6. JS CORPORATION

| 법인/공장 | 국가 | 코드 |
|---------|------|------|
| JS CORPORATION (Head Office) | 한국 강남 | |
| JS Dongguan Office (**JSB**) | 중국 동관 | PT JS BOYOLALI(**1265**) |
| JS Jakarta Office (**JSJ**) | 인도네시아 자카르타 | PT JS JAKARTA(**1041**) |
| PT JSCORP BOYOLALI | 인도네시아 | |

- **PO# 형식**: 1260131-074 (YYMMDD-###) 또는 JS-OF26-DGML436
- **JSB/JSJ로 공장 구분**: 아이템 구성이 다름 (DOUBLE SIDED 유무)
- **3자 가공**: G코드 인보이스 (ST-25-G869)
- **출처**: PO-001, PO-002, MKD-003, INT-007

---

## 7. SIMONE / 풍국 (국내 SP)

### 7.1 시몬느 (SIMONE)

| 항목 | 내용 |
|------|------|
| 하위 목적지 | **CAM, TG1, TG2, LA, INN** (5개, INT-007 #65) |
| 자체 ERP | 솔토가 접속하여 PO 다운로드 (INT-001) |
| **SIMONE'S PDT MONTH** | MK Shipment에 시몬느 전용 PDT 월 컬럼 (VNS-004) |
| 동일 PO → 2목적지 | 동일 PO인데 VN+KR 분리 출고 (INT-002 #8) |
| 거래 통화 | **원화(KRW)**, 세금계산서 발행 (INT-001 #7) |

### 7.2 풍국 (PUNGKOOK)

| 항목 | 내용 |
|------|------|
| **PK's DO#** | 풍국 Delivery Order 번호 전용 컬럼 (VNS-004) |
| Material Code | FABMKS (MK 시스템 코드) |
| 거래 통화 | **원화(KRW)**, 세금계산서 발행 |

---

## 8. 기타 주요 SP

| SP | 국가 | 특이사항 | 출처 |
|----|------|---------|------|
| PUNGKOOK | 베트남/인도네시아/미얀마 | FABMKS 코드, PKIG/PKBT 공장코드, DO# | VNS-004/005, SHP-016 |
| KH EXPORTS | 인도 | LFAB 코드 (컬러별!), PAN/GST 등 세금5종 | PO-018 |
| CNDEGRE | 캄보디아 (중국 자본) | **CONTRACT 형식**, 30일 결제, **위약금 2%/일** | PO-015 |
| SUNGJIN INC | 한국 서울 | **C004715** = MK 시스템 공통 코드!, VN 육로 | PO-017 |
| DONGGUAN LIDUO | 중국 동관 | **STYLE(완제품)+FACTORY(봉제공장)** 포함, 가장 체계적 | PO-019 |
| HUA QIANG | 홍콩 (중국 운영) | **선불 결제**, 중국어 PO | PO-025 |
| BELT MASTER | 대만 → 중국 XIAMEN | = WAN I LEATHER (동일 그룹) | PO-023 |
| THUAN PHAT | 베트남 | = **FUQING(CHINA)** (별칭 확정) | PO-026, MKO-002 |
| TANGERINE SKIES | 인도 | 솔토 **3번째 구주소** 발견 | PO-028 |
| SHEEN BRIDGE | 대만 대중시 | 대만 기업 밀집 지역 | PO-029 |
| PROPERWELL | 베트남 | **선불 결제**, Brand=MMK | PO-030, MKD-004 |

---

## 9. SP-브랜드 다대다 관계 (VNS-017)

일부 SP는 **Coach+MK+KS 3개 브랜드**를 동시에 거래:
- **COACH-MK-KS**: ELITE, GIGI, DLUXE, MERIT FOCUS 등
- **COACH-MK**: JS, DLUXE INTERNATIONAL 등
- **COACH only**: DERUII, KWUN KEE 등

→ ERP: `sp_brands` 다대다 관계 테이블

---

## 10. SP별 코드 체계 종합 (S01과 연결)

| SP | PO# 형식 | Material Code | 솔토 벤더코드 | 바이어 공통코드 |
|----|---------|-------------|-----------|------------|
| SUPERL 그룹 | EH/EK/ES/CP-YYYYMM/NNNNN | TPMK | 000400_085 | |
| D'LUXE | 1000######MKTE B/P | S-02/TE | 1111061 | |
| PUNGKOOK | PN-YYYYMMDD-####(AD-COH-) | **FABMKS** | | |
| KH EXPORTS | MK77382 / KH260206-### | **LFAB** (컬러별!) | | |
| SUNGJIN | S26MK0021 | | | **C004715** |
| JS | 1260131-### / JS-OF26-DG... | | | |
| Fashion Focus | 408666 / 605929 | 12A02-##### | **102SO003** | |

→ **6개 이상의 다른 코드 체계가 공존** — 통합 매핑 필수

---

## 11. 이 문서에서 연결된 1차 원천

| SP 그룹 | 핵심 1차 문서 |
|---------|-----------|
| SUPERL | PO-010/011/012/024 |
| D'LUXE | PO-005/006, COO-001(ECV 시트) |
| STELLA | PO-009/027, SHP-007 |
| Fashion Focus | PO-021/022 |
| VENTURA | PO-007/008 |
| JS | PO-001/002, MKD-003 |
| 전체 SP 목록 | MKO-002, VNS-005 |
| SIMONE/풍국 | INT-001/002/007, VNS-004(PDT MONTH/DO#), SHP-012~016 |
| SP-브랜드 관계 | VNS-017(COACH-MK-KS 다대다) |
