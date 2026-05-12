# D03: 역할 × 기능 매트릭스

> **목적**: 모든 사용자 역할을 정의하고, 각 역할이 보는 것/입력하는 것/승인하는 것을 명시한다.
> **원칙**: D02의 모든 프로세스 단계에 최소 1개 역할이 배정되어야 한다. 배정 안 된 단계 = 설계 누락.
> **역검증 기준**: (1) D02 전 단계 역할 배정 확인, (2) D01 전 엔티티 CRUD 배정 확인.

---

## 1. 역할 정의

### 1.1 역할 목록

S07에서 확인된 실제 담당자를 기반으로, **개인이 아닌 역할(Role)**로 추상화한다. 담당자가 바뀌어도 역할은 유지.

| Role ID | 역할명 | 현재 담당자 | 위치 | 핵심 책임 |
|---------|--------|-----------|------|---------|
| **R01** | MK 오더 매니저 | Stanley, Eddy | KR | MK PO 수신 → 정규화 → 위클리 → STPO |
| **R02** | Coach 오더 매니저 | Darlene, Rowan | KR | Coach/KS RMPO → 위클리 → STPO |
| **R03** | KR 개발 매니저 | James, Kelly | KR | MK 컬러 개발, FDS, STD list |
| **R04** | KR 전사지 매니저 | Erica | KR | 전사지 발주/인보이스, 필름 관리 |
| **R05** | KR 출고 매니저 | (미특정) | KR | KR 출하, 인보이스(K/G코드), B&S |
| **R06** | KR 경리 매니저 | (미특정) | KR | 물품대, 결제추적, 세무 |
| **R07** | VN Sales 매니저 | Julia | VN | VN 출하 전체, 부킹, 인보이스(V코드) |
| **R08** | VN Sales 보조 | Jessica, Mary | VN | 월간 보고(Jessica), 결제 보고(Mary) |
| **R09** | VN PDT 테스트 | Henry | VN | 테스트(Coach/MK/KS), NC recap, 아이템 스펙 |
| **R10** | VN PDT MK전담 | Jamie | VN | MK PO Detail, 필름 관리, 벌크 제출, 리컬러, MK 재고 |
| **R11** | VN PDT 품질 | Selena | VN | 검사 daily, NC출하전, TC수량, PDT Following, Backing, DTP추적, 월간계획 |
| **R12** | VN PDT STD보관 | Luffy | VN | STD 실물 보관 관리 |
| **R13** | VN Design DTP | Nhiem, Sona, Marvin, Tiana, Victor, Minh | VN | 잉크 관리, DTP 벌크, Debit Note, 폐기물 |
| **R14** | VN Dev 컬러 | Jasmine, Sam, Bella | VN | Coach/KS 컬러 승인, STD 입력, 개발차트, 샘플 |
| **R15** | VN Finance | Eric | VN | VN B&S, MISA 회계 |
| **R16** | CEO | Michael Chang | KR | 대시보드, B&S 결재, 마진 확인 |
| **R17** | MK NY 바이어 | Christii, Skylar, Tiffany 등 | 외부 | 개발 요청, 컬러 승인, STD 코멘트 (외부 포털) |
| **R18** | FULIN 공장 | Jay, Ricky, Patrick, John | 외부 | L/DIP, 리컬러 판단, 패킹, 인보이스 수신 (외부 포털) |

### 1.2 역할 분류

| 분류 | Role | 특징 |
|------|------|------|
| **내부 KR** | R01~R06, R16 | 한국 사무실. KRW+USD 이중 통화. 위클리 중심 |
| **내부 VN** | R07~R15 | 베트남 사무실+FULIN. USD+VND. **영문 인터페이스 + KR/VN 동시** |
| **외부** | R17, R18 | MK NY, FULIN. **제한된 포털 접근** (자기 데이터만) |

---

## 2. 역할 × D02 프로세스 매핑

### 2.1 메인 이벤트 체인 (E01~E18)

