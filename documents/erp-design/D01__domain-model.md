# D01: 도메인 모델

> **목적**: 솔토 ERP의 비즈니스 개념(엔티티)과 그 관계를 정의한다.
> **원칙**: 이 문서가 틀리면 이후 모든 설계가 틀린다. 가장 신중하게.
> **범위**: Coach/MK/KS 중심이되, 새 브랜드/거래선/공장 추가에 범용적으로 대응.

---

## 1. Bounded Context (도메인 경계)

솔토 비즈니스를 6개 핵심 도메인 + 1개 공통 도메인으로 구분한다.

```
┌─────────────────────────────────────────────────────────┐
│                    COMMON: Master Data                   │
│  (Item, SP, Factory, Forwarder, Price, Color, HS Code)  │
└──────────┬──────────┬───────────┬───────────┬───────────┘
           │          │           │           │
     ┌─────▼─────┐ ┌─▼────────┐ │     ┌─────▼──────┐
     │  SALES    │ │PRODUCTION│ │     │ DEVELOPMENT│
     │ (수주)    │ │ (생산)    │ │     │ (개발/품질) │
     └─────┬─────┘ └─┬────────┘ │     └─────┬──────┘
           │          │           │           │
     ┌─────▼──────────▼───┐  ┌───▼────┐  ┌───▼───────┐
     │    LOGISTICS        │  │FINANCE │  │  QUALITY   │
     │ (출하/물류)          │  │(정산)   │  │ (NC/테스트) │
     └─────────────────────┘  └────────┘  └───────────┘
```

### 1.1 각 도메인의 책임

| 도메인 | 핵심 책임 | 핵심 엔티티 | KR↔VN 분기 |
|--------|---------|-----------|-----------|
| **Master Data** | 아이템/거래선/가격 등 기준 정보 관리 | Item, SP, Factory, Forwarder, PriceList | 공통 (단, SP명 KR/VN 차이) |
| **Sales** | PO 수신 → 위클리 입력 → 파생문서 | SalesOrder, WeeklyEntry, PI, Projection | Coach=RMS/MK=이메일 |
| **Production** | 공장 발주 → 생산 → 전사지/DTP | ProductionOrder(STPO), Lot, FilmOrder, InkInventory | KR=3공장/VN=FULIN |
| **Logistics** | 출하 → 부킹 → 인보이스 → 패킹 | Shipment, Booking, Invoice, PackingList | KR=직출/VN=3자무역 |
| **Finance** | B&S → 물품대 → 결제 추적 | BuyingSelling, Receivable, Payable, Payment, DebitNote | KR=원화+달러/VN=달러 |
| **Development** | 컬러 개발 → 트라이얼 → 승인 → STD | ColorTrial, BulkSubmission, Label, FDS, SampleOrder | MK=KR개발/Coach=VN Dev |
| **Quality** | 테스트 → 검사 → NC → 보상 | TestResult, Inspection, NonConformance, Compensation | KR=SGS필수/VN=자체랩 |

### 1.2 도메인 간 의존 관계

```
Sales ──depends on──→ Master Data (Item/SP/Price 참조)
Sales ──triggers───→ Production (위클리 확정 → STPO 생성)
Sales ──triggers───→ Logistics (위클리 출고 확정 → 부킹 생성)
Production ──feeds──→ Logistics (생산 완료 → 출하 준비)
Logistics ──feeds──→ Finance (인보이스 발행 → B&S/물품대 생성)
Development ──feeds──→ Master Data (승인 완료 → 아이템 마스터 등록)
Quality ──interrupts─→ Logistics (NC 발견 → 출하 중단/보상 출고)
Quality ──feeds──→ Finance (보상 출고 → 추가 인보이스/B&S)
```

---

## 2. 핵심 엔티티 정의

### 2.1 Master Data 도메인

#### Entity: Item (아이템)

솔토가 생산/거래하는 원단의 기본 단위. **동일 물리적 원단이 브랜드/거래선마다 다른 이름으로 불린다**는 것이 핵심 복잡성.

