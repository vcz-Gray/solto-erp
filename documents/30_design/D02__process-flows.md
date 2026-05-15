# D02: End-to-End 프로세스 흐름도

> **목적**: PO 수신부터 정산까지의 전체 프로세스를 브랜드별/경로별로 정의한다.
> **원칙**: 각 단계에서 (1) 누가 (2) 무엇을 하고 (3) 어떤 D01 엔티티가 생성/변경되는지 명시.
> **역검증 기준**: D01의 모든 엔티티가 최소 1개 프로세스 단계에서 등장해야 한다.

---

## 1. Event Chain (마스터 이벤트 순서)

솔토 비즈니스의 모든 거래는 이 이벤트 체인을 따른다. 브랜드/경로별로 일부 단계가 생략되거나 분기된다.

```
E01. PO_RECEIVED          — SP/바이어로부터 PO 수신
E02. DESCRIPTION_MATCHED  — PO Description → 내부 Item 매핑 (MK만)
E03. WEEKLY_ENTERED       — 위클리(SalesOrder) 등록
E04. PI_ISSUED            — Proforma Invoice 발행
E05. FACTORY_ASSIGNED     — 공장 배정 (유성/씨원/CNS/FULIN)
E06. STPO_ISSUED          — 공장 발주서(ProductionOrder) 발행
E07. FILM_ORDERED         — 전사지 발주 (해당 시)
E08. PRODUCTION_STARTED   — 공장 생산 착수
E09. PRODUCTION_COMPLETED — 생산 완료
E10. QC_PASSED            — 품질 검사 통과 (TestResult, Inspection)
E11. BOOKING_REQUESTED    — 선박/항공 부킹 요청
E12. PACKED               — 패킹 완료
E13. SHIPPED              — 출하 완료 (Shipment 생성)
E14. INVOICE_ISSUED       — 인보이스 발행 (Invoice)
E15. BS_CREATED           — B&S 보고서 생성 (BuyingSelling)
E16. RECEIVABLE_CREATED   — 매출채권 등록 (Receivable)
E17. PAYMENT_RECEIVED     — 입금 확인 (Payment)
E18. ORDER_CLOSED         — 오더 마감
```

**NC 분기** (품질 이슈 발생 시):
```
E10a. NC_DETECTED         — 부적합 발견 (출하 전 FULIN / 출하 후 SP)
E10b. CPS_DETERMINED      — 보상 수량 결정
E10c. CPS_SHIPPED         — 보상 출고
E10d. CPS_INVOICED        — 보상 인보이스 발행
```

**ML 분기** (시즌 종료 시):
```
E19. SEASON_ENDED         — 시즌 종료
E20. INVENTORY_AUDITED    — FULIN/KR 재고 실사
E21. ML_CONFIRMED         — ML 수량 확정 (MLInventory)
E22. RECOLOR_ASSESSED     — 리컬러 가능 여부 판단
E23. RECOLOR_EXECUTED     — 리컬러 실행 (해당 시)
```

---

## 2. Coach 경로 (RMPO → 위클리 → VN 출하 → 정산)

### 2.1 전체 흐름

