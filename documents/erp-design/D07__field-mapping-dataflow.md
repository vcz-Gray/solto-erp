# D07: 위클리 필드 매핑 + 데이터 흐름도

> **목적**: 현재 위클리 엑셀의 각 컬럼이 ERP DB의 어떤 필드에 매핑되는지, 그리고 PO→위클리→PI→출하→인보이스→B&S→물품대 순서로 데이터가 어떻게 흘러가는지를 정의한다.
> **용도**: 화면 설계의 기초 자료. 개발자가 이 문서를 보고 화면 필드를 배치한다.
> **근거**: MKO-001(MK 위클리 32컬), COO-001(Coach 위클리 34컬), SHP-003(B&S 매핑), MKO-005(PI 구조)

---

## 1. MK 위클리 컬럼 ↔ DB 매핑

### 1.1 전체 매핑 (32컬럼)

```
MK 위클리 (엑셀)                          ERP DB
═══════════════                          ══════
```

| # | 위클리 컬럼 | DB 테이블.필드 | 비고 |
|---|-----------|-------------|------|
| 0 | **TYPE** | sales_orders.**type** | HB/FW (핸드백/풋웨어) — division(사업부)과 별개 차원 |
| 1 | **FACTORY NAME** | → business_partners.**bp_id** (조회) | SP명 → BP 마스터에서 ID 조회 |
| 2 | **PO#** | sales_orders.**po_number** | SP 발행 PO번호 그대로 저장 |
| 3 | **MK ARTICLE NAME** | → items.**item_id** (ItemAlias로 매핑) | 🔴 **정규화 핵심** — alias 매칭 |
| 4 | **MATERIAL COLOR** | → color_variants.**color_id** (매핑) | 컬러명 → 컬러 마스터 조회 |
| 5 | **Q'ty** | sales_orders.**order_qty_m** | |
| 6 | **Actual ship Q'ty** | shipment_lines.**qty_m** | 출하 시 shipment_lines에 기록 |
| 7 | **Open Q'ty** | sales_orders.**open_qty_m** | = order_qty - shipped_qty (자동 계산) |
| 8 | **UNIT OF MEASURE** | sales_orders.**unit** | M (고정) |
| 9 | **PO ISSUED DATE** | sales_orders.**order_date** | |
| 10 | **업체 납기** | sales_orders.**sp_request_date** | |
| 11 | **공장 납기** | sales_orders.**confirmed_xmill** | |
| 12 | **SUPPLIER ACTUAL ETD** | shipments.**actual_ship_date** | 출하 확정 시 기록 |
| 13 | **IVOICE#** | invoices.**invoice_number** | 인보이스 발행 시 자동 채번 |
| 14 | **PI 발송여부** | sales_orders.**pi_issued** | O → true |
| 15 | **PAYMENT TERMS** | → business_partners.**payment_terms** | SP 마스터에서 자동 조회 |
| 16 | **(Selling) Unit Price** | sales_orders.**selling_price** | |
| 17 | **(Selling) Total** | = selling_price × order_qty_m | 자동 계산 |
| 18 | **(Buying) Unit Price** | sales_orders.**buying_price** | |
| 19 | **(Buying) Total** | = buying_price × order_qty_m | 자동 계산 |
| 20 | **SHIP TO DESTINATION** | sales_orders.**ship_to_destination** | |
| 21 | **SHIP TO METHOD** | sales_orders.**ship_mode** | SEA/AIR/COURIER |
| 22 | **COMMENTS** | → order_events.**delta_detail** | 날짜별 변동이력 → 이벤트로 분리 |
| 23 | **DIVISION** | sales_orders.**division** | OUTLET/MAINLINE/CUTUP |
| 24 | **ETD** | shipments.**etd** | 출하 예정일 |
| 25 | **바잉엔 셀링 여부** | buying_selling (존재 여부) | O = B&S 생성 완료 |
| 26 | **DEVELOPMENT STATUS** | sales_orders.**development_status** | |
| 27 | **PHYSICAL TEST RESULT** | → test_results.**overall_result** | 테스트 테이블에서 조회 |
| 28 | **PHYSICAL TEST DATE** | → test_results.**issue_date** | |
| 29 | **CHEMICAL SUBMIT DATE** | → test_results.**request_date** | (category=CHEMICAL) |
| 30 | **CHEMICAL TEST RESULT** | → test_results.**overall_result** | (category=CHEMICAL) |
| 31 | **CHEMICAL TEST DATE** | → test_results.**issue_date** | (category=CHEMICAL) |

