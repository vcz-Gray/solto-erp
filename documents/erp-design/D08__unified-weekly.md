# D08: 통합 위클리 설계

> **목적**: MK/Coach/KS 별도 위클리를 하나로 통합하고, 신규 브랜드/거래선에도 대응 가능한 범용 구조를 정의한다.
> **핵심 결정**: 위클리 = 하나의 테이블(sales_orders). 브랜드/거래선은 **필드 값**으로 구분. 역할별 **뷰(필터+컬럼 선택)**로 각 팀이 필요한 부분만 본다.

---

## 1. 왜 통합하는가

### 1.1 현재: 브랜드별 별도 파일

```
MK 위클리 (32컬럼)          Coach 위클리 (34컬럼)
Stanley/Eddy 관리            Darlene/Rowan 관리
├── T26 W (유성) 1,309행     ├── SAMPLE 1,499행
├── T26 M (씨원) 1,264행     └── 2020년~ 12,282행
├── T26 S (CNS) 1,258행
└── VIETNAM 529행

→ 서로 다른 파일, 서로 다른 구조
→ 크로스 브랜드 조회 불가 ("전체 미수금?" → 2개 파일 열어서 합산)
→ 새 브랜드 추가 시 새 파일 필요
```

### 1.2 통합 후: 하나의 테이블 + 뷰

```
sales_orders (통합 테이블)
├── brand = 'MK' 인 행      → MK 오더팀 뷰 (Stanley/Eddy)
├── brand = 'COACH' 인 행   → Coach 오더팀 뷰 (Darlene/Rowan)
├── brand = 'KS' 인 행      → Coach 오더팀 뷰 (KS도 관리)
├── brand = 'DOMESTIC' 인 행 → 국내 거래선 (시몬느/풍국)
└── brand = '신규' 인 행     → 향후 새 브랜드 추가 시 행만 추가

→ 전체 조회: 필터 해제 → 모든 브랜드 한눈에
→ CEO: 브랜드별 마진 비교 = 같은 테이블 GROUP BY brand
→ 새 브랜드: brand 값만 추가하면 끝
```

### 1.3 "차이"는 실은 차이가 아니다

| "Coach만" 컬럼 | 실제로는 | 통합 시 |
|-------------|--------|--------|
| **ML** | KR 공장도 ML 있음 (INT-004) | **전 브랜드 공통** — 값이 있으면 ML, 없으면 아님 |
| **STPO** | MK도 STPO-YY-NNN 발주 (MKO-006) | **전 브랜드 공통** |
| **LT (Lead Time)** | MK도 납기까지 리드타임 존재 | **전 브랜드 공통** |
| **Plan month** | MK도 시즌별 계획 있음 | **전 브랜드 공통** |
| **TC#** | 현재 Coach만, ESG 확대 시 MK도 | **전 브랜드 공통** (없으면 빈칸) |
| **Tooling/Surcharge** | Coach 5단 가격 vs MK 2단 | **전 브랜드 공통** (0이면 적용 안 됨) |
| **5단 가격** | MK: Buying+Selling / Coach: Factory+Base+Tooling+Surcharge+Final | 통합: Factory+Buying+Selling+Tooling+Surcharge (5개 다 두고 쓰는 것만 채움) |
| **테스트 6컬럼** | MK 위클리에만 있지만, VN은 Coach 테스트도 관리 | **전 브랜드 공통** → test_results 테이블 참조 |

→ **"Coach 전용" "MK 전용" 컬럼은 없다. 모두 범용 컬럼이고, 해당 브랜드에서만 값을 채울 뿐.**

---

## 2. 통합 위클리 구조

### 2.1 컬럼 그룹 (6개 영역, 총 38개 필드)