| 이벤트 | 설명 | 주 역할 | 보조/확인 | D01 엔티티 |
|--------|------|---------|---------|-----------|
| **E01** PO 수신 | SP PO 접수 | R01(MK) / R02(Coach) | | |
| **E02** Description 매핑 | PO→내부 아이템 매핑 | **R01** (MK만) | R03(기준 설정) | ItemAlias |
| **E03** 위클리 입력 | SalesOrder 생성 | R01 / R02 | | **SalesOrder** |
| **E04** PI 발행 | Proforma Invoice | R01 / R02 | | SalesOrder.pi_issued |
| **E05** 공장 배정 | 생산 공장 결정 | R01 / R02 | | SalesOrder.factory_id |
| **E06** STPO 발행 | 공장 발주서 | R01 / R02 | R10(VN Jamie 전달) | **ProductionOrder** |
| **E07** 전사지 발주 | PP Film 발주 | **R04** (Erica) | R10(Jamie 수신) | **FilmOrder** |
| **E08** 생산 시작 | 공장 생산 착수 | **R18** (FULIN) / KR공장 | R10(VN 모니터링) | ProductionOrder→IN_PRODUCTION |
| **E09** 생산 완료 | 생산 완료 보고 | **R18** / KR공장 | R10/R11 | ProductionOrder→COMPLETED |
| **E10** QC 통과 | 테스트/검사 | **R09**(Henry 테스트) / **R11**(Selena 검사) | R18(FULIN 자체) | **TestResult**, **Inspection** |
| **E11** 부킹 요청 | 선박/항공 부킹 | **R07** (Julia) | | **Shipment**(BOOKING_REQUESTED) |
| **E12** 패킹 완료 | FULIN 패킹 | **R18** (Patrick) | R07/R11 | Shipment→PACKED |
| **E13** 출하 | 물리적 출하 | **R07**(VN) / **R05**(KR) | | Shipment→SHIPPED |
| **E14** 인보이스 발행 | 인보이스 생성 | **R07**(VN V코드) / **R05**(KR K/G코드) | | **Invoice** |
| **E15** B&S 생성 | 매입매출 보고 | **R15**(VN Eric) / **R05**(KR) | R06(경리 검증) | **BuyingSelling** |
| **E16** 매출채권 등록 | 물품대 등록 | **R06**(KR 경리) / **R15**(VN) | | **Receivable** |
| **E17** 입금 확인 | 결제 수령 | **R06** / **R08**(Mary) | | **Payment** |
| **E18** 오더 마감 | SalesOrder 종결 | R01 / R02 | R06(정산 확인) | SalesOrder→CLOSED |

### 2.2 NC 분기 (E10a~E10d)

| 이벤트 | 주 역할 | 보조 | D01 엔티티 |
|--------|---------|------|-----------|
| E10a NC 발견 | **R11**(Selena, 출하전) / **R09**(Henry, recap) | R18(FULIN 검수) | **NonConformance** |
| E10b CPS 결정 | R11 / R09 | R01/R02(오더팀 확인) | NC.cps_qty |
| E10c CPS 출고 | **R07**(VN) / **R05**(KR) | | Shipment(CPS_COMPENSATION) |
| E10d CPS 인보이스 | R07 / R05 | R15/R06 | Invoice, BuyingSelling |

### 2.3 ML 분기 (E19~E23)

| 이벤트 | 주 역할 | D01 엔티티 |
|--------|---------|-----------|
| E19 시즌 종료 | (시스템 자동) | |
| E20 재고 실사 | **R10**(Jamie, FULIN) + KR 공장 | **MLInventory** |
| E21 ML 확정 | R10 | MLInventory.status |
| E22 리컬러 판단 | **R18**(Ricky, FULIN) + R10 | MLInventory.recolor_possible |
| E23 리컬러 실행 | R10 + R18 | MLInventory→RECOLORED |

### 2.4 개발 프로세스