```
[바이어]                 [KR 오더팀]              [VN Sales]           [FULIN]              [Finance]
Coach NY                Darlene/Rowan           Julia/Jessica/Mary   Patrick/Jay          Eric(VN)/경리(KR)
  │                        │                       │                    │                    │
  │ RMPO 발행 (ECV)        │                       │                    │                    │
  ├──────────────────────→ │                       │                    │                    │
  │                     E01│ RMS에서 RMPO 다운로드   │                    │                    │
  │                     (53컬럼, COO-003)          │                    │                    │
  │                        │                       │                    │                    │
  │                     E03│ 위클리 입력             │                    │                    │
  │                     (34컬럼, COO-001)          │                    │                    │
  │                     → SalesOrder 생성          │                    │                    │
  │                        │                       │                    │                    │
  │                     E04│ PI 발행 (3일 이내)      │                    │                    │
  │                        │                       │                    │                    │
  │                     E05│ FULIN 배정 (Coach=VN)  │                    │                    │
  │                     E06│ STPO 발행              │                    │                    │
  │                        ├─────────────────────→ │                    │                    │
  │                        │ Allocation 메일 (매일)  ├──────────────────→ │                    │
  │                        │                       │ MK PO Detail 작성   │                    │
  │                        │                       │ (VNP-004, Jamie)   │                    │
  │                        │                       │                  E08│ 생산 시작           │
  │                        │                       │                  E09│ 생산 완료           │
  │                        │                       │                    │                    │
  │                        │                       │ E10 검사 (Selena)   │←── 검사 결과        │
  │                        │                       │ VNP-009 daily update│                    │
  │                        │                       │                    │                    │
  │                        │                       │ E11 부킹 요청        │                    │
  │                        │                       │ (VNS-006, ★허브)    │                    │
  │                        │                       │ → GW/CBM 계산       │                    │
  │                        │                       │ → Shipping inst.    │                    │
  │                        │                       │                  E12│ 패킹 (Patrick)     │
  │                        │                       │                    │                    │
  │                        │                       │ E13 출하             │                    │
  │                        │                       │ ON BEHALF OF SOLTO  │                    │
  │                        │                       │ Switched B/L        │                    │
  │                        │                       │                    │                    │
  │                        │                       │ E14 인보이스 발행     │                    │
  │                        │                       │ ST-26-V### (V코드)  │                    │
  │                        │                       │                    │                  E15│
  │                        │                       │                    │               B&S 생성│
  │                        │                       │                    │               (Eric)│
  │                        │                       │                    │                  E16│
  │                        │                       │                    │            매출채권 등록│
  │                        │                       │                    │                  E17│
  │                        │                       │                    │             입금 확인 │
  │                        │                       │                    │                  E18│
  │                        │                       │                    │             오더 마감 │
```

### 2.2 Coach 경로 특이사항