```
┌─ 통합 위클리 ────────────────────────────────────────────────────────┐
│                                                                      │
│  [A] 식별 정보 (7개)                                                  │
│  ──────────────────                                                  │
│  ① 브랜드    ② 거래선(SP)   ③ PO번호                                 │
│  ④ 아이템    ⑤ 컬러         ⑥ TYPE(HB/FW)                            │
│              ⑥a DIVISION(OUTLET/MAINLINE/CUTUP)                      │
│                                                                      │
│  [B] 수량/단위 (4개)                                                  │
│  ──────────────────                                                  │
│  ⑦ 오더 수량  ⑧ 출고 수량  ⑨ 잔여 수량(자동)  ⑩ 단위(M)             │
│                                                                      │
│  [C] 가격 (5개)                                                       │
│  ──────────────────                                                  │
│  ⑪ 공장 매입가  ⑫ Buying 단가  ⑬ Selling 단가                       │
│  ⑭ Tooling(해당시)  ⑮ Surcharge(해당시)                              │
│                                                                      │
│  [D] 일정 (7개)                                                       │
│  ──────────────────                                                  │
│  ⑯ PO 접수일  ⑰ SP 요청 납기  ⑱ 공장 확정 납기                      │
│  ⑲ 실제 출하일  ⑳ 리드타임  ㉑ 계획월  ㉒ 시즌                       │
│                                                                      │
│  [E] 출하/문서 (8개)                                                  │
│  ──────────────────                                                  │
│  ㉓ 배정 공장    ㉔ 목적지(국가/도시)  ㉕ 운송 방식(SEA/AIR)          │
│  ㉖ 인보이스 번호  ㉗ PI 발행 여부  ㉘ STPO 번호                      │
│  ㉙ B&S 반영 여부  ㉚ ML 사용 여부                                    │
│                                                                      │
│  [F] 품질/개발/기타 (8개)                                             │
│  ──────────────────                                                  │
│  ㉛ 개발 상태  ㉜ 물리 테스트  ㉝ 화학 테스트                         │
│  ㉞ TC 번호  ㉟ 오더 타입(Blanket/MTO/Project)                        │
│  ㊱ 오더 우선순위  ㊲ 변동 이력(COMMENTS)  ㊳ 결제 조건                │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### 2.2 전체 매핑표

| # | 통합 위클리 필드명 | DB 필드 | MK (기존) | Coach (기존) | 국내 | 신규 브랜드 |
|---|-----------------|---------|---------|-----------|------|---------|
| **[A] 식별** | | | | | | |
| ① | **브랜드** | brand | MK | COACH/KS | DOMESTIC | (새값) |
| ② | **거래선(SP)** | sp_id → BP.kr_display_name | FACTORY NAME | FG vendor | 시몬느/풍국 | (SP명) |
| ③ | **PO번호** | po_number | PO# | PO number | (거래명세표#) | (PO#) |
| ④ | **아이템** | item_id → Item.common_name | MK ARTICLE NAME | CM# + Description | 아이템명 | (아이템) |
| ⑤ | **컬러** | color_id → Color.color_name_en | MATERIAL COLOR | Color (P코드 포함) | COLOR | (컬러) |
| ⑥ | **TYPE** | type | TYPE (HB/FW) | (없음 — Coach는 모두 HB) | (해당없음) | (해당시) |
| ⑥a | **DIVISION** | division | DIVISION (OUTLET/MAINLINE/CUTUP) | (없음) | (없음) | (해당시) |
| **[B] 수량** | | | | | | |
| ⑦ | **오더 수량** | order_qty_m | Q'ty | Order Q'ty | 수량 | 수량 |
| ⑧ | **출고 수량** | → shipment_lines.qty_m | Actual ship Q'ty | Actual Shipped Q'ty | 출고량 | 출고량 |
| ⑨ | **잔여 수량** | open_qty_m (자동계산) | Open Q'ty | Open Q'ty | (자동) | (자동) |
| ⑩ | **단위** | unit | UNIT (M) | Unit (M) | M | M |
| **[C] 가격** | | | | | | |
| ⑪ | **공장 매입가** | factory_price | (=Buying) | Factory Price | 공장가 | 공장가 |
| ⑫ | **Buying 단가** | buying_price | (Buying) Unit Price | (=Factory) | 매입가(₩) | 매입가 |
| ⑬ | **Selling 단가** | selling_price | (Selling) Unit Price | Base Price | 매출가(₩) | 매출가 |
| ⑭ | **Tooling** | tooling_cost | (0) | Tooling cost | (0) | (해당시) |
| ⑮ | **Surcharge** | surcharge | (0) | Surcharge | (0) | (해당시) |
| **[D] 일정** | | | | | | |
| ⑯ | **PO 접수일** | order_date | PO ISSUED DATE | Order Date | 접수일 | 접수일 |
| ⑰ | **SP 요청 납기** | sp_request_date | 업체 납기 | SP Request | 납기 | 납기 |
| ⑱ | **공장 확정 납기** | confirmed_xmill | 공장 납기 | confirmed x-mill | 출고일 | 확정일 |
| ⑲ | **실제 출하일** | → shipments.actual_ship_date | SUPPLIER ACTUAL ETD | Actual ship date | 출하일 | 출하일 |
| ⑳ | **리드타임** | lead_time_weeks | (없음→추가) | LT | (없음) | (해당시) |
| ㉑ | **계획월** | plan_month | (없음→추가) | Plan month | (없음) | (해당시) |
| ㉒ | **시즌** | season | (시트명으로 구분) | (없음) | (없음) | (해당시) |
| **[E] 출하/문서** | | | | | | |
| ㉓ | **배정 공장** | factory_id → Factory.factory_code | (시트=W/M/S) | (전부 FULIN) | (공장명) | (공장명) |
| ㉔ | **목적지** | ship_to_destination + ship_to_country | SHIP TO DESTINATION | (SP 마스터) | 국내 | (목적지) |
| ㉕ | **운송 방식** | ship_mode | SHIP TO METHOD | Ship mode | LAND/택배 | (SEA/AIR) |
| ㉖ | **인보이스#** | → invoices.invoice_number | IVOICE# | Invoice# | 거래명세표# | (인보이스#) |
| ㉗ | **PI 발행** | pi_issued | PI 발송여부 (O) | PI (○) | (해당없음) | (해당시) |
| ㉘ | **STPO#** | stpo_number | (없음→추가) | STPO | (없음) | (해당시) |
| ㉙ | **B&S 반영** | → buying_selling 존재 | 바잉엔 셀링 여부 | (없음→추가) | 반영여부 | 반영여부 |
| ㉚ | **ML 사용** | ml_flag | (없음→추가) | ML | (없음) | (해당시) |
| **[F] 품질/기타** | | | | | | |
| ㉛ | **개발 상태** | development_status | DEVELOPMENT STATUS | (없음) | (없음) | (해당시) |
| ㉜ | **물리 테스트** | → test_results (PHYSICAL) | PHYSICAL TEST RESULT | (VN 별도) | (해당시) | (해당시) |
| ㉝ | **화학 테스트** | → test_results (CHEMICAL) | CHEMICAL TEST RESULT | (VN 별도) | (해당시) | (해당시) |
| ㉞ | **TC 번호** | tc_number | (없음→추가) | TC# | (없음) | (해당시) |
| ㉟ | **오더 타입** | order_type | (없음→추가) | Intro & Blanket 기반 | (없음) | (해당시) |
| ㊱ | **오더 우선순위** | order_priority | (없음) | Order Priority | (없음) | (해당시) |
| ㊲ | **변동 이력** | → order_events | COMMENTS | Remarks | 비고 | 비고 |
| ㊳ | **결제 조건** | → BP.payment_terms | PAYMENT TERMS | (SP 마스터) | (SP 마스터) | (SP 마스터) |

### 2.3 통합으로 MK가 얻는 것 (기존에 없던 관리)

| 필드 | Coach에는 있었지만 MK에는 없었던 것 | 통합 후 MK도 |
|------|------------------------------|-----------|
| **ML** | Coach 위클리에 ML 컬럼 | MK도 ML 추적 가능 |
| **STPO** | Coach 위클리에 STPO 컬럼 | MK 발주서 번호도 추적 |
| **리드타임** | Coach LT 컬럼 | MK도 납기 리드타임 관리 |
| **계획월** | Coach Plan month | MK도 월별 계획 가능 |
| **TC** | Coach TC# | MK ESG 확대 시 즉시 대응 |
| **오더 타입** | Coach Blanket/MTO | MK도 Blanket/MTO/Project 구분 |

### 2.4 통합으로 Coach가 얻는 것

| 필드 | MK에는 있었지만 Coach에는 없었던 것 | 통합 후 Coach도 |
|------|-------------------------------|-------------|
| **테스트 결과** | MK 위클리에 PHYSICAL/CHEMICAL 컬럼 | Coach도 위클리에서 테스트 현황 조회 |
| **B&S 반영 여부** | MK "바잉엔 셀링 여부" | Coach도 B&S 처리 상태 추적 |
| **개발 상태** | MK DEVELOPMENT STATUS | Coach도 개발 진행 상태 표시 |

---

## 3. 역할별 뷰 (같은 테이블, 다른 화면)

### 3.1 뷰 정의

**핵심**: 데이터는 하나의 테이블. 각 팀은 **필터 + 컬럼 선택**으로 자기에게 필요한 부분만 봅니다.

| 뷰 이름 | 사용자 | 필터 조건 | 표시 컬럼 | 숨김 컬럼 |
|---------|--------|---------|---------|---------|
| **MK 오더 뷰** | Stanley, Eddy | brand='MK' | [A]전체 + [B]전체 + [C]Buying/Selling + [D]전체 + [E]전체 + [F]테스트/개발 | Tooling, Surcharge (0이므로) |
| **Coach 오더 뷰** | Darlene, Rowan | brand IN ('COACH','KS') | [A]전체 + [B]전체 + [C]5단가격 전체 + [D]전체 + [E]전체 + ML/STPO/TC | 테스트 컬럼 (VN에서 관리) |
| **국내 뷰** | 출고팀 | ship_to_country='KR' | [A] + [B] + [C]매입/매출(₩) + 공장 + 목적지 + 거래명세표# | PI, STPO, TC, 테스트 |
| **VN Sales 뷰** | Julia | factory.location='VN' | [A] + [B] + PACKING STATUS + [E]부킹/출하 + ML | Buying 가격 (비공개) |
| **CEO 뷰** | CEO | (필터 없음 — 전체) | [A]브랜드/SP + [B]수량 + [C]마진(자동) + [E]인보이스/B&S | 상세 필드 숨김, 집계 중심 |
| **전체 뷰** | 관리자 | (필터 없음) | 38개 전체 | 없음 |

### 3.2 화면 예시: MK 오더팀 Stanley가 보는 화면

```
┌── 통합 위클리 ── [MK 오더 뷰] ─── 시즌: T26 ── 공장: 전체 ─────────┐
│                                                                      │
│  브랜드│거래선      │PO#          │아이템        │컬러  │수량│Selling│Buying│공장│납기    │상태     │
│  ──────┼───────────┼─────────────┼──────────────┼──────┼────┼───────┼──────┼────┼────────┼─────────│
│  MK    │SIMONE CAM │1251013-086  │MK SIG SM     │BLACK │2460│$15.10 │$13.02│유성│11/27   │출고완료  │
│  MK    │DLUXE BAT  │1000095063   │MK SIG SM     │BROWN │500 │$10.20 │$7.25 │유성│03/15   │생산중    │
│  MK    │SUPERL CAM │EH-2604/123  │MK SAFFIANO   │NAVY  │200 │$8.55  │$6.10 │씨원│03/25   │미배정 🔴│
│  MK    │PUNGKOOK VN│PN-260401    │MK CROSSGRAIN │ACORN │150 │$9.80  │$7.50 │FULIN│04/10  │확정      │
│                                                                      │
│  [+ 새 오더 추가]  [PO 파일 업로드 → AI 파싱]  [PI 일괄 생성]        │
└──────────────────────────────────────────────────────────────────────┘