| 단계 | MK 개발 역할 | Coach 개발 역할 | D01 엔티티 |
|------|------------|---------------|-----------|
| 개발 요청 | R17(MK NY Christii) | Coach NY (외부) | |
| 트라이얼 제작 | **R03**(James/Kelly) | **R14**(Sam/Jasmine) | **ColorTrial** |
| L/DIP 제작 | — | **R18**(Jay, FULIN) | ColorTrial |
| 코멘트/승인 | **R17**(Tiffany 등) | Coach NY + R18(Jay) | ColorTrial.status |
| STD 등록 | **R03**(STD list) | **R14**(STD Card) | ColorVariant |
| FDS 생성 | **R03**(James) | — | **FabricDetailSheet** |
| 벌크 제출 | **R10**(Jamie) | — | **BulkSubmission** |
| STD 보관 | — | **R12**(Luffy) | |

---

## 3. 역할 × D01 엔티티 CRUD 매트릭스

C=Create, R=Read, U=Update, D=Delete(또는 Archive)

### 3.1 Master Data 엔티티

| 엔티티 | R01 MK오더 | R02 Coach오더 | R03 KR개발 | R04 전사지 | R05 출고 | R06 경리 | R07 VN Sales | R09 VN테스트 | R10 VN MK | R11 VN품질 | R14 VN Dev | R15 VN재무 | R16 CEO | R18 FULIN |
|--------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Item** | R | R | **CRU** | R | R | R | R | **R** | R | R | R | R | R | R |
| **ItemAlias** | **RU** | R | **CRU** | R | R | R | R | R | R | R | R | R | | R |
| **ColorVariant** | R | R | **CRU** | R | R | R | R | R | R | R | **CRU** | R | | R |
| **BusinessPartner** | R | R | R | R | R | **CRU** | R | R | R | R | R | R | R | |
| **PriceList/Item** | R | R | **CU** | R | R | **CRU** | R | R | R | R | R | R | **R** | |
| **ShippingSchedule** | R | R | | | R | | **CRU** | | | | | | R | |

### 3.2 Transaction 엔티티

| 엔티티 | R01 MK오더 | R02 Coach오더 | R05 출고 | R06 경리 | R07 VN Sales | R10 VN MK | R11 VN품질 | R15 VN재무 | R16 CEO |
|--------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **SalesOrder** | **CRUD** | **CRUD** | RU | R | R | R | R | R | **R** |
| **ProductionOrder** | **CRU** | **CRU** | R | R | R | **RU** | R | R | R |
| **ProductionLot** | R | R | R | R | R | **CRU** | R | R | |
| **FilmOrder** | R | R | R | R | R | **RU** | R | R | |
| **Shipment** | R | R | **CRU** | R | **CRU** | R | R | R | R |
| **Invoice** | R | R | **CRU** | **RU** | **CRU** | R | R | **RU** | **R** |
| **BuyingSelling** | R | R | **CRU** | **RU** | R | R | R | **CRU** | **R** |
| **Receivable** | R | R | R | **CRU** | R | R | R | **CRU** | R |
| **Payment** | R | R | R | **CRU** | R | R | R | **CRU** | R |

### 3.3 Development / Quality 엔티티

| 엔티티 | R03 KR개발 | R09 VN테스트 | R10 VN MK | R11 VN품질 | R14 VN Dev | R17 MK NY | R18 FULIN |
|--------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **ColorTrial** | **CRU** | R | R | R | **CRU** | **RU** | **RU** |
| **BulkSubmission** | R | R | **CRU** | R | R | **RU** | |
| **FDS** | **CRU** | R | R | R | R | R | |
| **SampleOrder** | R | R | R | R | **CRU** | | |
| **TestResult** | R | **CRU** | R | R | R | R | **CRU** |
| **NonConformance** | R | **CRU** | R | **CRU** | R | | R |
| **Inspection** | R | R | R | **CRU** | R | | **CRU** |
| **MLInventory** | R | R | **CRU** | R | R | | **RU** |

---

## 4. 역할별 메인 화면 시나리오

각 역할이 ERP에 로그인했을 때 보는 메인 대시보드.

### R01: MK 오더 매니저 (Stanley/Eddy)