| 속성 | 설명 | 예시 | 출처 |
|------|------|------|------|
| item_id | 내부 PK (자동 부여) | SOLTO-001 | |
| common_name | 솔토 내부 통칭 | Softer PVC 1.15mm | VNP-014 |
| material_type | 소재 대분류 | PVC / PU / GP4 | VNP-005 |
| thickness_mm | 두께 | 1.15 | VNP-014, MKD-015 |
| weight_gsm | 중량 | 880 | MKD-015 |
| full_width_cm | 전폭 | 142 | MKD-015 |
| cutable_width_cm | 가용폭 | 139.5 | MKD-015 |
| composition | 소재 구성 | PVC 89.4%, Polyester 9.6%, PU 1% | MKD-015 |
| backing_type | 배킹 종류 | FELT / NON WOVEN / CANVAS | VNP-014 |
| backing_code | 배킹 코드 | XS7803 | VNP-014 |
| film_code | 전사지 코드 (None=솔리드) | | VNP-014 |
| pattern_scale | 패턴 크기 | 10.6cm / 21.33cm(JUMBO) | VNP-017 |
| has_script | 로고 유무 | WITH_SCRIPT / NO_SCRIPT | VNP-008 |
| hs_code | 공식 HS코드 | PU:39211391 / PVC:39211200 | VNP-014 |
| country_of_origin | 원산지 | KOREA / VIETNAM | MKD-015 |
| is_recycled | 재활용 소재 여부 | true/false | VNP-014 |
| old_cm_number | 구 T-코드 (재활용 전환 전) | T-42379-01 | VNP-014 |
| new_cm_number | 신 T-코드 (재활용 전환 후) | T-XXXXX-01 | VNP-014 |
| moq_sample_m | 샘플 MOQ | 50 | MKD-015 |
| moq_production_m | 생산 MOQ | 300 | MKD-015, VNP-016 |
| lead_time_sample_weeks | 샘플 리드타임 | 3 | MKD-015 |
| lead_time_production_weeks | 생산 리드타임 | 5 | MKD-015 |
| pdt_leadtime_weeks | PDT 리드타임 | 4 | VNP-014 |
| m_per_roll | 롤당 미터수 | 25 / 30 / 50 (두께별) | VNS-007 |
| kg_per_roll | 롤당 중량 | 34.8 | VNS-007 |
| kg_per_m | 미터당 중량 | 1.392 | VNS-007 |
| status | 상태 | ACTIVE / ARCHIVED / DISCONTINUED | INT-002 |

**관계**:
- Item 1 ↔ N ItemAlias (거래선별 이름 매핑)
- Item 1 ↔ N PriceListItem (가격표별 단가)
- Item 1 ↔ N ColorVariant (컬러 변형)
- ColorVariant 1 ↔ N ColorVariantAlias (컬러 종속 외부 코드, 예: LFAB)

#### Entity: ItemAlias (거래선별 아이템 이름)

**핵심 테이블** — 동일 아이템의 다양한 이름/코드를 관리.

| 속성 | 설명 | 예시 |
|------|------|------|
| item_id (FK) | 내부 아이템 | SOLTO-001 |
| context_type | 맥락 유형 | BRAND / SP / INTERNAL |
| context_id | 맥락 대상 | Coach / MK / JS / PUNGKOOK |
| alias_code | 외부 코드 | T-79788-88 / FABMKS0000351 / S-02-0082 |
| alias_name | 외부 이름 | Softer1.15mm10.6cmSigCLuxePebb / MK SIG SM |
| alias_type | 코드 체계 | CM_NUMBER / TPMK / LFAB / S02_TE / FABMKS / BOM / ARTICLE_NO |

**실데이터 예시** (VNS-009, VNS-005):

| item_id | context | alias_code | alias_name |
|---------|---------|------------|------------|
| SOLTO-001 | Coach | T-79788-88 | Softer1.15mm10.6cmSigCLuxePebbPVCCnvsBck 2 |
| SOLTO-001 | MK | (없음) | MK SOLTO SAFFIANO PVC 1.0mm |
| SOLTO-001 | MK위클리 | (없음) | MK SIG SEMI LUX SM |
| SOLTO-001 | PUNGKOOK | FABMKS0000294 | (풍국 자체 코드) |
| SOLTO-001 | KH EXPORTS | LFAB134800 | (KH 자체, 컬러별 다름!) |
| SOLTO-001 | D'LUXE | S-02-0082 / TE00013768 | (솔토코드/D'LUXE코드 이중) |
| SOLTO-001 | SUPERL | TPMK0081 | (SUPERL 그룹 코드) |
| SOLTO-001 | 솔토내부 | ST-RPFT115(S)-BX-E08 | (솔토 자체 아티클 번호) |
| SOLTO-001 | BOM | C022754 | (MKD-015 BOM 코드) |

#### Entity: ColorVariant (컬러 변형)

아이템 × 컬러 조합. Coach는 CMP(T코드+P코드)로 유일 식별, MK는 텍스트.

| 속성 | 설명 | 예시 |
|------|------|------|
| item_id (FK) | 아이템 | SOLTO-001 |
| color_id | 내부 컬러 PK | CLR-001 |
| color_name_en | 영어 컬러명 | BROWN/KAHKI |
| color_name_zh_tw | 번체 컬러명 (해당 시) | 啡色 |
| color_name_zh_cn | 간체 컬러명 (해당 시) | 棕色 |
| pantone_code | 팬톤 코드 | P17548 |
| coach_p_code | Coach P코드 | P15164 |
| coach_cmp | Coach CMP (T코드+P코드) | T-79788-88-P15164 |
| pu_color_code | PU backing 컬러 코드 | BLACK 001 |
| season_introduced | 최초 도입 시즌 | FA FY27 |
| season_expiry | 유효 만료 시즌 (MK=4시즌) | SP FY29 |
| status | ACTIVE / CARRY_OVER / EXPIRED / ARCHIVED | |

#### Entity: BusinessPartner (거래 상대방)

SP(고객), 공장(공급자), 포워더, FULIN을 **하나의 테이블**로 통합 관리. 자기참조(parent_id)로 그룹→법인→공장 계층 표현.