※ "브랜드" 필터를 해제하면 Coach/KS/국내도 모두 보임
※ Coach 오더팀도 같은 화면, 필터만 brand='COACH'
```

### 3.3 화면 예시: CEO가 보는 화면

```
┌── 통합 위클리 ── [CEO 뷰] ── 2026년 4월 ─────────────────────────────┐
│                                                                      │
│  브랜드 │ 총 오더  │ 총 매출     │ 총 매입      │ 마진       │ 마진율  │
│  ───────┼─────────┼────────────┼─────────────┼───────────┼─────────│
│  COACH  │ 616건   │ $812,000   │ $479,000    │ $333,000  │ 41.0% ▲│
│  MK     │ 1,284건 │ $385,000   │ $239,000    │ $146,000  │ 38.0% ▼│
│  KS     │ 21건    │ $37,000    │ $21,000     │ $16,000   │ 42.0%  │
│  국내   │ 45건    │ ₩123,000K  │ ₩89,000K    │ ₩34,000K  │ 27.6%  │
│  ───────┼─────────┼────────────┼─────────────┼───────────┼─────────│
│  합계   │ 1,966건 │ (USD환산)   │             │           │ 39.9%  │
│                                                                      │
│  ※ 브랜드 클릭 → 거래선별 → 건별 드릴다운                            │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 4. 국내 거래선 대응