```
┌─────────────────────────────────────────────────────┐
│  📋 오늘의 할 일                                      │
│  ├── 미처리 PO: 3건 (신규 이메일 PO)                   │
│  ├── PI 미발행: 5건 (3일 초과 경고 🔴)                  │
│  └── 공장 Allocation 미발송: 2건                       │
├─────────────────────────────────────────────────────┤
│  📊 MK 위클리 현황                                     │
│  ├── 총 오더: 1,284건 | Open: 342건                    │
│  ├── 금월 출고 예정: 87건                               │
│  └── Description 미매핑 PO: 1건 (경고 🔴)               │
├─────────────────────────────────────────────────────┤
│  🏭 공장별 현황                                        │
│  ├── 유성(W): 진행 45건 | 완료 12건                     │
│  ├── 씨원(M): 진행 38건 | 완료 8건                      │
│  └── 씨앤에스(S): 진행 22건 | 완료 5건                   │
├─────────────────────────────────────────────────────┤
│  ⚠️ 알림                                              │
│  ├── 납기 D-3 이내: 8건                                │
│  ├── 수량 변동 이력: 2건 (오늘 변경)                     │
│  └── NC 미처리: 1건                                    │
└─────────────────────────────────────────────────────┘
```

### R02: Coach 오더 매니저 (Darlene/Rowan)

```
┌─────────────────────────────────────────────────────┐
│  📋 오늘의 할 일                                      │
│  ├── RMS 신규 RMPO: 2건 (다운로드 필요)                │
│  ├── PI 미발행: 3건                                    │
│  └── Allocation 메일 발송 준비: 퇴근 전                 │
├─────────────────────────────────────────────────────┤
│  📊 Coach + KS 위클리 현황                             │
│  ├── Coach 총 오더: 616건 | 총 수량: 283,856m          │
│  ├── KS: 21건 | 2,255m (0.8%)                         │
│  ├── Blanket/MTO 비율: 62%/38%                        │
│  └── ML 사용 건: 15건                                  │
├─────────────────────────────────────────────────────┤
│  🇻🇳 FULIN 현황                                       │
│  ├── 생산 진행: 89건                                   │
│  ├── 패킹 완료: 23건                                   │
│  └── TC 미입력: 4건 (경고)                              │
└─────────────────────────────────────────────────────┘
```

### R07: VN Sales 매니저 (Julia)

```
┌─────────────────────────────────────────────────────┐
│  📋 Today's Tasks                                     │
│  ├── Booking requests to send: 4                      │
│  ├── Cut-off approaching (D-1): 3 shipments           │
│  └── Invoices to issue: 6                             │
├─────────────────────────────────────────────────────┤
│  🚢 Shipment Pipeline                                 │
│  ├── Booking requested: 12                            │
│  ├── Packed (ready): 8                                │
│  ├── Shipped (in transit): 23                         │
│  └── Delivered: 156 (this month)                      │
├─────────────────────────────────────────────────────┤
│  📦 By Brand                                          │
│  ├── Coach: 45 shipments | 213,524m                   │
│  ├── MK: 18 shipments | 72,378m                       │
│  └── KS: 2 shipments | 2,255m                         │
├─────────────────────────────────────────────────────┤
│  ⚠️ Alerts                                            │
│  ├── NC before shipment: 2 (Selena flagged)           │
│  ├── GW/CBM mismatch: 1                               │
│  └── Vessel schedule change: FV/MP APR-W3             │
└─────────────────────────────────────────────────────┘
```

### R11: VN PDT 품질 매니저 (Selena)

```
┌─────────────────────────────────────────────────────┐
│  📋 Today's Tasks                                     │
│  ├── Daily inspection update (from FULIN): pending     │
│  ├── NC before shipment review: 3                     │
│  ├── TC qty update: 5 invoices                        │
│  └── PDT Following update: 12 items                   │
├─────────────────────────────────────────────────────┤
│  🔍 Inspection Status                                 │
│  ├── Total items in pipeline: 89                      │
│  ├── Passed: 72 | Failed: 5 | Pending: 12             │
│  └── NC rate this month: 5.6%                         │
├─────────────────────────────────────────────────────┤
│  📊 Backing Stock (FULIN)                             │
│  ├── Low stock items: 3 (reorder needed)              │
│  ├── Current production: 5 lots                       │
│  └── Next LOT arriving: Mar 25                        │
└─────────────────────────────────────────────────────┘
```

