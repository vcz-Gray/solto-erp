# VN-ALL: 베트남 5개 팀 전체 분석 (62개 파일 통합)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/ |
| 팀 | 5개 (Sales, Financial, PDT, Design, Dev) |
| 파일 수 | 62개 |
| 구분 | "Related to KR file" vs "Unrelated to KR file" |
| 날짜 | 2026-03-19 기준 |
| 담당자 | HENRY, JAMIE, SELENA, LUFFY, NHIEM, SONA, MARVIN, TIANA, VICTOR, JULIA, SAM, JASMINE, BELLA, MINH |

---

## 전체 SUMMARY 구조

| PRIORITY | 팀 | 파일 수 | KR 연동 | 비고 |
|---------|-----|--------|---------|------|
| 1 | SALES | 16 | 3 연동 + 13 독립 | 출하/부킹/추적/인보이스 |
| 2 | FINANCIAL | 2 | 1 연동 + 1 독립 | B&S + MISA 회계 |
| 3 | PDT | 21 | 12 부분연동 + 9 독립 | 테스트/검사/필름/컬러관리 |
| 4 | DESIGN | 8 | 0 (전부 독립) | 잉크/DTP/폐기물 |
| 5 | DEV | 10 | 3 부분연동 + 7 독립 | 컬러 승인/필름 재고/개발차트 |

---

## 1. SALES 팀 (VNS, 16개 파일)

### 워크플로우 (Step 1→4)

```
Step 1: 오더 정리 (KR 위클리 연동)
  → COACH SHIPMENT FILE (코치 위클리 기반)
  → KS SHIPMENT SCHEDULE (KS 전용)
  → MK VN SHIPMENT SCHEDULE (MK 위클리 기반)
  → Input order MK (MK 오더 입력)

Step 2: 출하 준비
  → Booking request (SP별 부킹 요청)
  → GW CBM (브랜드별 중량/부피 계산 — Coach/KS/MK)
  → TRACKING OVERSEA SHIPMENT (해외 배송 추적)

Step 3: 출하 문서
  → Shipping instruction (배송 지시서)
  → Full Packing list detail (FULIN 공장 패킹 상세)
  → Packing detail (패킹 상세)

Step 4: 인보이스
  → Solto Commercial Invoice (수출 인보이스)
  → Solto Packing List (패킹 리스트)
  → CUT OFF DETAILS (출하 마감 상세)
```

### 핵심: "Related to KR file" 3개
1. COACH SHIPMENT → 한국 코치 위클리(COO-001) 기반
2. KS SHIPMENT → KS 위클리 기반
3. MK VN SHIPMENT → MK 위클리(INT-007/SHP-014) 기반

→ **한국에서 위클리 업데이트 → 베트남 Sales팀이 참조하여 출하 문서 작성**

### GW CBM = Gross Weight / Cubic Meter
- 브랜드별(Coach/KS/MK) 출하 건의 중량/부피 계산
- 물류비 산정 기초 데이터

---

## 2. FINANCIAL 팀 (VNF, 2개 파일)

| 파일 | KR 연동 | 내용 |
|------|---------|------|
| BUYING AND SELLING REPORT format | **연동** (Eric의 B&S 기반) | 베트남 B&S = ACC-002와 동일 양식 |
| SOLTO VN Accounting (MISA) | 독립 | **MISA** = 베트남 회계 소프트웨어 |

### 핵심: MISA 회계 시스템
- MISA = 베트남 현지 회계/세무 소프트웨어
- 솔토 VN이 베트남 세무 신고용으로 사용
- ERP 연동 시 MISA 데이터 import/export 고려 필요

---

## 3. PDT 팀 (VNP, 21개 파일) — 가장 많은 파일

### 담당자별 업무