| 속성 | 설명 | 예시 |
|------|------|------|
| bp_id | PK | BP-001 |
| bp_type | CUSTOMER / SUPPLIER / FACTORY / FORWARDER / INTERNAL | CUSTOMER |
| bp_level | GROUP / ENTITY / FACTORY | GROUP |
| parent_bp_id (FK) | 상위 거래처 | (SUPERL 그룹 → SUPERL CAM) |
| legal_name | 정식 법인명 | SUPERL (CAMBODIA) CO., LTD. |
| kr_display_name | 한국 표기 | SUPERL(CAMBODIA) |
| vn_display_name | VN 표기 | SUPERL CAM |
| country | 국가 | KH |
| address | 주소 | |
| currency | 기본 거래 통화 | USD / KRW |
| payment_terms | 결제 조건 | TT_60 / TT_90 / TT_30 / TT_BEFORE |
| solto_vendor_code | 솔토 벤더코드 | 000400_085 |
| po_prefix | PO# 접두어 | EH |
| material_code_system | SP Material Code 체계 | TPMK / LFAB / S02_TE / FABMKS |
| fob_port | FOB 기준 항구 | BUSAN / HCM / FUZHOU |
| tax_id | 사업자번호 / Tax Code | 120-88-06572 / 02 00109445 002 |
| brands | 거래 브랜드 (복수) | Coach,MK,KS |
| has_own_erp | 자체 ERP 보유 여부 | true (시몬느) |

**관계**:
- BP 1 ↔ N BP (self-referential: 그룹→법인→공장)
- BP 1 ↔ N SalesOrder (SP=고객)
- BP 1 ↔ N ProductionOrder (Factory=공급)
- BP 1 ↔ N ShippingSchedule (포워더)

#### Entity: Factory (공장 — BP의 서브타입)

BP에서 bp_type=FACTORY인 레코드의 확장 속성.

| 속성 | 설명 | 예시 |
|------|------|------|
| bp_id (FK) | BusinessPartner PK | |
| factory_code | 솔토 내부 공장코드 | W(유성) / M(씨원) / S(CNS) / FL(FULIN) |
| location | KR / VN | KR |
| has_test_lab | 자체 시험소 보유 | false(KR) / true(FULIN Audited) |
| lab_certification | 시험소 인증 | Tapestry Audited Lab |
| order_list_format | 오더리스트 방식 | DELTA(유성) / SNAPSHOT(씨원) |
| order_list_columns | 컬럼 수 | 12(유성) / 29(씨원) |

#### Entity: Forwarder (포워더 — BP의 서브타입)

| 속성 | 설명 | 예시 |
|------|------|------|
| bp_id (FK) | | |
| forwarder_code | 포워더 코드 | FV/MP / AWOT / ASI / EUSU |
| service_area | 주요 서비스 지역 | VN기본 / KR항공 / 캄보디아 / 인도네시아 |

#### Entity: PriceList (가격표)

| 속성 | 설명 | 예시 |
|------|------|------|
| price_list_id | PK | PL-001 |
| price_list_type | SELLING / BUYING / FOB / CNF / TRANSFER / FDS | SELLING |
| currency | 통화 | USD / KRW |
| valid_from | 유효 시작 | 2026-01-01 |
| valid_to | 유효 종료 | 2026-06-30 (FDS: 6개월) |

#### Entity: PriceListItem (가격표 항목)

| 속성 | 설명 | 예시 |
|------|------|------|
| price_list_id (FK) | 가격표 | PL-001 |
| item_id (FK) | 아이템 | SOLTO-001 |
| bp_id (FK, nullable) | 거래처 (특정 SP 전용가 시) | |
| destination_country | 목적지 국가 (CNF 가격용) | KR / VN / PH / CAM (18개국) |
| incoterm | 무역 조건 | FOB / CNF_SEA / CNF_AIR / EXW |
| price | 단가 | 10.2 |
| min_qty | 최소 수량 | |

**3가지 가격 관계** (MKO-006에서 확인된 미정리 과제):
- Factory Price (공장 매입가): $7.25 (MKO-006)
- Weekly Buying (위클리 매입가): $13.02 (MKO-001)
- FDS FOB (대외 판매가): $8.55 (MKD-015)

→ Factory ≠ Buying ≠ Selling의 관계를 PriceList 타입으로 구분

#### Entity: ShippingSchedule (SP별 물류 마스터)

| 속성 | 설명 | 예시 |
|------|------|------|
| bp_id (FK) | SP | D'LUXE BATAAN |
| destination | 목적지 | PH |
| cutoff_day | 마감 요일 | MON |
| cutoff_time | 마감 시간 | 11:00 |
| etd_day | 출발 요일 | WED |
| transit_days | 운송 소요일 | 3 |
| forwarder_id (FK) | 포워더 | FV/MP |

출처: VNS-017 (25개 포워더, SP별 Cut-off+ETD+T/T)

#### Entity: VesselSchedule (월별 선박 스케줄)

| 속성 | 설명 |
|------|------|
| vessel_id | PK |
| month | 대상 월 (2026-04) |
| route | 항로 |
| vessel_name | 선명 |
| etd | 출발일 |
| eta | 도착일 |
| forwarder_id (FK) | 포워더 |