### R16: CEO (Michael Chang)

```
┌─────────────────────────────────────────────────────┐
│  💰 이번 달 수익 현황                                   │
│  ├── 총 매출: $1,234,567                               │
│  ├── 총 매입: ₩987,654,321 (환산 $742,345)             │
│  ├── 마진: $492,222 (마진율 39.9%)                      │
│  └── 전월 대비: +5.2% ▲                                │
├─────────────────────────────────────────────────────┤
│  📊 브랜드별 마진                                       │
│  ├── Coach: $312K (마진율 41%) ▲                        │
│  ├── MK: $165K (마진율 38%) ▼                           │
│  └── KS: $15K (마진율 42%) →                            │
├─────────────────────────────────────────────────────┤
│  ⚠️ 주의 사항                                          │
│  ├── 미수금 60일 초과: 3건 ($45,678)                    │
│  ├── ML 재고: 12,345m (₩23,456,000 추정)               │
│  ├── NC 미해결: 5건                                     │
│  └── 환율 변동: ₩1,332/$ (전월 ₩1,345)                 │
├─────────────────────────────────────────────────────┤
│  📋 결재 대기                                           │
│  ├── B&S 승인: 2건                                     │
│  └── STPO 승인: 1건 (대형)                              │
└─────────────────────────────────────────────────────┘
```

---

## 5. 권한 매트릭스

### 5.1 엔티티별 접근 범위 (Row-Level Security)

| 역할 | 접근 가능 데이터 범위 |
|------|-------------------|
| R01 (MK 오더) | brand = MK인 SalesOrder/Shipment/Invoice만 |
| R02 (Coach 오더) | brand IN (COACH, KS)인 데이터만 |
| R07 (VN Sales) | shipment_type IN (VN_EXPORT, VN_SAMPLE)인 데이터만 |
| R09~R11 (VN PDT) | VN 관련 모든 브랜드 (생산/품질은 브랜드 무관) |
| R15 (VN Finance) | VN entity의 B&S/Receivable만 |
| R16 (CEO) | **전체** (모든 엔티티, 모든 브랜드, 모든 지역) |
| R17 (MK NY) | 자기가 요청한 ColorTrial + 자기 브랜드 BulkSubmission만 |
| R18 (FULIN) | 자기 공장 ProductionOrder + Inspection + TestResult만 |

### 5.2 필드 가시성 (Column-Level)

| 필드 카테고리 | 볼 수 있는 역할 | 숨겨지는 역할 |
|-------------|-------------|-------------|
| **Selling Price** | R01, R02, R05, R06, R15, R16 | R08~R14, R18 (공장/PDT는 판매가 비공개) |
| **Buying Price** | R01, R02, R05, R06, R15, R16 | R07~R14 (VN Sales/PDT는 매입가 비공개) |
| **Margin** | **R16 only** (CEO) | 나머지 전원 |
| **Bank Account** | R06, R16 | 나머지 전원 |
| **SP Contact** | R01, R02, R07 | R09~R14 (PDT/Design은 SP 연락처 불필요) |

### 5.3 기능 권한

| 기능 | 실행 가능 역할 | 승인 필요 역할 |
|------|-------------|-------------|
| SalesOrder 생성 | R01, R02 | |
| SalesOrder 수량 변경 | R01, R02 | |
| SalesOrder 취소 | R01, R02 | **R16 승인** (대형 건) |
| STPO 발행 | R01, R02 | |
| Invoice 발행 | R05, R07 | |
| B&S 확정 | R05, R15 | **R16 결재** |
| Price 변경 | R03, R06 | **R16 승인** |
| NC 등록 | R09, R11 | |
| CPS 출고 | R05, R07 | R01/R02 확인 |
| ML 확정 | R10 | |
| 리컬러 실행 | R10 + R18 | |
| 마스터 데이터 변경 | R03(Item), R06(BP/Price) | |