| 담당자 | 파일 | 업무 |
|--------|------|------|
| **HENRY** | 1,2,3,12,13,14 | 테스트 리스트, NC recap, STD Card, 컬러 승인, 아이템 스펙 |
| **JAMIE** | 4,5,6,7,15,16 | MK PO 상세, 필름 관리, 벌크 제출, 리컬러, MK 재고 |
| **SELENA** | 8,9,10,11,18,19,20,21 | PDT Following, 검사(FULIN), NC, TC수량, Backing, DTP, 월간계획, VN bulk ref |
| **LUFFY** | 17 | 스탠다드 키핑 관리 |

### 핵심 파일

#### HENRY-COACH TEST LIST (VNP-001) — KR 연동
- allocation + weekly files 기반
- 코치 브랜드 테스트 목록 관리

#### JAMIE-COACH & KS FILM MANAGEMENT (VNP-005)
- allocation + weekly files 기반 → 필름(전사지) 관리
- → SHP-011(전사지 오더현황)의 VN 버전

#### SELENA-INSPECTION (Fulin daily) (VNP-009)
- **FULIN 공장 일일 검사 업데이트**
- → SHP-012(시몬느 검사보고서)와 유사하지만 FULIN 공장

#### 독립 파일들 (KR과 무관)
- COLOR APPROVAL RECORD: 컬러 승인 이력
- SOLTO ITEMS SPECIFICATION: 솔토 아이템 스펙 (FDS VN 버전)
- MK DEV APPROVAL STATUS: MK 개발 승인 전 시즌
- TOTAL MK STOCK: MK 재고 총량
- STANDARD KEEPING MANAGEMENT: 표준 보관 관리
- BACKING UPDATE: 원단 backing 업데이트
- DTP FOLLOW UP: DTP(Digital Transfer Printing) 추적
- MONTH PLAN SUMMARY: 월간 계획 요약
- VN bulk reference list: VN 벌크 참조 리스트

---

## 4. DESIGN 팀 (VND, 8개 파일) — 전부 KR 독립

| 파일 | 담당 | 내용 |
|------|------|------|
| WEEKLY INK STOCK UPDATE | Nhiem | 주간 잉크 재고 업데이트 |
| MONTHLY INK ACCOUNTING | Sona+Nhiem | 월간 잉크 회계 |
| INK CONSUMPTION & PLAN ORDER | Marvin | 잉크 소비량 + 발주 계획 |
| DTP SAMPLE DEBIT NOTE FEB 2026 | Marvin+Tiana | DTP 샘플 비용 청구서 |
| DESIGN DEBIT NOTE FEB 2026 | Victor+Tiana+Sona+Julia | 디자인 비용 청구서 |
| DTP BULK TRACKING QTY NOV 2025 | Minh+Tiana | DTP 벌크 수량 추적 (FULIN) |
| SKS DTP BULK PAYMENT DETAILS NOV 2025 | Marvin | DTP 벌크 결제 상세 (솔토 KR에) |
| WASTE DATA UPDATE | Sona+Nhiem | 폐기물 데이터 업데이트 |

### 핵심: 잉크 관리 + DTP 비용
- 전사지 인쇄(DTP)에 사용하는 **잉크 재고/소비/발주** 관리
- **DEBIT NOTE** = VN이 KR에 비용 청구 (DTP 작업비, 디자인 작업비)
- **WASTE DATA** = 생산 폐기물 추적 (환경 관리)

---

## 5. DEV 팀 (VNV, 10개 파일)

| 파일 | 담당 | KR연동 | 내용 |
|------|------|-------|------|
| COACH & KS SEASONAL COLOR APPROVAL STATUS | SAM | 부분 | 시즌별 컬러 승인 상태 |
| COACH SOLID COLOR APPROVAL INTERNAL | JASMINE | 부분 | FULIN↔SOLTO 내부 컬러 승인 |
| MK SOLID COLOR APPROVAL STATUS | JASMINE | 부분 | MK 컬러 승인 |
| COACH & KS COLOR STANDARD INPUT | JASMINE | 독립 | 컬러 스탠다드 입력 |
| SEASONAL DEVELOPMENT FILM STOCK | SAM | 독립 | 개발 필름 재고 (입출고) |
| SEASONAL COURIER SHIPMENT CHART | BELLA | 독립 | 택배 발송 차트 |
| SEASONAL SAMPLE STOCK | BELLA | 독립 | 샘플 재고 |
| COACH FALLFY27 SEASONAL DEV CHART | SAM | 독립 | Coach FY27 개발 차트 (VN 버전) |
| DEV-SEASONAL DETAILS | | 독립 | 개발 시즌 상세 |
| MK COLOR STANDARD INPUT | JASMINE | 독립 | MK 컬러 스탠다드 입력 |