출처: VNS-017 VESSEL IN APR/MAR/FEB 시트

#### Entity: SoltoEntity (솔토 법인)

| 속성 | 설명 | 예시 |
|------|------|------|
| entity_id | PK | SOLTO_KR / SOLTO_KR_PERSONAL / SKS_VN |
| legal_name | 법인명 | SOLTO INDUSTRIES CO., LTD. |
| entity_type | CORPORATION / PERSONAL / VN_DTP | CORPORATION |
| currency | 기능 통화 | KRW / VND |
| tax_id | 사업자번호 | 120-88-06572 |
| bank_account | 계좌번호 | 311-062859-56-00015 |
| routing_rule | 자동 선택 규칙 | 해외=법인, 국내=개인 |

---

### 2.2 Sales 도메인

#### Entity: SalesOrder (수주 오더 = 위클리 1행)

위클리의 각 행이 하나의 SalesOrder. **솔토 ERP의 핵심 트랜잭션**.

| 속성 | 설명 | 예시 |
|------|------|------|
| order_id | PK | SO-2026-001234 |
| brand (FK→lu_brands) | 브랜드 | COACH / MK / KS / DOMESTIC / (확장 가능) |
| sp_id (FK) | 거래선 (=위클리 FACTORY NAME/FG vendor) | DLUXE BATAAN |
| item_id (FK) | 아이템 | SOLTO-001 |
| color_id (FK) | 컬러 변형 | CLR-001 |
| po_number | SP PO번호 | 1300023398CCHTE B |
| order_qty_m | 오더 수량 (미터) | 110 |
| open_qty_m | 잔여 수량 | 0 |
| unit | 단위 | M / YD |
| order_date | PO 발행일 | 2026-01-26 |
| confirmed_xmill | 확정 출고일 | 2026-02-20 |
| sp_request_date | SP 요청 납기 | 2026-02-13 |
| plan_month | 계획월 | 2026 APR PLAN |
| season | 시즌 | FA FY27 |
| division | 사업부 (MK) | OUTLET / MAINLINE / CUTUP |
| order_type | 오더 타입 | BLANKET / MTO / PROJECT |
| selling_price | 판매 단가 (USD) | 10.2 |
| buying_price | 매입 단가 (KRW or USD) | 7,250 |
| factory_id (FK) | 배정 공장 | 유성 / 씨원 / FULIN |
| ship_mode | 운송 방식 | SEA / AIR / COURIER |
| ship_to_country | 목적지 국가 | PH |
| invoice_number | 인보이스 번호 | ST-26-K108 |
| pi_issued | PI 발행 여부 | true/false |
| pi_issued_date | PI 발행일 | |
| tc_number | TC 인증번호 | 00168221Y9M300 |
| stpo_number | STPO 번호 (Coach) | STPO-25-440 |
| ml_flag | ML 사용 여부 | true/false |
| ml_source | ML 출처 | "left from Q3 FY26" |
| physical_test | 물리 테스트 결과 | PASS / FAIL / PENDING |
| development_status | 개발 상태 | |
| status | 오더 상태 | DRAFT / CONFIRMED / IN_PRODUCTION / READY_TO_SHIP / PARTIALLY_SHIPPED / SHIPPED / CLOSED / CANCELLED |
| packing_status | VN 패킹 상태 | PENDING / PACKED / SHIPPED |

**관계**:
- SalesOrder N ↔ 1 Item
- SalesOrder N ↔ 1 BusinessPartner (SP)
- SalesOrder 1 ↔ N ShipmentLine
- SalesOrder 1 ↔ N OrderEvent (상태 변경 이력)

#### Entity: OrderEvent (오더 상태 변경 이력)