---

## 6. 언어/UI 설정

| 역할 그룹 | UI 언어 | 통화 표시 | 시간대 |
|---------|--------|---------|--------|
| KR 내부 (R01~R06, R16) | **한국어** | KRW + USD | KST (UTC+9) |
| VN 내부 (R07~R15) | **영어** (INT-002 #17) | USD | ICT (UTC+7) |
| MK NY (R17) | 영어 | USD | EST (UTC-5) |
| FULIN (R18) | 영어 / 베트남어 | USD / VND | ICT (UTC+7) |

---

## 7. 알림/자동화 매핑

| 알림 유형 | 수신 역할 | 트리거 | 채널 |
|---------|---------|--------|------|
| PI 3일 초과 미발행 | R01, R02 | SalesOrder 생성 후 3일 경과, pi_issued=false | ERP 내 + 이메일 |
| 납기 D-3 알림 | R01, R02, R07 | confirmed_xmill - 3일 | ERP + Google Calendar |
| Cutoff D-1 알림 | R07 | ShippingSchedule.cutoff_day - 1일 | ERP 내 |
| NC 발생 | R01/R02(해당 브랜드), R09, R11 | NonConformance CREATE | ERP + 이메일 |
| 잉크 부족 | R13 | InkInventory.quantity < threshold | ERP + **카카오톡** (INT-002 #16) |
| Backing 재고 부족 | R11 | Backing stock < threshold | ERP 내 |
| ML 확정 | R01, R02, R10, R16 | MLInventory CREATE | ERP 내 |
| 미수금 60일 초과 | R06, R16 | Receivable.due_date + 60 < today | ERP + CEO 대시보드 |
| B&S 결재 요청 | R16 | BuyingSelling CREATE | ERP 내 |
| Description 미매핑 PO | R01 | E02에서 ItemAlias 매핑 실패 | ERP 내 (경고) |

---

## 8. 역검증

### 8.1 D02 전 이벤트에 역할 배정 확인

| D02 이벤트 | 배정 역할 | 검증 |
|-----------|---------|------|
| E01 PO 수신 | R01, R02 | ✅ |
| E02 Description 매핑 | R01 (→R03 기준) | ✅ |
| E03 위클리 입력 | R01, R02 | ✅ |
| E04 PI 발행 | R01, R02 | ✅ |
| E05 공장 배정 | R01, R02 | ✅ |
| E06 STPO 발행 | R01, R02 → R10 전달 | ✅ |
| E07 전사지 발주 | R04 → R10 수신 | ✅ |
| E08 생산 시작 | R18(FULIN)/KR공장 | ✅ |
| E09 생산 완료 | R18/KR공장 → R10 모니터 | ✅ |
| E10 QC 통과 | R09(테스트), R11(검사) | ✅ |
| E10a NC 발견 | R11(출하전), R09(recap) | ✅ |
| E10b CPS 결정 | R11/R09 | ✅ |
| E10c CPS 출고 | R05/R07 | ✅ |
| E10d CPS 인보이스 | R05/R07 → R06/R15 | ✅ |
| E11 부킹 | R07 | ✅ |
| E12 패킹 | R18(Patrick) | ✅ |
| E13 출하 | R07(VN)/R05(KR) | ✅ |
| E14 인보이스 | R07/R05 | ✅ |
| E15 B&S | R15(VN)/R05(KR) → R16 결재 | ✅ |
| E16 매출채권 | R06/R15 | ✅ |
| E17 입금 | R06/R08(Mary) | ✅ |
| E18 오더 마감 | R01/R02 + R06 확인 | ✅ |
| E19~E23 ML | R10 + R18(리컬러) | ✅ |
| 개발(MK) | R03 + R17(MK NY) | ✅ |
| 개발(Coach) | R14 + R18(Jay) | ✅ |

**전 이벤트 역할 배정 완료.** 누락 없음.

### 8.2 D01 엔티티 CRUD 배정 확인

| D01 엔티티 | C(생성) 역할 | R(조회) 역할 | U(수정) 역할 | 검증 |
|-----------|------------|------------|------------|------|
| Item | R03 | 전체 | R03 | ✅ |
| ItemAlias | R03 | 전체 | R01, R03 | ✅ |
| ColorVariant | R03, R14 | 전체 | R03, R14 | ✅ |
| BusinessPartner | R06 | 전체 | R06 | ✅ |
| PriceList/Item | R03, R06 | 전체 | R03, R06 | ✅ |
| ShippingSchedule | R07 | R01~R07, R16 | R07 | ✅ |
| SalesOrder | R01, R02 | 전체 | R01, R02, R05 | ✅ |
| ProductionOrder | R01, R02 | 전체 | R01, R02, R10 | ✅ |
| ProductionLot | R10 | R01~R10 | R10 | ✅ |
| FilmOrder | R04 | 전체 | R04, R10 | ✅ |
| InkInventory | R13 | R13 | R13 | ✅ |
| MLInventory | R10 | R01, R02, R10, R16 | R10, R18 | ✅ |
| Shipment | R05, R07 | 전체 | R05, R07 | ✅ |
| Invoice | R05, R07 | 전체 | R05, R06, R07, R15 | ✅ |
| BuyingSelling | R05, R15 | 전체 | R05, R06, R15 | ✅ |
| Receivable | R06, R15 | R06, R15, R16 | R06, R15 | ✅ |
| Payment | R06, R15 | R06, R15, R16 | R06, R15 | ✅ |
| DebitNote | R13 | R06, R13, R15, R16 | R13, R15 | ✅ |
| ColorTrial | R03, R14 | 전체 | R03, R14, R17, R18 | ✅ |
| BulkSubmission | R10 | R03, R10, R17 | R10, R17 | ✅ |
| FDS | R03 | 전체 | R03 | ✅ |
| SampleOrder | R14 | R02, R03, R14 | R14 | ✅ |
| TestResult | R09, R18 | 전체 | R09, R18 | ✅ |
| NonConformance | R09, R11 | 전체 | R09, R11 | ✅ |
| Inspection | R11, R18 | R07~R11, R18 | R11, R18 | ✅ |

**전 엔티티 CRUD 배정 완료.** 누락 없음.

---

## 9. 이 문서의 출처

| 영역 | 근거 |
|------|------|
| 역할 정의 | S07 전체 (KR 8명 + VN 14명 + MK NY + FULIN) |
| 이벤트×역할 | D02 전체 × S07 |
| CRUD 매트릭스 | D01 엔티티 × D02 프로세스 × S07 역할 |
| 화면 시나리오 | S02(오더팀 소요시간/할일), S05(CEO B&S), INT-001(CEO원칙 "돈 남는지만") |
| 권한 | INT-002(VN 영어 UI), 비즈니스 민감도 (가격=제한, 마진=CEO only) |
| 알림 | INT-003(PI 3일), INT-005(납기 D-2~3), INT-002(카카오톡), INT-003(미수금) |

---

## 🆕 결재 권한 (D11 반영)

> **상세**: [D11__approval-system.md](D11__approval-system.md) §6

신규 액션:
- `approvals.submit` — 모든 역할
- `approvals.decide` — 자기에게 라우팅된 step만
- `approvals.withdraw` — 자기 기안만
- `approvals.delegate` — 자기 위임만
- `approval_lines.manage_personal` — 본인 PERSONAL 라인
- `approval_lines.manage_global` — admin 전용
- `user_signatures.manage` — 본인만
- `org_chart.read` — 모든 역할 (결재자 검색용)

알림 §7 갱신: 결재 도착(인앱+이메일+카카오톡), 결재 승인/반려/완료(인앱), D+1 미처리(인앱+이메일).

UX 정책: **시스템이 자동 적용하는 결재선 없음**. 기안 시 조직도에서 자유 선택, 자주 쓰면 본인 프리셋으로 저장. admin은 GLOBAL 프리셋(참고용)만 등록 가능 — 자동 적용 X.