### 4.1 시몬느/풍국이 같은 테이블에 들어가는 방식

```
sales_orders 행 예시:

| brand    | sp_id    | po_number | item       | qty  | selling(₩) | buying(₩) | 공장 | 목적지    | 인보이스      |
|----------|----------|-----------|------------|------|-----------|-----------|------|---------|-------------|
| DOMESTIC | 시몬느    | (내부번호)  | MK SIG SM  | 3000 | ₩15,100   | ₩13,020   | 유성  | CAM     | ST-26-G023  |
| DOMESTIC | 풍국      | PN-2604   | MK SIG SM  | 1000 | ₩14,500   | ₩12,800   | 씨원  | BENTRE  | ST-26-G024  |
```

**국내 거래선 특이사항 (자동 처리):**
- brand = 'DOMESTIC' → 통화 자동 KRW
- ship_to_country = 'KR' → entity 자동 = 개인(솔토인더스트리스)
- invoice_type = 'G' (거래명세표) + 세금계산서 동시 발행
- 4Point 검사 합격분만 출고 (inspections.result='PASS')

### 4.2 시몬느 특수 케이스

```
SIMONE 동일 PO → 2개 목적지 분리 출고

| brand    | sp_id     | po_number    | qty  | 목적지      | 인보이스 | 비고 |
|----------|-----------|-------------|------|-----------|---------|------|
| DOMESTIC | SIMONE    | 4000399333  | 2000 | CAM       | G코드   | KR 출고분 |
| COACH    | SIMONE    | 4000399333  | 500  | SIMONE VN | V코드   | VN 출고분 |

→ 같은 PO번호, 다른 brand/목적지로 2행 분리
→ 시몬느가 Coach 거래선이면서 동시에 국내 거래선인 구조도 자연스럽게 표현
```