| 속성 | 설명 |
|------|------|
| order_id (FK) | 오더 |
| from_status | 이전 상태 |
| to_status | 새 상태 |
| event_type | 이벤트 유형 (CREATED / QTY_CHANGED / FACTORY_ASSIGNED / SHIPPED 등) |
| event_timestamp | 발생 시간 |
| user_id | 처리자 |
| delta_detail | 변경 내용 ("100-5" 형태, INT-003 #19) |

---

### 2.3 Production 도메인

#### Entity: ProductionOrder (생산 발주 = STPO)

| 속성 | 설명 | 예시 |
|------|------|------|
| po_id | PK | STPO-25-440 |
| factory_id (FK) | 공장 | 유성 / FULIN |
| item_id (FK) | 아이템 | |
| color_id (FK) | 컬러 | |
| total_qty_m | 총 발주 수량 | 1000 |
| stock_qty_m | 재고 우선 소진분 | 200 |
| lot1_qty_m | 1차 LOT | 500 |
| lot2_qty_m | 2차 LOT | 300 |
| status | DRAFT / ISSUED / IN_PRODUCTION / COMPLETED | |
| issued_by | 발행자 (KR: Stanley) | |
| vn_handler | VN 처리자 (Jamie) | |

#### Entity: ProductionLot (생산 차수)

| 속성 | 설명 |
|------|------|
| lot_id | PK |
| production_order_id (FK) | STPO |
| lot_number | 1차 / 2차 / 재고 |
| qty_m | 수량 |
| status | PLANNED / IN_PROGRESS / COMPLETED |
| process_status | 씨원: 출고완료/검사완료/AIR |
| post_processing_date | 후처리 날짜 |

#### Entity: FilmOrder (전사지 발주)

| 속성 | 설명 |
|------|------|
| film_order_id | PK |
| item_id (FK) | 대상 아이템 |
| film_type | PVC / PU / GP4 |
| qty_m | 수량 |
| destination | VN / KR |
| tracking_number | 추적번호 |
| status | ORDERED / SHIPPED / RECEIVED |
| erica_invoice_ref | Erica 인보이스 참조 |

#### Entity: InkInventory (잉크 재고 — VN Design팀)

| 속성 | 설명 |
|------|------|
| machine_id | 인쇄기 ID (Machine 1/3/6/7) |
| ink_color | C/M/Y/BK/LC/LM/R |
| quantity_box | 잔량 (box) |
| week | 주차 |
| snapshot_date | 측정일 |

#### Entity: MLInventory (Market Leftover 재고)

| 속성 | 설명 |
|------|------|
| ml_id | PK |
| item_id (FK) | 아이템 |
| color_id (FK) | 컬러 |
| factory_id (FK) | 공장 (FULIN or KR) |
| season | 발생 시즌 |
| original_po_qty_m | 원 PO 수량 |
| used_qty_m | 사용 수량 |
| remaining_qty_m | 잔여 = ML 수량 |
| recolor_possible | 리컬러 가능 여부 (FULIN 판단) |
| recolor_target_season | 리컬러 목표 시즌 |
| recolor_cost | 리컬러 비용 |
| status | ACTIVE / RECOLORED / CONSUMED / WRITTEN_OFF |

---

### 2.4 Logistics 도메인

#### Entity: Shipment (출하)

| 속성 | 설명 |
|------|------|
| shipment_id | PK |
| shipment_type | KR_EXPORT / VN_EXPORT / KR_DOMESTIC / VN_SAMPLE / FILM / **CPS_COMPENSATION** |
| entity_id (FK) | 발행 법인 (도착지에 따라 자동 결정) |
| sp_id (FK) | 수화인 SP |
| account_bp_id (FK) | 청구처 (≠수화인 가능, VNS-015) |
| brand | COACH / MK / KS |
| etd | 출발 예정일 |
| eta | 도착 예정일 (= ETD + T/T) |
| actual_ship_date | 실제 출하일 |
| ship_mode | SEA / AIR / COURIER |
| forwarder_id (FK) | 포워더 |
| bl_type | SURRENDER / ORIGINAL |
| on_behalf_of | 3자 무역 시 "ON BEHALF OF SOLTO" |
| freight_terms | COLLECT / PREPAID |
| status | BOOKING_REQUESTED / PACKED / SHIPPED / DELIVERED |

#### Entity: Invoice (인보이스)

| 속성 | 설명 |
|------|------|
| invoice_id | PK |
| invoice_number | ST-YY-[K/V/G/0]### | 
| invoice_type | K(KR해외) / V(VN) / G(국내거래명세표) / 0(전사지) |
| shipment_id (FK) | 출하 |
| entity_id (FK) | 발행 법인 |
| sp_id (FK) | 청구 대상 |
| invoice_date | 발행일 |
| currency | USD / KRW |
| total_amount | 총액 |
| description_of_goods | 품목명 ("WOVEN FABRIC" 등) |
| remark | 비고 ("2026 APR PLAN" 등) |
| payment_due_date | 결제 기한 (= invoice_date + payment_terms) |
| status | DRAFT / ISSUED / SENT / PAID / OVERDUE |

#### Entity: DocumentReference (문서 간 참조)

어떤 문서든 다른 문서와 연결 가능한 범용 참조 테이블.

| 속성 | 설명 |
|------|------|
| source_doc_type | SALES_ORDER / PRODUCTION_ORDER / SHIPMENT / INVOICE / BS / NC |
| source_doc_id | 원본 문서 ID |
| target_doc_type | 대상 문서 유형 |
| target_doc_id | 대상 문서 ID |
| ref_type | CREATED_FROM / INVOICED_BY / COMPENSATED_BY / CLOSED_BY |

---

### 2.5 Finance 도메인

#### Entity: BuyingSelling (B&S)

| 속성 | 설명 |
|------|------|
| bs_id | PK |
| invoice_id (FK) | 연결 인보이스 |
| bs_region | KR / VN |
| brand | COACH / MK / KS |
| item_id (FK) | 아이템 |
| qty_m | 수량 |
| buying_amount | 매입액 |
| buying_currency | 매입 통화 (KR: KRW, VN: USD) |
| selling_amount | 매출액 |
| selling_currency | 매출 통화 (USD) |
| margin | 마진 (= selling - buying × 환율) |
| exchange_rate | 적용 환율 |

#### Entity: Receivable (매출채권 = 물품대 입금)

| 속성 | 설명 |
|------|------|
| receivable_id | PK |
| invoice_id (FK) | 인보이스 |
| sp_id (FK) | SP |
| amount | 청구액 |
| currency | 통화 |
| due_date | 결제 기한 |
| status | OPEN / PARTIALLY_PAID / PAID / OVERDUE |

#### Entity: Payment (결제)

| 속성 | 설명 |
|------|------|
| payment_id | PK |
| receivable_id or payable_id (FK) | 대상 채권/채무 |
| payment_date | 결제일 |
| amount | 결제액 |
| currency | 통화 |

#### Entity: DebitNote (VN→KR 내부 비용)

| 속성 | 설명 | 예시 |
|------|------|------|
| debit_note_id | PK | |
| note_type | DTP_SAMPLE / DTP_BULK / DESIGN / RECOLOR | VND-004/005/007, VNP-007 |
| from_entity | 청구 법인 | SKS_VN |
| to_entity | 피청구 법인 | SOLTO_KR |
| amount | 금액 | |
| period | 대상 기간 | 2026-02 |

---

### 2.6 Development 도메인

#### Entity: ColorTrial (컬러 트라이얼)

| 속성 | 설명 |
|------|------|
| trial_id | PK |
| item_id (FK) | 아이템 |
| color_id (FK) | 컬러 |
| brand | COACH / MK / KS |
| season | 시즌 |
| dev_stage | Coach: PROTO / LINE_OPENING / DP2 / MW (4단계, COD-004) |
| trial_number | 차수 (1st/2nd/3rd L/DIP) |
| trial_type | LAB_DIP(Coach) / ETD(MK) |
| requester | 요청자 (Christii 등) |
| approver | 승인자 (Jay/Tiffany 등) |
| status | SUBMITTED / APPROVED / APPROVED_WITH_COMMENTS / REJECTED / CARRY_OVER |
| comment | 코멘트 (Base/Tonal Dots/Optic White) |
| sent_date | 발송일 |
| eta | 도착 예정 |

#### Entity: BulkSubmission (벌크 제출)

| 속성 | 설명 |
|------|------|
| submission_id | PK |
| item_id (FK) | |
| color_id (FK) | |
| season | |
| purpose | BULK_REFERENCE / CUTTINGS_FOR_CO / 2ND_SUBMISSION / 3RD_SUBMISSION |
| mk_comment | MK 바이어 피드백 ("OK" 등) |
| tracking_number | 운송장 (NSE #6701426) |
| sent_date | 발송일 |
| extra_20_pct | +20% 추가 여부 (No need / Done) |

#### Entity: FabricDetailSheet (FDS — MK 대외 사양서)

| 속성 | 설명 | 예시 |
|------|------|------|
| fds_id | PK | |
| item_id (FK) | 아이템 | |
| article_name | MK Article Name | MK SIG SEMI LUX SM (Outlet) |
| ex_fty_price | 공장 출고가 | $8.55 |
| fob_price | FOB 가격 (BUSAN) | $8.55 |
| cnf_prices | 목적지별 CNF 가격 (18개국) | $8.59~$15.66 |
| price_validity_months | 가격 유효기간 | 6 |
| valid_from | 유효 시작 시즌 | SP'26~ |

출처: MKD-015. **Selling 가격의 원천 = Development팀이 FDS에서 설정** (MKO-011).

#### Entity: SampleOrder (샘플 오더 — Coach)

| 속성 | 설명 |
|------|------|
| sample_id | PK |
| sr_number | Sample Request 번호 (SR0055098) |
| po_code | PO코드 (PS4BD1055-2) |
| item_id (FK) | |
| color_id (FK) | |
| season | LO SPFY26 |
| sp_id (FK) | |
| allocation_status | DONE / PENDING |
| ecv_updated | ECV 업데이트 여부 |
| sr_stock | SR 기준 재고 |
| actual_stock | 실재고 |

---

### 2.7 Quality 도메인

#### Entity: TestResult (테스트 결과)

| 속성 | 설명 |
|------|------|
| test_id | PK |
| item_id (FK) | |
| color_id (FK) | |
| brand | COACH / MK / KS |
| test_category | PHYSICAL / CHEMICAL / FW |
| trial_number | 트라이얼 차수 |
| test_lab | SGS / FULIN / KR_FACTORY |
| report_number | SGS: VNSL+날짜코드 / FULIN: FL26/01 |
| request_date | 요청일 |
| issue_date | 발행일 (요청→발행 약 9일) |
| abrasion_taber | PASS / FAIL |
| bally_flex | PASS / FAIL |
| tong_tear | PASS / FAIL |
| color_fastness_crocking | PASS / FAIL |
| color_fastness_water | PASS / FAIL |
| phenollic_yellowing | PASS / FAIL (VN만) |
| overall_result | PASS (= 전항목 PASS) / FAIL |

#### Entity: NonConformance (부적합 — NC)

| 속성 | 설명 |
|------|------|
| nc_id | PK |
| nc_stage | PRE_SHIPMENT(FULIN검수) / POST_SHIPMENT(SP클레임) |
| order_id (FK) | 원 오더 |
| brand | |
| sp_id (FK) | |
| nc_code | ARTICLE / COLOR / DEFECT |
| nc_details | 상세 설명 |
| defective_qty_m | 불량 수량 |
| grade_a_qty_m | 양품 수량 |
| cps_qty_m | 보상 수량 |
| cps_cutoff_date | 보상 마감일 |
| cps_ship_mode | 보상 운송 |
| cps_invoice_id (FK) | 보상 인보이스 |
| informed_sp_date | SP 통보일 |
| gmail_link | 클레임 이메일 링크 (INT-007 #59) |
| status | OPEN / CPS_PENDING / CPS_SHIPPED / CLOSED |

#### Entity: Inspection (검사)

| 속성 | 설명 |
|------|------|
| inspection_id | PK |
| shipment_id (FK) | 출하 |
| inspector | FULIN / 4POINT(KR) |
| inspection_date | |
| result | PASS / FAIL / CONDITIONAL |
| remarks | |

---

## 3. Cross-Cutting 관심사

도메인 경계를 가로지르는 4가지 핵심 관심사.

### 3.1 ML (Market Leftover)

**관여 도메인**: Master Data(규칙) → Production(재고 실사/리컬러) → Sales(ML 사용 태깅) → Finance(리컬러 비용)

```
[Master Data] ML 규칙: <300m=전량, 300~1000=5%, 1000~3000=3%
     ↓
[Production] 시즌 종료 → FULIN/KR 재고 실사 → MLInventory 생성
     ↓ 
     ├→ 리컬러 가능? (FULIN 판단) → [Production] RecolorOrder → [Finance] DebitNote
     └→ 리컬러 불가 → [Sales] SalesOrder.ml_flag=true → ML 우선 소진
     ↓
[Sales] 출하 시 SOURCE = "ML use" → [Finance] B&S에 반영
```

**위험**: 현재 ML이 3개 파일에 3중 입력 → ERP에서 MLInventory 단일 테이블로 통합

### 3.2 Description 정규화

**관여 도메인**: Master Data(ItemAlias) → Sales(PO파싱→위클리 매핑)

```
[외부] SP PO 수신 (30+ 다른 양식)
     ↓
[Sales] PO 파싱 → SP Description 추출
     ↓
[Master Data] ItemAlias 조회 → 내부 item_id 매핑
     ↓
[Sales] SalesOrder에 item_id + color_id 자동 입력
```

**정규화 기준 주체 = MK 개발팀** (Development 도메인이 Master Data에 피드)

### 3.3 3자 무역 (Switched B/L)

**관여 도메인**: Logistics(Switched B/L) → Finance(CONTRACT FILE, 세무 신고)

```
[Logistics] VN 출하: FULIN "ON BEHALF OF SOLTO"
     ├→ Switched B/L 발행
     ├→ Invoice: Shipper=FULIN, Seller=SOLTO
     └→ [Finance] CONTRACT FILE 생성 (세무사 3개월 제출)
```

**Entity 자동 결정**: 도착지 국가에 따라 법인(해외)/개인(국내) 자동 선택

### 3.4 NC (Non-Conformance)

**관여 도메인**: Quality(NC 발견) → Logistics(보상 출고) → Finance(보상 인보이스/B&S)

```
[Quality] NC 발견 (출하전 FULIN / 출하후 SP)
     ↓
[Quality] NC 등록 → CPS 수량 결정
     ↓
[Logistics] 보상 출고 → 보상 인보이스 발행
     ↓
[Finance] 보상 B&S 라인 추가 → 물품대 반영
```

---

## 4. 용어 사전 (Glossary)

| 용어 | 한국어 | 영어 | 베트남어(참고) | 설명 |
|------|--------|------|------------|------|
| 위클리 | 위클리 | Weekly | | 오더 마스터 파일. 솔토 ERP의 핵심 = SalesOrder 테이블 |
| STPO | 발주서 | Solto Purchase Order | | 솔토 → 공장 발주. STPO-YY-NNN 형식 |
| RMPO | 원자재 PO | Raw Material PO | | Coach가 솔토에 발행하는 PO |
| CMP | 복합키 | Composite Material+P-code | | T-코드 + P-코드 = Coach 아이템×컬러 유일식별자 |
| ML | 잔여재고 | Market Leftover | | MOQ 초과 생산분. 시즌 종료 후 남은 재고 |
| B&S | 바잉앤셀링 | Buying & Selling | | 매입/매출 비교 보고서. CEO 핵심 KPI |
| NC | 부적합 | Non-Conformance | | 품질 불량. CPS(보상) 프로세스 연결 |
| CPS | 보상 | Compensation | | NC 발생 시 대체 출고 |
| L/DIP | 랩딥 | Lab Dip | | Coach 컬러 트라이얼 정식 명칭 |
| STD | 스탠다드 | Standard | | 컬러/소재 기준 (실물 카드) |
| FDS | | Fabric Detail Sheet | | MK 대외용 원단 사양서. 가격/스펙 포함 |
| PI | | Proforma Invoice | | 선발행 인보이스 (수주 확인용) |
| ETD | | Estimated Time of Departure | | 출발 예정일 |
| ETA | | Estimated Time of Arrival | | 도착 예정일 (= ETD + T/T) |
| T/T | 운송소요일 | Transit Time | | 출발→도착 소요 일수 |
| TC | 거래인증서 | Transaction Certificate | | 환경/재활용 인증서 |
| DTP | | Digital Transfer Printing | | 전사지 인쇄 (디지털 전사 인쇄) |
| GW | 총중량 | Gross Weight | | |
| CBM | 부피 | Cubic Meter | | |
| FOB | | Free On Board | | 출발항까지 솔토 책임 |
| CNF | | Cost and Freight | | 도착항까지 운임 포함 |

---

## 5. 역검증 체크리스트

D01 작성 후, S01~S08의 모든 데이터 포인트가 이 도메인 모델에 포함되었는지 확인.

| S문서 | 핵심 데이터 포인트 | D01 반영 |
|-------|----------------|---------|
| S01 아이템 | common_name, 20+ 스펙 필드, 6+ 코드 체계 | ✅ Item + ItemAlias |
| S01 SP | 그룹→법인→공장, 8개 그룹, 코드체계 | ✅ BusinessPartner (self-ref) |
| S01 HS코드 | 6종 HS코드 공존 | ✅ Item.hs_code + 알림 로직 |
| S01 컬러 | CMP, 다국어, Pantone, PU COLOR CODE | ✅ ColorVariant |
| S01 ML | 규칙 3단계, KR+VN, 리컬러, 3중입력 | ✅ MLInventory + Cross-cutting |
| S01 법인 | 법인/개인/SKS, 도착지별 자동 구분 | ✅ SoltoEntity |
| S01 포워더 | 25개, 서비스 지역 | ✅ Forwarder |
| S01 물성 | 두께별 롤규격, M/roll, KG/M | ✅ Item.m_per_roll 등 |
| S02 위클리 | 34컬(Coach)/32컬(MK), 브랜드별 차이 | ✅ SalesOrder 통합 |
| S02 파생문서 | PI/B&S/인보이스/라벨/Projection 등 | ✅ 각 엔티티로 분리 |
| S02 오더상태 | DRAFT→CONFIRMED→SHIPPED→CLOSED | ✅ SalesOrder.status + OrderEvent |
| S03 KR공장 | 유성/씨원/CNS, 델타/스냅샷 | ✅ Factory + ProductionOrder |
| S03 FULIN | backing 별도, STPO→LOT | ✅ ProductionOrder + ProductionLot |
| S03 전사지 | 선우테크→FULIN, DTP, 잉크 | ✅ FilmOrder + InkInventory |
| S04 출하 | KR/VN 경로, 3자무역, Switched B/L | ✅ Shipment |
| S04 인보이스 | K/V/G/0 코드, Account≠Consignee | ✅ Invoice |
| S04 물류 | Cutoff/ETD/T/T, 25개 포워더 | ✅ ShippingSchedule |
| S05 B&S | KR(원화/달러)/VN(달러/달러), 마진 | ✅ BuyingSelling |
| S05 물품대 | 매출채권/매입채무, 256컬럼→DB | ✅ Receivable + Payment |
| S05 DebitNote | VN→KR 내부비용 3종 | ✅ DebitNote |
| S06 개발 | MK/Coach 트라이얼, 승인, STD | ✅ ColorTrial + BulkSubmission |
| S06 샘플 | SR#, 이중재고, 시즌별 사용량 | ✅ SampleOrder |
| S06 NC | 2단계, NC code, CPS, GRADE A | ✅ NonConformance |
| S06 테스트 | 5+1항목, SGS/FULIN, 파이프라인 | ✅ TestResult |
| S06 TC/ESG | TC번호, Earth Protex, 재활용 | ✅ Item.is_recycled + SalesOrder.tc_number |
| S06 FDS | 18개국 CNF 가격, 유효기간 | ✅ FabricDetailSheet |
| S06 Coach 4단계 | Proto→LO→DP2→MW | ✅ ColorTrial.dev_stage |
| S04 VESSEL | 월별 선박 스케줄 | ✅ VesselSchedule |
| S07 담당자 | KR 8+, VN 14+, MK NY, FULIN | (D03에서 상세화) |
| S07 시스템 | ECV/RMS/MISA | (D05에서 연동 설계) |
| S08 SP그룹 | 8개 그룹 상세, 코드/PO# | ✅ BusinessPartner + ItemAlias |

---

## 6. 이 문서의 출처

| 영역 | 근거 S문서 |
|------|---------|
| Master Data 엔티티 | S01 전체 |
| Sales 엔티티 | S02 전체 |
| Production 엔티티 | S03 전체 |
| Logistics 엔티티 | S04 전체 |
| Finance 엔티티 | S05 전체 |
| Development 엔티티 | S06 §1, §4 |
| Quality 엔티티 | S06 §2, §3 |
| Cross-cutting | S01 §5(ML), S02 §3(정규화), S04 §3(3자무역), S06 §3(NC) |
| ERP 패턴 | DDD Bounded Context, Event Storming, customer_item_aliases(SAP), document_references, 3-currency model |