### 1.2 매핑 유형 분류

```
[직접 저장] 16개 ──→ sales_orders 테이블에 그대로 저장
             │      po_number, order_qty_m, selling_price, buying_price,
             │      order_date, sp_request_date, confirmed_xmill,
             │      ship_to_destination, ship_mode, division, pi_issued,
             │      development_status, unit, plan_month, season, ...
             │
[마스터 조회] 4개 ──→ 마스터 테이블에서 ID 조회 후 FK 저장
             │      FACTORY NAME → business_partners.bp_id
             │      MK ARTICLE NAME → items.item_id (via item_aliases)
             │      MATERIAL COLOR → color_variants.color_id
             │      PAYMENT TERMS → business_partners.payment_terms
             │
[자동 계산] 4개 ──→ 입력값 기반 시스템 자동 계산
             │      Open Q'ty = order_qty - shipped_qty
             │      Selling Total = selling_price × qty
             │      Buying Total = buying_price × qty
             │      Margin = selling - buying × exchange_rate
             │
[다른 테이블] 8개 ──→ 출하/인보이스/테스트/B&S 테이블에 저장
                     Actual ship Q'ty → shipment_lines
                     SUPPLIER ACTUAL ETD → shipments
                     IVOICE# → invoices
                     ETD → shipments
                     바잉엔셀링 여부 → buying_selling
                     PHYSICAL/CHEMICAL TEST → test_results
                     COMMENTS → order_events
```

---

## 2. Coach 위클리 컬럼 ↔ DB 매핑

### 2.1 전체 매핑 (34컬럼)