---

## 5. 신규 브랜드/거래선 추가

### 5.1 예시: 새 브랜드 "BRAND X" 추가

```
기존 엑셀: 새 엑셀 파일 만들어야 함 + 새 양식 설계 + 담당자 배정 + ...

통합 DB: 
  1. brand ENUM에 'BRAND_X' 추가
  2. 해당 SP를 business_partners에 등록
  3. 끝. 기존 화면에서 brand='BRAND_X' 필터로 조회 가능.
```

### 5.2 예시: 새 국내 거래선 "ABC코리아" 추가

```
  1. business_partners에 'ABC코리아' 등록 (bp_type=CUSTOMER, country=KR)
  2. 오더 입력 시 brand='DOMESTIC', sp_id='ABC코리아' 선택
  3. 자동: KRW 통화, 개인 법인, G코드 인보이스, 세금계산서
```

---

## 6. 기존 D04/D07 대비 변경점

### 6.1 D04 sales_orders 변경 없음

D04의 sales_orders 테이블은 **이미 통합 설계**되어 있습니다. brand ENUM에 'DOMESTIC' 추가만 필요:

```
brand ENUM('COACH','MK','KS','DOMESTIC')  
→ 변경: ENUM('COACH','MK','KS','DOMESTIC','OTHER')
```

### 6.2 D07 변경점