### 핵심: 컬러 승인 + 필름 재고
- **SOLID COLOR APPROVAL**: FULIN↔SOLTO 내부 컬러 승인 프로세스
- **FILM STOCK**: 개발용 필름 입출고 추적
- **JASMINE** = VN Dev팀 컬러 스탠다드 담당자

---

## "Related to KR file" vs "Unrelated" 분류 의미

| 구분 | 의미 | ERP 시사점 |
|------|------|-----------|
| **Related** | 한국 위클리/allocation 파일 기반으로 작성 | 한국→베트남 데이터 자동 연동 필요 |
| **Unrelated** | 베트남 자체 데이터 (FULIN 공장 기반) | VN 전용 모듈 필요 |

---

## 전체 발견 사항

### 1. VN 팀 14명 확인
HENRY, JAMIE, SELENA, LUFFY, NHIEM, SONA, MARVIN, TIANA, VICTOR, JULIA, SAM, JASMINE, BELLA, MINH

### 2. MISA = 베트남 회계 시스템
- 솔토 VN의 세무/회계 = MISA 소프트웨어
- ERP 연동 또는 데이터 교환 필요

### 3. DEBIT NOTE = VN→KR 비용 청구
- DTP 샘플 비용, 디자인 비용을 VN이 KR에 청구
- 내부 거래 (intercompany billing)

### 4. 잉크 관리 = Design팀 전담
- 주간 재고, 월간 회계, 소비량 추적, 발주 계획
- DTP 인쇄 핵심 자재

### 5. FULIN 공장 검사 = PDT팀 SELENA 전담
- "FULIN daily update" → FULIN 공장에서 매일 검사 결과 업데이트

### 6. NC = Non-Conformance (부적합)
- HENRY: NC recap (부적합 총괄)
- SELENA: NC BEFORE SHIPMENT (출하 전 부적합 확인)
- 품질 관리 핵심 지표

---

## ERP 설계 시사점

1. **한국↔베트남 데이터 연동**: 위클리 업데이트 → VN Sales 자동 반영
2. **MISA 연동**: 베트남 회계 시스템 데이터 교환
3. **DEBIT NOTE 모듈**: VN→KR intercompany 비용 청구
4. **잉크 재고 관리**: `ink_inventory` 테이블 (주간/월간 추적)
5. **NC 관리**: `non_conformance` 테이블 (검사→NC→시정조치)
6. **FULIN 일일 검사**: `factory_inspections` 일일 업데이트
7. **GW/CBM 자동 계산**: 출하 건별 중량/부피 자동 산출
8. **컬러 승인 프로세스**: FULIN↔SOLTO VN↔SOLTO KR↔MK NY 다단계

---

## 타 파일과의 연결고리
- `COO__weekly-main.md` (COO-001): COACH 위클리 → VNS-002 연동
- `INT__ai-sample-weekly.md` (INT-007): MK 위클리 → VNS-004 연동
- `ACC__bs-vietnam.md` (ACC-002): 한국 경리 베트남 B&S = VNF-002의 원천
- `SHP__order-status.md` (SHP-011): 전사지 오더현황 = VNP-005 필름관리와 연결
- `SHP__vn-film-tracking.md` (SHP-020): VN COACH KS FILM = VNV-005 필름재고와 연결
- `COD__all.md`: 코치 개발팀 테스트 = VNP-001,002 테스트 리스트와 연결