| # | 위클리 컬럼 | DB 테이블.필드 | MK 위클리와 차이 |
|---|-----------|-------------|--------------|
| 0 | **FG vendor** | → business_partners.**bp_id** | MK: FACTORY NAME |
| 1 | **PO number** | sales_orders.**po_number** | |
| 2 | **ML** | sales_orders.**ml_flag** + ml_inventory | 🟢 **Coach에만 있음** |
| 3 | **Order Date** | sales_orders.**order_date** | |
| 4 | **confirmed x-mill** | sales_orders.**confirmed_xmill** | |
| 5 | **Actual ship date** | shipments.**actual_ship_date** | |
| 6 | **Order Q'ty** | sales_orders.**order_qty_m** | |
| 7 | **Actual Shipped Q'ty** | shipment_lines.**qty_m** | |
| 8 | **Open Q'ty** | sales_orders.**open_qty_m** | 자동 계산 |
| 9 | **Unit** | sales_orders.**unit** | |
| 10 | **LT** | sales_orders.**lead_time_weeks** | 🟢 **Coach에만 있음** |
| 11 | **CM#** | → items.**item_id** (alias_type=CM_NUMBER) | 🟢 T-코드로 직접 매핑 (정규화 불필요) |
| 12 | **Color** | → color_variants.**color_id** (coach_p_code로 매핑) | P코드 포함 |
| 13 | **Description** | → item_aliases.**alias_name** | 참고용 (CM#가 주식별자) |
| 14 | **Invoice#** | invoices.**invoice_number** | |
| 15 | **Factory Price** | sales_orders.**factory_price** | 🟢 **Coach에만 있음** (5단 가격) |
| 16 | **Base Price** | sales_orders.**selling_price** | |
| 17 | **Tooling cost** | (별도 필드) | 🟢 **Coach에만 있음** |
| 18 | **Surcharge** | (별도 필드) | 🟢 **Coach에만 있음** |
| 19 | **Final Price** | = Base + Tooling + Surcharge | 자동 계산 |
| 20 | **Total Order Value** | = Final Price × qty | 자동 계산 |
| 21 | **Ship mode** | sales_orders.**ship_mode** | |
| 22 | **Plan month** | sales_orders.**plan_month** | 🟢 **Coach에만 있음** |
| 23 | **Month plan details** | (plan_month 상세) | |
| 24 | **Intro & Blanket** | sales_orders.**intro_blanket** | 🟢 **Coach에만 있음** |
| 25 | **Item Code** | sales_orders.**item_code** | 🟢 SP 아이템코드 (FABCOH 등) |
| 26 | **Order Priority** | sales_orders.**order_priority** | |
| 27 | **SP Request** | sales_orders.**sp_request_date** | |
| 28 | **Remarks** | → order_events.**delta_detail** | |
| 29 | **TC#** | sales_orders.**tc_number** | 🟢 **Coach에만 있음** |
| 30 | **STPO** | sales_orders.**stpo_number** | 🟢 **Coach에만 있음** |
| 31 | **PI** | sales_orders.**pi_issued** | ○ → true |

### 2.2 MK vs Coach 매핑 비교

| 데이터 | MK 위클리 | Coach 위클리 | ERP (통합) |
|--------|---------|-----------|----------|
| **제품 식별** | MK ARTICLE NAME (텍스트) → AI 매칭 | CM# (T-코드) → 직접 매핑 | items.item_id (공통) |
| **컬러** | MATERIAL COLOR (텍스트) | Color + P코드 | color_variants.color_id (공통) |
| **가격** | Selling + Buying (2개) | Factory + Base + Tooling + Surcharge + Final (5개) | selling_price + buying_price + factory_price (공통) |
| **ML** | (없음) | ML 컬럼 | ml_flag + ml_inventory (공통) |
| **STPO** | (없음) | STPO 컬럼 | stpo_number (공통) |
| **TC** | (없음) | TC# 컬럼 | tc_number (공통) |
| **Plan** | (없음) | Plan month + Intro&Blanket | plan_month + intro_blanket (공통) |
| **테스트** | 6컬럼 (Physical/Chemical) | (없음 — VN에서 별도 관리) | test_results 테이블 (공통) |

→ **ERP에서는 하나의 sales_orders 테이블에 통합.** MK만/Coach만 있는 필드는 해당 브랜드에서만 값이 채워짐.

---

## 3. 문서별 데이터 흐름 (PO → PI → 출하 → 인보이스 → B&S → 물품대)

### 3.1 전체 흐름 개요

```mermaid
graph LR
    PO[SP PO 수신] --> |필드 추출| SO[위클리=SalesOrder]
    SO --> |자동생성| PI[PI 발행]
    SO --> |공장배정| STPO[STPO 발주]
    SO --> |출하확정| SH[Shipment 출하]
    SH --> |자동생성| INV[Invoice 인보이스]
    INV --> |자동생성| BS[B&S 보고서]
    BS --> |자동생성| RCV[물품대=Receivable]
    RCV --> |입금매칭| PAY[Payment 결제]
    
    style SO fill:#ff9,stroke:#333,stroke-width:3px
    style BS fill:#9f9,stroke:#333,stroke-width:2px
```

### 3.2 단계별 필드 흐름 상세

---

#### STEP 1: PO → 위클리(SalesOrder)

**"SP 주문서의 어떤 정보가 위클리의 어떤 칸으로 들어가나"**

```
┌── SP PO (원본) ──────────────────────────────────────────────┐
│                                                              │
│  PO Number: 1000095063MKTE B                                │
│  Item: MK SIG COATED TWILL SM (OUTLET BACKING)               │
│  Color: BROWN                                                │
│  Qty: 500m                                                   │
│  Unit Price: $10.20                                          │
│  Delivery: 2026-03-15                                        │
│  Ship to: BATAAN, PHILIPPINES                                │
│                                                              │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼  [정규화 + 매핑]
               │
┌── SalesOrder (DB) ───────────────────────────────────────────┐
│                                                              │
│  po_number ←──── "1000095063MKTE B"                          │
│  item_id ←────── AI 매칭: "COATED TWILL SM" → SOLTO-001     │
│  color_id ←───── "BROWN" → CLR-BROWN                        │
│  sp_id ←──────── "D'LUXE" → BP-DLUXE                        │
│  order_qty_m ←── 500                                         │
│  selling_price ←─ $10.20                                     │
│  buying_price ←── $7.25 (가격 마스터에서 자동 조회)            │
│  sp_request_date ← 2026-03-15                                │
│  ship_to_destination ← "BATAAN"                              │
│  ship_to_country ← "PH"                                     │
│  division ←────── "OUTLET" (PO에서 추출)                      │
│  brand ←─────────  "MK" (자동)                                │
│  factory_id ←──── (규칙: MK+KR → 유성/씨원/CNS 중 배정)      │
│  status ←──────── "CONFIRMED"                                │
│                                                              │
│  [자동 계산]                                                   │
│  selling_total = 500 × $10.20 = $5,100                       │
│  buying_total = 500 × $7.25 = $3,625                         │
│  margin = $5,100 - $3,625 = $1,475 (28.9%)                  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Coach는 더 간단합니다:**

```
Coach RMPO: CM# = T-79788-88, P-code = P15164
  → item_aliases에서 CM_NUMBER = "T-79788-88" → item_id 즉시 매핑
  → color_variants에서 coach_p_code = "P15164" → color_id 즉시 매핑
  → AI 매칭 불필요! (코드 기반 직접 조회)
```

---

#### STEP 2: 위클리(SalesOrder) → PI

**"위클리의 어떤 칸이 PI의 어떤 칸으로 넘어가나"**

```
┌── SalesOrder ──────────┐        ┌── PI (Proforma Invoice) ──────────────┐
│                        │        │                                        │
│  sp_id ────────────────┼───────→│  MESSRS: D'LUXE GROUP LIMITED          │
│  (→ BP.legal_name)     │        │  ATTN: Kroin, Peach (BP.contact_name)  │
│  po_number ────────────┼───────→│  YOUR PO NO: 1000095063MKTE B          │
│                        │        │  DATE: APR. 14th, 2025 (pi_issued_date)│
│                        │        │                                        │
│  factory_id ───────────┼───────→│  Location: Korea / Vietnam              │
│  (→ Factory.location)  │        │                                        │
│  item_id ──────────────┼───────→│  Description: MK SIG SM                │
│  (→ Item.common_name)  │        │  (또는 MK ARTICLE NAME alias)           │
│  color_id ─────────────┼───────→│  Color: BROWN                          │
│  order_qty_m ──────────┼───────→│  Qty: 500m                             │
│  selling_price ────────┼───────→│  Unit Price: $10.20                    │
│  (selling_total) ──────┼───────→│  Amount: $5,100.00                     │
│  confirmed_xmill ──────┼───────→│  X-MILL Date: 2026-03-15               │
│                        │        │                                        │
│                        │        │  TOTAL: 500m / $5,100.00               │
│                        │        │  PAYMENT: T/T 60 days after shipment   │
│                        │        │  (→ BP.payment_terms)                  │
└────────────────────────┘        └────────────────────────────────────────┘

[PI 자동 생성 규칙]
- 동일 SP의 미발행 오더를 묶어서 1개 PI 생성
- Korea / Vietnam 라인 혼재 가능 (MKO-005에서 확인)
- PI 상태: FIRM / TENTATIVE
- 발행 3일 이내 원칙 → 초과 시 알림
```

---

#### STEP 3: 위클리(SalesOrder) → STPO(공장 발주)

```
┌── SalesOrder ──────────┐        ┌── ProductionOrder (STPO) ─────────────┐
│                        │        │                                        │
│  factory_id ───────────┼───────→│  TO: ㈜유성 C&F (Factory.legal_name)    │
│  item_id ──────────────┼───────→│  ITEM: MK SIG SM (Item.common_name)    │
│  color_id ─────────────┼───────→│  COLOR: BROWN                          │
│  order_qty_m ──────────┼───────→│  QTY: 500m (→ STOCK + LOT 분리)       │
│  buying_price ─────────┼───────→│  UNIT PRICE: $7.25                     │
│  confirmed_xmill ──────┼───────→│  DELIVERY: 2026-03-15                  │
│                        │        │  PO NO: STPO-26-123 (자동 채번)         │
│                        │        │                                        │
│  [ML 체크]              │        │  STOCK (ML 우선 소진): 50m              │
│  ml_flag=true?          │        │  1차 LOT: 450m                         │
│  → ml_inventory 조회    │        │  (총 500m = 50m ML + 450m 신규)         │
│                        │        │                                        │
│                        │        │  REMARKS: 폭 139.5cm, 두께 1.15mm      │
│                        │        │  (→ Item.cutable_width, thickness)      │
│                        │        │  결재: 담당→과장→이사→이사              │
└────────────────────────┘        └────────────────────────────────────────┘
```

---

#### STEP 4: 위클리(SalesOrder) → 출하(Shipment) → 인보이스(Invoice)

```
┌── SalesOrder ──────────┐     ┌── Shipment ───────────────────────────────┐
│                        │     │                                            │
│  sp_id ────────────────┼────→│  SP: D'LUXE BATAAN (BP.legal_name)        │
│  ship_to_country ──────┼────→│  DESTINATION: PH → entity 자동결정:       │
│                        │     │    해외 → SOLTO INDUSTRIES (법인)           │
│                        │     │    국내 → 솔토인더스트리스 (개인)           │
│  ship_mode ────────────┼────→│  MODE: SEA                                │
│                        │     │  FORWARDER: FV/MP (ShippingSchedule 조회)  │
│  confirmed_xmill ──────┼────→│  ETD: 2026-03-15                          │
│                        │     │  ETA: 2026-03-18 (ETD + 3일 T/T 자동)     │
│  order_qty_m ──────────┼────→│  QTY: 500m → 17 rolls                    │
│  (→ Item.m_per_roll)   │     │  GW: 500÷25×34.8 = 696 kg (자동)         │
│                        │     │  CBM: (자동 계산)                          │
│                        │     │  STATUS: SHIPPED                          │
│                        │     │                                            │
└────────────────────────┘     └─────────────┬──────────────────────────────┘
                                             │
                                             ▼
                               ┌── Invoice ───────────────────────────────┐
                               │                                          │
                               │  NUMBER: ST-26-K108 (자동 채번)           │
                               │    K = 한국 해외 출고 (ship_to ≠ KR)      │
                               │    V = 베트남 출고                        │
                               │    G = 국내 거래명세표 (ship_to = KR)     │
                               │                                          │
                               │  FROM: SOLTO INDUSTRIES CO., LTD.        │
                               │  TO: D'LUXE GROUP LIMITED                 │
                               │  DATE: 2026-03-15                        │
                               │  DESCRIPTION: WOVEN FABRIC               │
                               │  PAYMENT: T/T 60 days                    │
                               │  DUE DATE: 2026-05-14 (자동: +60일)       │
                               │                                          │
                               │  ┌ Line Items ─────────────────────┐     │
                               │  │ PO#    ITEM   COLOR  QTY  PRICE │     │
                               │  │ 10000  SIGSM  BROWN  500  $10.2│     │
                               │  │ TOTAL              500  $5,100 │     │
                               │  └─────────────────────────────────┘     │
                               │                                          │
                               └──────────────────────────────────────────┘
```

---

#### STEP 5: 인보이스(Invoice) → B&S → 물품대(Receivable)

**"B&S는 이 8개 필드로 자동 생성된다"** (SHP-003 매핑 기준)

```
┌─ SalesOrder ─┐  ┌─ Shipment ─┐  ┌─ Invoice ──┐
│              │  │            │  │            │
│ item_id ─────┼──┼────────────┼──┼───────────→│ B&S ITEM: MK SIG SM
│ order_qty_m ─┼──┼────────────┼──┼───────────→│ B&S Q'TY: 500
│ buying_price ┼──┼────────────┼──┼───────────→│ B&S FAC. U/PRICE: ₩7,250
│ selling_price┼──┼────────────┼──┼───────────→│ B&S BUYER U/PRICE: $10.20
│ factory_id ──┼──┼───────────→│  │           →│ B&S FAC.: 유성
│ sp_id ───────┼──┼───────────→│  │           →│ B&S BUYER: D'LUXE
│              │  │            │  │            │
│              │  │ actual_ship│  │            →│ B&S DATE: 2026-03-15
│              │  │ _date ─────┼──┼───────────→│ B&S ETD: 2026-03-15
│              │  │            │  │            │
│              │  │            │  │ invoice    │
│              │  │            │  │ _number ───┼→│ B&S INV NO.: ST-26-K108
│              │  │            │  │            │
└──────────────┘  └────────────┘  └────────────┘
                                        │
                ┌───────────────────────────────────────────────────┐
                │  B&S (자동 생성)                                    │
                │                                                   │
                │  DATE    │ INV NO.     │ ITEM      │ Q'TY │      │
                │  3/15    │ ST-26-K108  │ MK SIG SM │ 500  │      │
                │                                                   │
                │  FAC.(매입)              │  BUYER(매출)              │
                │  유성 │ ₩7,250 │ ₩3,625,000 │  D'LUXE │ $10.20 │ $5,100│
                │                                                   │
                │  [자동 계산]                                        │
                │  마진 = $5,100 - (₩3,625,000 ÷ ₩1,332) = $2,378  │
                │  마진율 = 46.6%                                    │
                │                                                   │
                └──────────────┬────────────────────────────────────┘
                               │
                               ▼
                ┌── Receivable (물품대) ────────────────────────────┐
                │                                                   │
                │  SP: D'LUXE                                       │
                │  INV: ST-26-K108                                  │
                │  AMOUNT: $5,100                                   │
                │  DUE DATE: 2026-05-14 (발행일+60일)               │
                │  STATUS: OPEN                                     │
                │                                                   │
                │  [입금 시]                                         │
                │  Payment: $5,100 입금 확인 → STATUS: PAID          │
                │                                                   │
                │  [60일 초과 미입금 시]                               │
                │  STATUS: OVERDUE → CEO 대시보드 🔴 경고            │
                │                                                   │
                └───────────────────────────────────────────────────┘
```

---

## 4. 전체 필드 흐름 종합표

하나의 오더가 시작부터 정산까지 거치면서, 각 필드가 어디에서 어디로 흘러가는지를 한눈에 보는 표.

### 4.1 핵심 필드 12개의 여정

| 필드 | ① PO | ② 위클리 | ③ PI | ④ STPO | ⑤ 출하 | ⑥ 인보이스 | ⑦ B&S | ⑧ 물품대 |
|------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **SP명** | ✍️ 원본 | 저장 | 표시 | | 표시 | 표시 | 표시 | 표시 |
| **PO번호** | ✍️ 원본 | 저장 | 표시 | | | | | |
| **아이템** | ✍️ (다른 이름) | 🔄 정규화→저장 | 표시 | 표시 | | 표시 | 표시 | |
| **컬러** | ✍️ (다른 표기) | 🔄 매핑→저장 | 표시 | 표시 | | 표시 | | |
| **수량** | ✍️ 원본 | 저장 | 표시 | 표시 | 실출고량 | 표시 | 표시 | |
| **판매단가** | (일부 PO) | ✍️ 입력 | 표시 | | | 표시 | 표시 | |
| **매입단가** | | ✍️ 입력 | | 표시 | | | 표시 | |
| **공장** | | ✍️ 배정 | Location | 수신처 | | | 표시 | |
| **납기** | ✍️ 요청 | 저장+확정 | X-MILL | 납기 | ETD/ETA | | ETD | |
| **인보이스#** | | | | | | ✍️ 자동채번 | 표시 | 표시 |
| **금액** | | 자동계산 | 표시 | | | 합계 | 매입/매출 | 청구액 |
| **마진** | | | | | | | 🔄 자동계산 | |

**범례**: ✍️ = 최초 입력, 🔄 = 변환/계산, 표시 = 이전 단계에서 가져와 표시

### 4.2 핵심 포인트

```
[AS-IS] 위 12개 필드가 8개 파일에 각각 수동 입력
        = 12 × 8 = 96번의 복사-붙여넣기

[TO-BE] 위클리(SalesOrder)에 1번 입력 → 나머지 7개 자동 생성
        = 12 × 1 = 12번 입력 + 84번 자동
        = 87.5% 절감
```

---

## 5. VN 출하 경로의 필드 흐름

VN 경로는 위클리 → VN Shipment 파일 → 부킹 → 인보이스 순서가 추가됩니다.

```
┌─ KR 위클리(SalesOrder) ─┐
│ item_id, color_id,      │
│ sp_id, order_qty_m,     │
│ selling_price ...        │
└────────┬────────────────┘
         │ [자동 동기화]
         ▼
┌─ VN Shipment 파일 ──────────────────────────────────────────┐
│ (현재: VNS-002~004, Julia가 별도 입력)                       │
│ (정규화 후: sales_orders 동일 데이터 → VN 뷰로 자동 표시)    │
│                                                              │
│  CMP = T-코드+P-코드 (Coach) / 아이템+컬러 (MK)             │
│  PACKING STATUS: PENDING → PACKED → SHIPPED                  │
│  SOURCE: "ML use (left from Q3)" (ml_flag=true인 건)         │
│                                                              │
│  +추가 필드 (VN에서만):                                       │
│  Jessica의 월간 보고용 컬럼                                   │
│  Mary의 결제 보고용 컬럼                                      │
└────────┬─────────────────────────────────────────────────────┘
         │
         ▼
┌─ Booking Request (VNS-006, ★허브) ──────────────────────────┐
│                                                              │
│  Shipper: SOLTO (→ solto_entities)                           │
│  Consignee: D'LUXE BATAAN (→ business_partners)             │
│  Forwarder: FV/MP (→ shipping_schedules.forwarder_id)       │
│  B/L Type: SURRENDER                                         │
│  Freight: COLLECT                                            │
│  Description: WOVEN FABRIC                                   │
│  HS CODE: 560394 (부킹용) / 39211200 (공식)                  │
│  ROLL Q'TY: 17 (= 500m ÷ 30m/roll, Item.m_per_roll)        │
│  GW: 696 kg (자동)                                           │
│  CBM: 1.003 (자동)                                           │
│                                                              │
│  → Invoice: ST-26-V### (V코드, 자동채번)                     │
│  → ON BEHALF OF SOLTO (3자무역 자동 표기)                     │
└──────────────────────────────────────────────────────────────┘
```

---

## 6. 국내 출하 경로 (거래명세표)

```
┌─ SalesOrder (SIMONE 등 국내) ─┐
│ ship_to_country = "KR"        │
│ → entity 자동결정:            │
│   솔토인더스트리스 (개인)      │
│ → invoice_type = "G"          │
│ → 거래명세표 + 세금계산서      │
│                                │
│ 거래명세표 필드:               │
│  품명 ←── item common_name    │
│  COLOR ←── color_name_en      │
│  롤수 ←── qty ÷ m_per_roll    │
│  수량 ←── order_qty_m         │
│  단가 ←── selling_price (KRW) │
│  Total ←── 자동 계산           │
│  REMARK ←── season             │
│  롤별 m수 ←── "30*17" 형태    │
│                                │
│ + 4Point 검사 합격분만 반영     │
│   (→ inspections.result=PASS)  │
└────────────────────────────────┘
```

---

## 7. 역검증: D04 테이블 커버리지

이 문서에서 다루는 모든 필드가 D04의 테이블에 존재하는지 확인.

| 위클리 컬럼 | D04 테이블.필드 | 존재 여부 |
|-----------|-------------|---------|
| TYPE (HB/FW) | sales_orders.type | ✅ — D04e §2.2에서 별도 컬럼으로 추가 (division과 별개 차원) |
| FACTORY NAME / FG vendor | → business_partners.bp_id | ✅ |
| PO# | sales_orders.po_number | ✅ |
| MK ARTICLE NAME / CM# | → items.item_id (via item_aliases) | ✅ |
| MATERIAL COLOR / Color | → color_variants.color_id | ✅ |
| Q'ty / Order Q'ty | sales_orders.order_qty_m | ✅ |
| Actual ship Q'ty | shipment_lines.qty_m | ✅ |
| Open Q'ty | sales_orders.open_qty_m | ✅ |
| UNIT | sales_orders.unit | ✅ |
| PO ISSUED DATE / Order Date | sales_orders.order_date | ✅ |
| 업체 납기 / SP Request | sales_orders.sp_request_date | ✅ |
| 공장 납기 / confirmed x-mill | sales_orders.confirmed_xmill | ✅ |
| SUPPLIER ACTUAL ETD / Actual ship | shipments.actual_ship_date | ✅ |
| IVOICE# / Invoice# | invoices.invoice_number | ✅ |
| PI 발송여부 | sales_orders.pi_issued | ✅ |
| PAYMENT TERMS | → business_partners.payment_terms | ✅ |
| Selling Unit Price / Base Price | sales_orders.selling_price | ✅ |
| Buying Unit Price / Factory Price | sales_orders.buying_price / factory_price | ✅ |
| Tooling cost | ⚠️ sales_orders에 별도 필드 없음 | 🔴 **추가 필요** |
| Surcharge | ⚠️ sales_orders에 별도 필드 없음 | 🔴 **추가 필요** |
| SHIP TO DESTINATION | sales_orders.ship_to_destination | ✅ |
| SHIP TO METHOD / Ship mode | sales_orders.ship_mode | ✅ |
| COMMENTS / Remarks | → order_events.delta_detail | ✅ |
| DIVISION | sales_orders.division | ✅ |
| ETD | shipments.etd | ✅ |
| 바잉엔 셀링 여부 | → buying_selling 존재 여부 | ✅ |
| DEVELOPMENT STATUS | sales_orders.development_status | ✅ |
| PHYSICAL/CHEMICAL TEST | → test_results | ✅ |
| ML | sales_orders.ml_flag | ✅ |
| LT | sales_orders.lead_time_weeks | ✅ |
| Plan month | sales_orders.plan_month | ✅ |
| Intro & Blanket | sales_orders.intro_blanket | ✅ |
| Item Code | sales_orders.item_code | ✅ |
| Order Priority | sales_orders.order_priority | ✅ |
| TC# | sales_orders.tc_number | ✅ |
| STPO | sales_orders.stpo_number | ✅ |

### 7.1 발견된 누락 (2건)

| 누락 필드 | Coach 위클리 컬럼 | 보완 |
|---------|---------------|------|
| **tooling_cost** | Tooling cost (US$) | sales_orders에 추가 필요 |
| **surcharge** | Surcharge (US$) | sales_orders에 추가 필요 |

→ Coach 5단 가격: Factory + Base + **Tooling** + **Surcharge** + Final. D04 sales_orders에 tooling_cost, surcharge 필드 추가 필요.

---

## 8. 이 문서의 출처

| 영역 | 근거 |
|------|------|
| MK 위클리 32컬럼 | MKO-001 (T26 W 시트) |
| Coach 위클리 34컬럼 | COO-001 (SAMPLE 시트) |
| B&S 8필드 매핑 | SHP-003 (A1 구현 설명) |
| PI 구조 | MKO-005 (D'LUXE PI 실 데이터) |
| 인보이스 구조 | VNS-015 (VN 인보이스), SHP-007 (KR 인보이스) |
| 출하 구조 | VNS-006 (부킹), VNS-002 (Coach Shipment) |
| 물품대 | ACC-003 (256컬럼 → 행 기반 전환) |
| 필드 타입/제약 | D04 전체 DDL |