D07의 "MK 위클리 32컬 매핑" + "Coach 위클리 34컬 매핑"을 **"통합 위클리 38필드 매핑"**으로 교체.

기존에 "Coach만" "MK만" 표기했던 필드 → **전 브랜드 공통** (값이 있으면 사용, 없으면 빈칸).

### 6.3 D03 역할 변경

| 기존 | 변경 |
|------|------|
| R01: MK 오더 (brand=MK만) | R01: MK 오더 (기본 필터 brand=MK, 변경 가능) |
| R02: Coach 오더 (brand=COACH/KS만) | R02: Coach 오더 (기본 필터 brand IN (COACH,KS), 변경 가능) |
| (없음) | **R05가 국내 뷰 추가** (brand=DOMESTIC) |

→ 역할의 **기본 필터**가 바뀔 뿐, 필요시 다른 브랜드도 조회 가능.

---

## 7. 마이그레이션 전략

### 7.1 기존 엑셀 → 통합 테이블

```
MK 위클리 T26 W (유성, 1,309행)
  → brand='MK', factory='유성' 행으로 변환

MK 위클리 T26 M (씨원, 1,264행)
  → brand='MK', factory='씨원' 행으로 변환

MK 위클리 VIETNAM (529행)
  → brand='MK', factory='FULIN' 행으로 변환

Coach 위클리 SAMPLE (1,499행)
  → brand='COACH', factory='FULIN' 행으로 변환

합계: ~5,859행 → 통합 sales_orders 테이블
```

### 7.2 컬럼 매핑 변환 규칙

```
[MK 위클리 → 통합]
FACTORY NAME → sp_id (BP 마스터 조회)
MK ARTICLE NAME → item_id (ItemAlias 매칭)
(시트명 T26 W) → factory_id = '유성', season = 'T26'
(DIVISION 컬럼) → division
(Buying/Selling) → buying_price / selling_price
(나머지) → 컬럼명 그대로 매핑

[Coach 위클리 → 통합]
FG vendor → sp_id
CM# → item_id (CM_NUMBER alias로 직접 매핑)
Factory Price → factory_price
Base Price → selling_price
Plan month → plan_month
STPO → stpo_number
ML → ml_flag
TC# → tc_number
(나머지) → 컬럼명 그대로 매핑
```

---

## 8. 정리

```
[기존]                              [통합]
MK 위클리 32컬 (별도)               ┐
Coach 위클리 34컬 (별도)             ├→ 통합 위클리 38필드 (1개 테이블)
KS (Coach에 포함)                   │   + brand 필드로 구분
국내 (별도 관리)                     │   + 역할별 뷰로 화면 분리
(새 브랜드? 새 파일 필요)            ┘   + 새 브랜드 = brand 값 추가만

장점:
✅ "전체 마진" = 필터 해제 한 번
✅ "DLUXE 전 브랜드 현황" = SP로 필터
✅ "이번 달 전체 출고" = 날짜 필터
✅ 새 브랜드 추가 = 5분 (ENUM 값 추가)
✅ ML/STPO/테스트 = 전 브랜드 공통 관리
✅ CEO: 브랜드별 비교가 1초 (같은 테이블 GROUP BY)
```

---

## 이 문서의 출처

| 영역 | 근거 |
|------|------|
| MK 위클리 32컬럼 | MKO-001, D07 §1 |
| Coach 위클리 34컬럼 | COO-001, D07 §2 |
| 컬럼 차이 분석 | D07 §2.2 비교표 |
| 국내 거래 | INT-001 #7(원화/세금계산서), S04 §6, S08 §7 |
| SIMONE 분리 출고 | INT-002 #8 |
| ML 한국도 존재 | INT-004 #37 |
| MK STPO | MKO-006 |
| 브랜드 통합 원칙 | D01 §1.1 (Sales 도메인: brand 필드로 구분) |

---

## 🆕 2026-04-22 INT-010 반영 — 위클리 기능 확장

### 1. 프리셋 시스템 (3단계)

**저장 위치**: `user_profiles.ui_settings.weekly_presets[]`