| 항목 | 내용 | 출처 |
|------|------|------|
| Description 정규화 | **불필요** (T-코드 기반) | S02 §2.2 |
| PO 수신 경로 | RMS/ECV 다운로드 + 시몬느 자체 ERP | S02 §2.2, INT-001 |
| 위클리 컬럼 | 34컬럼 (5단 가격, TC#, STPO, ML, Plan month) | S02 §2.4 |
| 공장 | **100% FULIN (VN)** | S03 §2 |
| 출하 | **3자 무역** (ON BEHALF OF SOLTO, Switched B/L) | S04 §3 |
| 인보이스 | V코드 (ST-26-V###) | S04 §2 |
| B&S | VN B&S (USD/USD, 컬럼 라벨 역전) | S05 §1.2 |
| 결제 조건 | **T/T 90일** | S05 §4 |
| 오더 타입 | Blanket / MTO / Project | S02 §4.1 |

### 2.3 Coach 경로에서 생성되는 D01 엔티티

| 이벤트 | 생성/변경 엔티티 | 상태 변화 |
|--------|--------------|---------|
| E01 PO_RECEIVED | (외부 데이터 수신) | |
| E03 WEEKLY_ENTERED | **SalesOrder** CREATE | DRAFT → CONFIRMED |
| E04 PI_ISSUED | (PI 문서) | SalesOrder.pi_issued = true |
| E06 STPO_ISSUED | **ProductionOrder** CREATE | DRAFT → ISSUED |
| E07 FILM_ORDERED | **FilmOrder** CREATE (해당 시) | ORDERED |
| E08~E09 | ProductionOrder | IN_PRODUCTION → COMPLETED |
| E10 QC_PASSED | **TestResult** CREATE, **Inspection** CREATE | |
| E11 BOOKING | **Shipment** CREATE | BOOKING_REQUESTED |
| E12 PACKED | Shipment UPDATE | PACKED |
| E13 SHIPPED | Shipment UPDATE, SalesOrder UPDATE | SHIPPED |
| E14 INVOICE | **Invoice** CREATE | ISSUED |
| E15 BS_CREATED | **BuyingSelling** CREATE | |
| E16 | **Receivable** CREATE | OPEN |
| E17 | **Payment** CREATE, Receivable UPDATE | PAID |
| E18 | SalesOrder UPDATE | CLOSED |

---

## 3. MK 경로 (이메일 PO → 정규화 → 위클리 → KR/VN 출하 → 정산)

### 3.1 전체 흐름

```
[SP 20~30개]           [KR MK 오더팀]          [KR 공장]             [KR 출고팀]          [경리팀]
이메일 PO              Stanley/Eddy            유성/씨원/CNS        (출고 담당)          (경리 담당)
  │                       │                      │                    │                   │
  │ PO 이메일 발송         │                      │                    │                   │
  │ (PDF/XLS/JPG)        │                      │                    │                   │
  ├─────────────────────→ │                      │                    │                   │
  │                    E01│ Gmail 확인+분류        │                    │                   │
  │                       │                      │                    │                   │
  │                    E02│ ★Description 정규화    │                    │                   │
  │                       │ (100% 수작업!)        │                    │                   │
  │                       │ SP Description →      │                    │                   │
  │                       │ ItemAlias 조회 →      │                    │                   │
  │                       │ 내부 item_id 매핑      │                    │                   │
  │                       │                      │                    │                   │
  │                    E03│ 위클리 입력             │                    │                   │
  │                       │ (32컬럼, MKO-001)     │                    │                   │
  │                       │ → SalesOrder 생성     │                    │                   │
  │                       │                      │                    │                   │
  │                    E04│ PI 발행                │                    │                   │
  │                       │ (VBA 반자동, 3일 이내)  │                    │                   │
  │                       │                      │                    │                   │
  │                    E05│ 공장 배정               │                    │                   │
  │                       │ (유성W/씨원M/씨앤에스S) │                    │                   │
  │                    E06│ STPO 발행              │                    │                   │
  │                       ├─────────────────────→ │                    │                   │
  │                       │ Allocation 메일 (매일)  │                    │                   │
  │                       │                    E08│ 생산 시작            │                   │
  │                       │                      │ (로트별: 1차/2차)    │                   │
  │                       │                    E09│ 생산 완료            │                   │
  │                       │                      │                    │                   │
  │                       │                      │ E10 검사            │                   │
  │                       │                      │ (KR: SGS 필수)      │                   │
  │                       │                      │                    │                   │
  │                       │                      │──────출고──────────→│                   │
  │                       │                      │                 E13│ 출하               │
  │                       │                      │                    │ (SEA/AIR)          │
  │                       │                      │                 E14│ 인보이스            │
  │                       │                      │                    │ ST-26-K### (K코드) │
  │                       │                      │                    │                 E15│
  │                       │                      │                    │              B&S 생성│
  │                       │                      │                    │     (위클리 8필드 매핑)│
  │                       │                      │                    │                 E16│
  │                       │                      │                    │           물품대 등록 │
  │                       │                      │                    │           (ACC-003) │
  │                       │                      │                    │                 E17│
  │                       │                      │                    │            입금 추적 │
  │                       │                      │                    │                 E18│
  │                       │                      │                    │            오더 마감 │
```

### 3.2 MK 경로 특이사항

| 항목 | 내용 | 출처 |
|------|------|------|
| Description 정규화 | **필수** (100% 수작업, Priority 0 자동화) | S02 §3.2 |
| PO 수신 경로 | **이메일** (30+ SP × 다른 양식, PDF 73%) | S02 §3.1 |
| 위클리 컬럼 | 32컬럼 (Selling/Buying 이중 가격, DIVISION) | S02 §3.5 |
| 위클리 파일 | **시즌별 별도 파일** (Coach/KS는 통합) | VNS-004 |
| 공장 | KR 80% (유성/씨원/CNS) + VN 20% (FULIN) | S03 §1.1 |
| 출하(KR) | 직접 출하 (부산/인천 → 해외 SP) | S04 §1.1 |
| 출하(VN) | 3자 무역 (FULIN ON BEHALF OF SOLTO) | S04 §1.2 |
| 인보이스(KR) | K코드 (ST-26-K###) | S04 §2 |
| B&S(KR) | KR B&S (KRW 매입 / USD 매출) | S05 §1.1 |
| 결제 조건 | **T/T 60일** (대부분) | S05 §4 |
| 수량 변동 | "100-5" 형태 이력 보존 | INT-003 |
| 라인 분리 | 9개 필드 중 1개라도 다르면 별도 라인 | INT-006 |

### 3.3 MK 경로에서 E02(Description 정규화) 상세

```
SP PO 수신 (예: "MK SIG COATED TWILL SM (OUTLET BACKING)")
  │
  ├→ [1단계] 토큰 분해: "MK" + "SIG" + "COATED TWILL" + "SM" + "OUTLET BACKING"
  │
  ├→ [2단계] ItemAlias 조회:
  │   - "MK SIG ... SM" → 내부 item_id = SOLTO-001
  │   - "COATED TWILL" = 무시 가능 (솔토 위클리에는 불포함)
  │   - "OUTLET BACKING" = division 정보 (OUTLET)
  │
  └→ [3단계] SalesOrder 생성:
      - item_id = SOLTO-001
      - color_id = (컬러명에서 매핑)
      - division = OUTLET
```

**정규화 어려운 케이스**:
| SP | PO Description | 난이도 | 이유 |
|----|---------------|--------|------|
| D'LUXE | S-02-0082 + TE00013768 | 높음 | 코드만 있고 이름 없음 → ItemAlias.alias_code로만 매핑 |
| POWER LOONG | MK SIG SEMI LUX SM SHINY(OUTLET)VERSION C | 중간 | "SHINY VERSION C" = 신규 변형 → 기존 매핑에 없을 수 있음 |
| PO-004 | 棕色 (간체 중국어) | 높음 | 중국어 컬러 → ColorVariant.color_name_zh_cn 으로 매핑 |

---

## 4. VN 출하 경로 (위클리 → 부킹 → 검사 → 출하 → 인보이스)

Coach/MK/KS 공통으로 VN에서 출하되는 경로. S04 + VNS-001 cross-reference 기반.

### 4.1 4단계 워크플로우

```
[KR 오더팀]              [VN Sales]              [VN PDT]              [FULIN]              [VN Finance]
Darlene/Stanley          Julia                   Selena/Henry/Jamie   Patrick              Eric
  │                        │                       │                    │                    │
  │ 위클리 확정             │                       │                    │                    │
  ├──Step1─입력───────────→│                       │                    │                    │
  │                        │ Shipment 파일 작성     │                    │                    │
  │                        │ Coach(VNS-002)        │                    │                    │
  │                        │ KS(VNS-003)           │                    │                    │
  │                        │ MK(VNS-004)           │                    │                    │
  │                        │ Input order(VNS-005)  │                    │                    │
  │                        │                       │                    │                    │
  │                        │ ──Step2─부킹────────→ │                    │                    │
  │                        │ Booking request        │                    │                    │
  │                        │ (VNS-006, ★허브)      │                    │                    │
  │                        │ → GW/CBM 계산          │                    │                    │
  │                        │   (VNS-007~009)       │                    │                    │
  │                        │ → Tracking             │                    │                    │
  │                        │   (VNS-010~011)       │                    │                    │
  │                        │                       │                    │                    │
  │                        │                       │ 검사 (daily update)  │                    │
  │                        │                       │ VNP-009 (Selena)   │←── 검사 데이터       │
  │                        │                       │                    │                    │
  │                        │                       │ NC 확인 (출하 전)   │                    │
  │                        │                       │ VNP-010 (Selena)   │                    │
  │                        │                       │                    │                    │
  │                        │ ──Step3─출하문서──────→ │                    │                    │
  │                        │ Shipping instruction   │                    │                    │
  │                        │ (VNS-012)             │                    │                    │
  │                        │                       │                  ──│→ 패킹 (Patrick)     │
  │                        │ Full Packing detail    │                    │ VNS-013~014        │
  │                        │ ←─────────────────────│────────────────────│                    │
  │                        │                       │                    │                    │
  │                        │ ──Step4─최종문서──────→ │                    │                    │
  │                        │ Invoice (VNS-015)     │                    │                    │
  │                        │ + PL (VNS-016)        │                    │                    │
  │                        │                       │                    │                    │
  │                        │ CUT OFF 마감           │                    │                    │
  │                        │ (VNS-017)             │                    │                    │
  │                        │                       │                    │                  ──│→
  │                        │                       │                    │               B&S 생성│
  │                        │                       │                    │               (Eric) │
```

### 4.2 Booking Request = 허브 파일 (9개 연결)

```
                    ┌─→ GW/CBM Coach (VNS-007)
                    ├─→ GW/CBM KS (VNS-008)
Coach Shipment ─────┤
KS Shipment ────────┼─→ ★Booking Request (VNS-006) ─┬─→ Tracking Coach (VNS-010)
MK Shipment ────────┤                                ├─→ Tracking KS+MK (VNS-011)
                    ├─→ GW/CBM MK (VNS-009)          ├─→ Shipping Instruction (VNS-012)
                    └─→ Packing Detail (VNS-014)      └─→ Invoice (VNS-015)
```

### 4.3 CUT OFF 마감 규칙 (VNS-017)

| 목적지 | Cutoff | ETD | T/T | ETA 계산 |
|--------|--------|-----|-----|---------|
| HK | FRI | MON | 3일 | MON+3 |
| PH | 11AM MON | WED | 3일 | WED+3 |
| CAM | TUE(10AM WED) | SAT | 3일 | SAT+3 |
| INDO | FRI/THU | MON | 5~10일 | MON+5~10 |
| MYANMAR | THU/FRI | MON | 8~9일 | MON+8~9 |

→ **Cutoff 자동 알림**: Cutoff 1~2일 전 자동 알림 → 출하 준비 미완료 건 경고

---

## 5. 국내 경로 (위클리 → 공장 → 거래명세표)

### 5.1 흐름

```
[KR 오더팀]              [KR 공장]               [KR 출고팀]            [국내 SP]
Stanley/Eddy            유성/씨원               (출고 담당)            시몬느/풍국
  │                       │                       │                     │
  │ 위클리 확정            │                       │                     │
  │ → SalesOrder 생성     │                       │                     │
  │                       │                       │                     │
  │ STPO 발행             │                       │                     │
  ├─────────────────────→ │                       │                     │
  │                    생산│                       │                     │
  │                       │                       │                     │
  │                       │ 4Point 검사 (SHP-012)  │                     │
  │                       │ → 합격분만 출하        │                     │
  │                       ├─────────────────────→ │                     │
  │                       │                       │                     │
  │                       │                    거래│명세표 발행            │
  │                       │                    (G코│드, ST-26-G###)       │
  │                       │                    + 세│금계산서               │
  │                       │                       ├───────────────────→ │
  │                       │                       │   KRW 원화 거래      │
```

### 5.2 국내 경로 특이사항

| 항목 | 내용 | 출처 |
|------|------|------|
| 발행 법인 | **개인**(솔토인더스트리스, 120-88-06572) | S01 §6.1 |
| 통화 | **KRW (원화)** | INT-001 |
| 인보이스 | **거래명세표** (G코드) + **세금계산서** | S04 §6 |
| 검사 | **4Point System** (합격분만 반영) | SHP-012 |
| SIMONE 특수 | 동일 PO → VN+KR 분리 출고 | INT-002 |
| SIMONE 하위 | CAM/TG1/TG2/LA/INN 5개 목적지 | INT-007, S08 §7 |
| 풍국 특수 | PK's DO# (Delivery Order 번호) | VNS-004 |

---

## 6. 전사지 경로 (선우테크 → FULIN/KR → DTP)

### 6.1 흐름

```
[KR 전사지 담당]         [선우테크]              [FULIN / KR공장]       [SKS DTP]
Erica                   (청주)                  (VN / KR)              (VN Design팀)
  │                       │                       │                     │
  │ 전사지 발주            │                       │                     │
  │ (4~5주 전 역산)        │                       │                     │
  ├─────────────────────→ │                       │                     │
  │                       │                       │                     │
  │                    제조│ (PP Film)              │                     │
  │                       │                       │                     │
  │                       │──────────이송─────────→│                     │
  │                       │  (VN: 주1회 / KR: 수시) │                     │
  │                       │  추적번호(Tracking#)    │                     │
  │                       │  복수 CM# 가능          │                     │
  │                       │                       │                     │
  │                       │                       │ DTP 인쇄            │
  │                       │                       │──────────────────→ │
  │                       │                       │                  잉크│ 7색 소비
  │                       │                       │                  인쇄│기 4대 (S80610)
  │                       │                       │                     │
  │ Erica 인보이스         │                       │                     │
  │ (0코드, ST-26-0###)   │                       │                     │
  │                       │                       │                     │
  │                       │                       │                  비용│ 청구 (DebitNote)
  │                       │                       │                     │→ KR
  │                       │                       │                  폐기│물 관리 (ESG)
```

### 6.2 전사지 5종 수량 (SHP-011)

```
Connie (코치 본사 필요량) → Reservation (바이어 예약) → RMPO (확정 발주)
     → 발주한 수량 (선우테크에 발주) → Blanket (예약, 확정 전)
```

### 6.3 전사지 인보이스

| 코드 | 의미 | 예시 |
|------|------|------|
| 0코드 | 전사지 전용 (KR→VN) | ST-26-0220 |

→ FULIN은 솔토로부터 전사지를 **매입** (ACC-003 FULIN매출 시트)
→ 동시에 솔토는 FULIN으로부터 PVC 원단을 **매입** (ACC-003 FULIN매입 시트)
→ **양방향 거래 = netting(상계) 가능**

---

## 7. 개발 경로 (컬러 개발 → 트라이얼 → 승인 → 벌크)

### 7.1 MK 개발 경로

```
[MK NY]                [KR MK 개발팀]          [VN Dev/PDT]
Christii/Tiffany       James/Kelly             Jasmine/Sam/Jamie
  │                       │                       │
  │ 개발 요청              │                       │
  ├─────────────────────→ │                       │
  │                       │                       │
  │                    컬러│ 트라이얼 제작           │
  │                    (1st│/2nd/3rd ETD)          │
  │                       │                       │
  │ ←── 트라이얼 발송 ────│                       │
  │                       │                       │
  │ 코멘트                 │                       │
  │ (Base/Tonal/Optic)    │                       │
  ├─────────────────────→ │                       │
  │                       │                       │
  │ OK → STD 등록          │                       │
  │ NG → 다음 차수         │                       │
  │                       │                       │
  │ Approved              │                       │
  │                       │→ STD list 등록 (MKD-006)│
  │                       │→ FDS 생성 (MKD-015)    │
  │                       │                       │
  │                       │──── Bulk Submission ──→│
  │                       │  (VNP-006, 1st/2nd/3rd)│
  │                       │                       │
  │ ←── MK Comment ───── │←────────────────────── │
  │ ("OK" / 재제출)        │                       │
```

### 7.2 Coach 개발 경로

```
[Coach NY]              [VN Dev팀]              [FULIN Lab]
                        Sam/Jasmine             Jay
  │                       │                       │
  │ 개발 요청              │                       │
  ├─────────────────────→ │                       │
  │                       │                       │
  │                    L/DIP│ 요청 ───────────────→│
  │                    (1st│/2nd/3rd)              │
  │                       │                    Lab│ Dip 제작
  │                       │                       │
  │                       │ ←── L/DIP 결과 ───────│
  │                       │                       │
  │                       │ 내부 승인 (Jay)         │
  │                       │ VNV-002                │
  │                       │                       │
  │ ←── 승인 요청 ────────│                       │
  │                       │                       │
  │ Approved / Rejected   │                       │
  ├─────────────────────→ │                       │
  │                       │                       │
  │ Approved              │→ STD Card 배포 (VNP-012)
  │                       │→ PDT Following 업데이트│
  │                       │  (VNP-008, 16,346컬!)  │
  │                       │                       │
  │ Proto → LO → DP2 → MW│ (4단계 진행)            │
```

---

## 8. 브랜드별 분기 매핑

모든 경로에서 Coach/MK/KS가 갈라지는 지점과 합류하는 지점을 정리.

### 8.1 분기점 (Divergence)

| 프로세스 단계 | Coach | MK | KS |
|-------------|-------|-----|-----|
| **E01 PO 수신** | RMS/ECV 다운로드 | 이메일 PO (30+ 양식) | RMS (Coach와 동일) |
| **E02 정규화** | 불필요 (T-코드) | **필수** (수작업) | 불필요 |
| **E03 위클리** | 34컬럼, 통합 파일 | 32컬럼, **시즌별 별도** | 34컬럼+6추가, 통합 |
| **E05 공장** | FULIN (100%) | KR 80%+VN 20% | FULIN (100%) |
| **E10 테스트** | VN자체(FULIN Lab) | KR=SGS필수 / VN=자체 | VN자체 |
| **E13 출하(VN)** | 별도 추적(VNS-010) | KS+MK 통합(VNS-011) | 통합(VNS-011) |
| **E14 인보이스** | V코드 | K코드(KR) / V코드(VN) | V코드 |
| **E15 B&S** | VN B&S (USD/USD) | KR B&S (KRW/USD) | VN B&S |
| **결제** | T/T 90일 | T/T 60일 | T/T 90일 |
| **개발** | VN Dev팀 (L/DIP) | KR 개발팀 (ETD) | VN Dev팀 |

### 8.2 합류점 (Convergence)

| 프로세스 단계 | 합류 내용 |
|-------------|---------|
| **SalesOrder** | Coach/MK/KS 모두 동일 SalesOrder 테이블 (brand 필드로 구분) |
| **Shipment** | 동일 Shipment 테이블 (shipment_type으로 구분) |
| **Invoice** | 동일 Invoice 테이블 (invoice_type으로 구분) |
| **BuyingSelling** | 동일 B&S 테이블 (bs_region + brand로 구분) |
| **TestResult** | 동일 테이블 (test_lab으로 구분) |
| **NC** | 동일 테이블 (nc_stage으로 구분) |

→ **핵심 설계 원칙**: 데이터는 **하나의 테이블**에 통합하고, **필드 값**으로 분기를 표현.

### 8.3 KR↔VN 경계점

| 경계 | KR → VN 전달 | VN → KR 전달 |
|------|------------|------------|
| **위클리→Shipment** | 위클리 확정 → VN Sales팀이 Shipment 파일 작성 | |
| **STPO→FULIN** | Stanley STPO 발행 → Jamie MK PO Detail → FULIN | |
| **전사지** | Erica 인보이스 → Jamie 필름 관리 | |
| **B&S** | | Eric VN B&S → KR 경리팀 통합 |
| **NC** | | VN NC 데이터 → KR NC 시트 통합 (VNP-003) |
| **DebitNote** | | SKS DTP 비용 → KR 정산 |
| **Backing 보고** | | FULIN → Selena → James |

---

## 9. 역검증: D01 엔티티 × 프로세스 매핑

D01의 모든 엔티티가 최소 1개 프로세스에서 등장하는지 확인.

| D01 엔티티 | 등장 프로세스 | 검증 |
|-----------|------------|------|
| Item | E02(정규화), E03(위클리) | ✅ |
| ItemAlias | E02(PO→내부 매핑) | ✅ |
| ColorVariant | E02(컬러 매핑), E03 | ✅ |
| BusinessPartner | E01(PO수신), E03(SP배정), E11(부킹) | ✅ |
| Factory | E05(공장배정), E06(STPO) | ✅ |
| Forwarder | E11(부킹), §4.3(CUT OFF) | ✅ |
| PriceList/Item | E03(가격입력), E14(인보이스금액) | ✅ |
| ShippingSchedule | E11(부킹), §4.3(CUT OFF) | ✅ |
| VesselSchedule | §4.3(월별 스케줄) | ✅ |
| SoltoEntity | E14(인보이스 법인 결정) | ✅ |
| SalesOrder | E03(생성), E13(출하), E18(마감) | ✅ |
| OrderEvent | E03~E18 모든 상태변경 | ✅ |
| ProductionOrder | E06(STPO), E08~E09(생산) | ✅ |
| ProductionLot | E08(생산, 차수별) | ✅ |
| FilmOrder | E07(전사지), §6 | ✅ |
| InkInventory | §6(DTP 잉크) | ✅ |
| MLInventory | E19~E23(ML 흐름) | ✅ |
| Shipment | E11~E13 | ✅ |
| Invoice | E14 | ✅ |
| DocumentReference | E06→E13→E14 연결 | ✅ |
| BuyingSelling | E15 | ✅ |
| Receivable | E16 | ✅ |
| Payment | E17 | ✅ |
| DebitNote | §6(DTP 비용) | ✅ |
| ColorTrial | §7(개발 경로) | ✅ |
| BulkSubmission | §7.1(MK 벌크 제출) | ✅ |
| FabricDetailSheet | §7.1(FDS 생성) | ✅ |
| SampleOrder | §7(샘플 관리) | ✅ — 직접 프로세스 미도시이나 Coach 개발에서 SR# 기반 관리 |
| TestResult | E10(QC) | ✅ |
| NonConformance | E10a~E10d(NC) | ✅ |
| Inspection | E10(검사), §4.1(daily update) | ✅ |
| Compensation | E10b~E10d | ✅ — NC 내 CPS 필드로 관리 |

**전 엔티티 커버 확인 완료.** 누락 없음.

---

## 9.5. 🆕 워크플로 자동 전이 (sales_orders.status 캐스케이드)

각 비즈니스 이벤트가 발생할 때 액션 레이어가 자동으로 `sales_orders.status` 를 다음 단계로 전이. 상태 머신 가드 (`lib/order-status-fsm.ts`) 가 합법 전이만 허용.

| 트리거 이벤트 | 액션 | 전이 (from → to) | 비고 |
|---|---|---|---|
| PI 발행 (E04) | `createPi` | `DRAFT` → `CONFIRMED` | 인보이스 메타 INSERT 후 DRAFT 행만 CONFIRMED 로 갱신 |
| PI 취소 | `cancelPi` | `CONFIRMED` → `DRAFT` | 이메일 미발송 시에만. pi_meta 클리어 함께 |
| STPO 발행 (E06/E07) | `issueProductionOrder` | `CONFIRMED` → `IN_PRODUCTION` | `production_order_lines.order_id` 로 sales_orders 룩업 |
| Booking 잡힘 (E11) | `createShipmentsFromProposals` | `IN_PRODUCTION` 또는 `CONFIRMED` → `READY_TO_SHIP` | shipment_lines INSERT 후 캐스케이드 |
| Shipment 완료 (E13) | `updateShipmentStatus(SHIPPED)` | `READY_TO_SHIP` → `PARTIALLY_SHIPPED` | 인보이스 발행 시 최종 SHIPPED 확정 |
| 인보이스 발행 (E14) | `issueCommercialInvoice` | `READY_TO_SHIP`/`PARTIALLY_SHIPPED` → `SHIPPED` 또는 잔여 시 `PARTIALLY_SHIPPED` | shipped_qty_m 누적 vs order_qty_m 비교 |
| Payment 수금 (E17) | `registerPayment` *(TODO)* | `SHIPPED` → `CLOSED` | 미구현. 향후 receivable PAID 처리 시 함께 추가 필요 |
| 오더 취소 | `cancelOrder` | `*` → `CANCELLED` (terminal) | soft-delete + status 동시 |
| Sub-line 분할 | `splitOrder` | 자식 새 행 status = 부모 status 상속 | DRAFT 새로 시작 금지 (PI 발행 행 분할 시 자식도 CONFIRMED) |

### 인라인 편집 FSM 가드

`updateOrder` 가 status 필드 변경 시 `assertAllowedTransition(from, to)` 호출. 허용 전이:

```
DRAFT          → CONFIRMED, CANCELLED
CONFIRMED      → IN_PRODUCTION, DRAFT(취소), CANCELLED
IN_PRODUCTION  → READY_TO_SHIP, CANCELLED
READY_TO_SHIP  → PARTIALLY_SHIPPED, SHIPPED, CANCELLED
PARTIALLY_SHIPPED → SHIPPED, CLOSED
SHIPPED        → CLOSED
CLOSED, CANCELLED → ∅ (terminal)
```

위반 시 `Error('INVALID_STATUS_TRANSITION: from → to')` throw.

### 상태 라벨 (i18n_terms)

`common_status.*` + `weekly.status_*` 네임스페이스. 4언어 (ko/en/vi/zh_cn).
- DRAFT = "PO 접수" / "Received" / "Đã nhận PO" / "收单"
- CLOSED = "정산 완료" / "Settled" / "Đã thanh toán" / "已结算"
- 나머지: 확정/생산 중/출하 대기/부분 출하/출하 완료/취소 (D04 §🆕 2026-05 F항 표 참조)

---

## 10. 이 문서의 출처

| 프로세스 경로 | 근거 S문서 |
|------------|---------|
| Coach 경로 | S02 §2, S03 §2, S04 §1.2/§3, S05 §1.2 |
| MK 경로 | S02 §3, S03 §1, S04 §1.1, S05 §1.1 |
| VN 출하 | S04 §1.2, VNS-001(cross-ref), VNS-006(허브) |
| 국내 출하 | S04 §6, S08 §7(시몬느/풍국) |
| 전사지 | S03 §3, VNP-005, VND-001~003 |
| 개발 | S06 §1(MK/Coach), §2(테스트), §3(NC) |
| 브랜드 분기 | S02 전체(브랜드별 차이), S04(출하 차이), S05(B&S 차이) |
| 담당자 | S07 전체 |