**3단계 적용 순서**:
1. 시스템 기본 (18컬럼 + 기본 필터 없음)
2. 팀 프리셋 (관리자가 팀별로 지정) — 예: "MK 오더팀 기본"
3. 개인 프리셋 (본인이 저장) — 개인 기본 프리셋 1개 자동 적용

**프리셋 구조**:
- 컬럼 가시성 (on/off)
- 컬럼 순서 (드래그 앤 드롭)
- 필터 조합 (브랜드/상태/시즌/SP/공장)
- 정렬 기준

**UX**:
- 우측 상단 "프리셋" 드롭다운 → 저장된 프리셋 목록
- "현재 뷰 저장" → 새 프리셋 생성
- "팀 프리셋으로 저장" (관리자) → 팀원 공유

### 2. 컬럼 순서 드래그 앤 드롭

38컬럼을 개인이 자유롭게 재배열 가능. TanStack Table의 `columnOrder` state 활용.

### 3. 개인 커스텀 필드 (VN 팀 특이 요구)

**필드 추가 경로**:
1. 위클리 상단 "컬럼 설정" → "내 커스텀 필드 관리"
2. 필드명, 타입(TEXT/NUMBER/DATE/BOOLEAN), 순서 설정
3. 저장 후 위클리에 본인만 보이는 컬럼으로 표시

**편집**:
- 인라인 편집으로 값 입력
- `sales_order_custom_fields` 테이블에 저장 (user_id + order_id + field_key)

### 4. 벌크 편집 (신규 핵심 기능)

**플로우**:
```
① 필터 적용 → ② 체크박스로 N행 선택 → ③ "일괄 수정" 버튼
  ↓
④ 다이얼로그: [필드 선택 ▼] [값 입력]
  - 수정 가능 필드: 상태/공장/납기/결제조건/우선순위/코멘트 등
  ↓
⑤ 확인 → 선택된 N행 일괄 UPDATE + 변경 이력 자동 기록
```

**주의사항**:
- 가격 필드(Selling/Buying)는 벌크 편집 제외 (행별 고유값)
- 권한 체크 (자기 브랜드만 수정 가능)
- 변경 이력(`order_events`)에 `bulk_update=true` 플래그

### 5. 단가 기준 행 분리 표시

같은 PO 내 단가가 다르면 위클리에 **복수 행**으로 표시:

```
PO 1000095063 | MK SIG SM | BROWN | 1,500m | (parent)
├─ 300m  @ $5.80 | ML      | (자식)
└─ 1,200m @ $7.25 | NEW     | (자식)
```

UI:
- 동일 PO 행은 **시각적으로 그룹핑** (얇은 좌측 구분선)
- 또는 확장 가능한 트리 (parent 행 + 자식 행)
- PI 생성 시 같은 price_source끼리 묶어서 라인 분리

### 6. 실출하일 + 분할 출고 표시

**실출하일 컬럼 변경**:
- 기존: 단일 날짜 표시
- 신규: **복수 날짜 또는 요약 표시**
  - 출고 1건: `2026-03-10`
  - 출고 2건: `3/10, 3/25` 또는 `3/10 외 1건`
  - 출고 3건+: `3/10 외 2건`

**수량 컬럼 표시**:
| 원본 수량 | 출고 수량 | 잔여 수량 |
|---------|---------|---------|
| 1,500m | 1,000m (완료) | 500m |

**상세 팝오버** (실출하일 또는 수량 클릭):
```
분할 출고 내역
━━━━━━━━━━━━━━━━━━━━━
2026-03-10  ST-26-K126  1,000m  배송 완료
2026-03-25  ST-26-K145  500m    예정
```

### 7. 컬러 유효성 칩

각 행의 컬러 옆에 **상태 칩** 표시:
- 🟢 CONFIRMED — 유효
- 🟡 EXPIRING — 만료 임박 (D-30)
- 🔴 EXPIRED — 만료 (새 오더 진행 불가)
- ⚪ PENDING — 미컨펌

**클릭 시**: 컬러 상세 패널 (승인일, 유효기간, 이력)

---

**출처**: INT-010 §2, §3, §4, §6, §7
