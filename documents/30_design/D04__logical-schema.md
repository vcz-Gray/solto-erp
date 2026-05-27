# D04: 논리 데이터 스키마

> **목적**: D01 엔티티를 실제 테이블/필드/관계/제약조건으로 구체화한다.
> **원칙**: D01의 모든 속성이 빠짐없이 반영되어야 한다. D02의 모든 상태 전환이 지원되어야 한다. D03의 CRUD가 가능해야 한다.
> **표기법**: 논리 스키마 (DBMS 독립). PK/FK/NOT NULL/ENUM/DEFAULT 명시. 물리 스키마(인덱스/파티션)는 구현 단계에서.
> **ENUM 정책** (D04a 참조): 확장 가능한 필드 18종은 **code_master 테이블 1개**로 통합 관리. 상태 머신/이진값/물리 상수 15종은 ENUM 유지.
> **테이블 총수**: 기존 44 + code_master 1 = **45개**

---

## 1. Master Data 도메인

### 1.1 items (아이템 마스터)

```sql
CREATE TABLE items (
  item_id           VARCHAR(20)   PRIMARY KEY,    -- 'SOLTO-001' (내부 자동 채번)
  common_name       VARCHAR(200)  NOT NULL,       -- '솔토 내부 통칭' (VNP-014)
  material_type     ENUM('PVC','PU','GP4')  NOT NULL,
  thickness_mm      DECIMAL(4,2),                 -- 1.15
  weight_gsm        INT,                          -- 880
  full_width_cm     DECIMAL(5,1),                 -- 142.0
  cutable_width_cm  DECIMAL(5,1),                 -- 139.5
  composition       VARCHAR(500),                 -- 'PVC 89.4%, Polyester 9.6%, PU 1%'
  backing_type      VARCHAR(50),                  -- 'FELT' / 'NON WOVEN' / 'CANVAS'
  backing_code      VARCHAR(20),                  -- 'XS7803' (VNP-014)
  film_code         VARCHAR(50),                  -- 전사지 코드, NULL=솔리드 (VNP-014)
  pattern_scale     VARCHAR(20),                  -- '10.6cm' / '21.33cm' (JUMBO)
  has_script        ENUM('WITH_SCRIPT','NO_SCRIPT') DEFAULT NULL,
  hs_code           VARCHAR(20)   NOT NULL,       -- '39211200'(PVC) / '39211391'(PU)
  country_of_origin VARCHAR(10)   NOT NULL,       -- 'KR' / 'VN'
  is_recycled       BOOLEAN       DEFAULT FALSE,
  old_cm_number     VARCHAR(20),                  -- 재활용 전환 전 T-코드
  new_cm_number     VARCHAR(20),                  -- 재활용 전환 후 T-코드
  moq_sample_m      INT           DEFAULT 50,
  moq_production_m  INT           DEFAULT 300,    -- ML 규칙 기준점
  lead_time_sample_weeks  INT     DEFAULT 3,
  lead_time_production_weeks INT  DEFAULT 5,
  pdt_leadtime_weeks INT,                         -- PDT 리드타임 (VNP-014)
  m_per_roll        DECIMAL(5,1),                 -- 두께별 다름: 25/30/50
  kg_per_roll       DECIMAL(6,2),                 -- 34.8
  kg_per_m          DECIMAL(6,3),                 -- 1.392
  status            ENUM('ACTIVE','ARCHIVED','DISCONTINUED') DEFAULT 'ACTIVE',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
-- 비즈니스 규칙: status='ARCHIVED'인 아이템은 삭제 금지 (INT-002 #11)
```

### 1.2 item_aliases (거래선별 아이템 이름 매핑)

```sql
CREATE TABLE item_aliases (
  alias_id          BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  context_type      ENUM('BRAND','SP','INTERNAL') NOT NULL,
  context_id        VARCHAR(50)   NOT NULL,       -- 'Coach' / 'MK' / 'JS' / 'PUNGKOOK'
  alias_code        VARCHAR(100),                 -- 'T-79788-88' / 'FABMKS0000351'
  alias_name        VARCHAR(500),                 -- 'Softer1.15mm10.6cm...' / 'MK SIG SM'
  alias_type        ENUM('CM_NUMBER','TPMK','LFAB','S02_TE','FABMKS','BOM',
                         'ARTICLE_NO','MK_WEEKLY','MK_ARTICLE','PO_DESC') NOT NULL,
  is_primary        BOOLEAN       DEFAULT FALSE,  -- 해당 context의 대표 alias
  UNIQUE KEY uk_alias_lookup (context_type, context_id, alias_code),
  INDEX idx_item (item_id),
  INDEX idx_alias_code (alias_code)
);
-- 핵심 테이블: PO 파싱 시 alias_code로 item_id를 역매핑
-- LFAB 주의: 동일 item_id에 컬러별 다른 LFAB 코드 → color_id FK 추가 고려
-- → 컬러 종속 alias는 color_variant_aliases 별도 테이블로 분리
```

### 1.3 color_variants (컬러 변형)

```sql
CREATE TABLE color_variants (
  color_id          VARCHAR(20)   PRIMARY KEY,    -- 'CLR-001'
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_name_en     VARCHAR(200)  NOT NULL,       -- 'BROWN/KAHKI'
  color_name_zh_tw  VARCHAR(200),                 -- '啡色' (번체)
  color_name_zh_cn  VARCHAR(200),                 -- '棕色' (간체)
  pantone_code      VARCHAR(20),                  -- 'P17548'
  coach_p_code      VARCHAR(20),                  -- 'P15164'
  coach_cmp         VARCHAR(50),                  -- 'T-79788-88-P15164' (복합키)
  pu_color_code     VARCHAR(30),                  -- 'BLACK 001' (PU backing 컬러)
  season_introduced VARCHAR(20),                  -- 'FA FY27'
  season_expiry     VARCHAR(20),                  -- 'SP FY29' (MK: 4시즌 유효)
  status            ENUM('ACTIVE','CARRY_OVER','EXPIRED','ARCHIVED') DEFAULT 'ACTIVE',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_item (item_id),
  INDEX idx_cmp (coach_cmp),
  INDEX idx_p_code (coach_p_code)
);
```

### 1.4 color_variant_aliases (컬러 종속 코드 매핑)

```sql
-- LFAB 등 컬러별 다른 외부 코드를 관리
CREATE TABLE color_variant_aliases (
  cva_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  context_type      ENUM('SP','BRAND') NOT NULL,
  context_id        VARCHAR(50)   NOT NULL,       -- 'KH EXPORTS'
  alias_code        VARCHAR(100)  NOT NULL,       -- 'LFAB134800'
  alias_type        VARCHAR(30)   NOT NULL,       -- 'LFAB'
  UNIQUE KEY uk_cva (context_id, alias_code)
);
-- 예: LFAB134800 / LFAB44802 / LFAB75235 = 같은 아이템, 다른 컬러
```

### 1.5 business_partners (거래 상대방)

```sql
CREATE TABLE business_partners (
  bp_id             VARCHAR(20)   PRIMARY KEY,
  bp_type           ENUM('CUSTOMER','SUPPLIER','FACTORY','FORWARDER','INTERNAL') NOT NULL,
  bp_level          ENUM('GROUP','ENTITY','FACTORY') NOT NULL,
  parent_bp_id      VARCHAR(20)   REFERENCES business_partners(bp_id),  -- self-ref 계층
  legal_name        VARCHAR(300)  NOT NULL,
  kr_display_name   VARCHAR(100),                 -- 한국 위클리 표기
  vn_display_name   VARCHAR(100),                 -- VN 팀 표기
  country           VARCHAR(5)    NOT NULL,       -- ISO 3166-1 alpha-2
  address           TEXT,
  currency          VARCHAR(3)    DEFAULT 'USD',  -- ISO 4217
  payment_terms     ENUM('TT_30','TT_60','TT_90','TT_BEFORE','CUSTOM') DEFAULT 'TT_60',
  payment_terms_days INT,                         -- CUSTOM일 때 구체 일수
  solto_vendor_code VARCHAR(50),                  -- '000400_085'
  po_prefix         VARCHAR(20),                  -- 'EH'
  material_code_system ENUM('TPMK','LFAB','S02_TE','FABMKS','NONE'),
  fob_port          VARCHAR(30),                  -- 'BUSAN' / 'HCM'
  tax_id            VARCHAR(50),
  has_own_erp       BOOLEAN       DEFAULT FALSE,
  status            ENUM('ACTIVE','INACTIVE') DEFAULT 'ACTIVE',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_parent (parent_bp_id),
  INDEX idx_type (bp_type),
  INDEX idx_vendor_code (solto_vendor_code)
);
```

### 1.6 bp_brands (SP-브랜드 다대다 관계)

```sql
CREATE TABLE bp_brands (
  bp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER') NOT NULL,
  PRIMARY KEY (bp_id, brand)
);
-- VNS-017: 'COACH-MK-KS' 통합 거래 SP 존재
```

### 1.7 factory_details (공장 확장 속성)

```sql
CREATE TABLE factory_details (
  bp_id             VARCHAR(20)   PRIMARY KEY REFERENCES business_partners(bp_id),
  factory_code      VARCHAR(5)    NOT NULL UNIQUE,  -- 'W'(유성)/'M'(씨원)/'S'(CNS)/'FL'(FULIN)
  location          ENUM('KR','VN') NOT NULL,
  has_test_lab      BOOLEAN       DEFAULT FALSE,
  lab_certification VARCHAR(100),                 -- 'Tapestry Audited Lab'
  order_list_format ENUM('DELTA','SNAPSHOT','NONE'),
  order_list_columns INT
);
```

### 1.8 forwarder_details (포워더 확장 속성)

```sql
CREATE TABLE forwarder_details (
  bp_id             VARCHAR(20)   PRIMARY KEY REFERENCES business_partners(bp_id),
  forwarder_code    VARCHAR(20)   NOT NULL UNIQUE,  -- 'FV/MP' / 'AWOT'
  service_area      VARCHAR(100)                  -- 'VN기본' / 'KR항공'
);
```

### 1.9 price_lists (가격표 헤더)

```sql
CREATE TABLE price_lists (
  price_list_id     VARCHAR(20)   PRIMARY KEY,
  price_list_type   ENUM('SELLING','BUYING','FACTORY','FOB','CNF_SEA','CNF_AIR',
                         'EXW','TRANSFER','FDS') NOT NULL,
  currency          VARCHAR(3)    NOT NULL,       -- 'USD' / 'KRW'
  valid_from        DATE          NOT NULL,
  valid_to          DATE,
  description       VARCHAR(200),
  created_by        VARCHAR(50),
  INDEX idx_type_date (price_list_type, valid_from)
);
-- 3가지 가격 구분: FACTORY($7.25) / BUYING($13.02) / FDS($8.55)
```

### 1.10 price_list_items (가격표 항목)

```sql
CREATE TABLE price_list_items (
  pli_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  price_list_id     VARCHAR(20)   NOT NULL REFERENCES price_lists(price_list_id),
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  -- INT-011 §4.8 — 거래선 별 분기 제거 (deprecated). 거래선 차이는 surcharge 로 흡수.
  bp_id             VARCHAR(20)   REFERENCES business_partners(bp_id),  -- deprecated
  destination_country VARCHAR(5),                  -- CNF 가격용 (18개국) — 유지
  incoterm          ENUM('FOB','CNF_SEA','CNF_AIR','EXW','DDP'),         -- PI 표기용 유지
  price             DECIMAL(10,2) NOT NULL,
  -- INT-011 §4.8 — 수량 임계 제거 (surcharge 로 흡수). 컬럼은 호환 위해 유지.
  min_qty           INT,                                                  -- deprecated
  -- INT-011 §4.8 (마이그레이션 00055) — 인터뷰 화자 1 35:57 정정 반영
  -- 사용자 노출 컬럼: 아이템 / 가격 / 통화 / 인코텀즈 / 국가 / 메모 (총 6개)
  currency          VARCHAR(3),                    -- 행별 통화 (없으면 price_lists.currency, USD 디폴트)
  effective_date    DATE,                          -- 변경 시점 stamp (사용자 입력 X — INT-011 §4.8 "유효기간 의미 없음"). 자동 NOW().
  note              TEXT,                          -- 변경 사유 메모 (자유텍스트)
  created_by        UUID REFERENCES user_profiles(id),
  superseded_at     TIMESTAMPTZ,                   -- NULL = 활성, 값 = 갱신됨 (변경 시 옛 row 에 set)
  superseded_by     BIGINT REFERENCES price_list_items(pli_id),
  UNIQUE KEY uk_price (price_list_id, item_id, bp_id, destination_country, incoterm)
);
-- INT-011 §4.4 — 활성 단가 unique (같은 키 active=NULL 1개만)
CREATE UNIQUE INDEX idx_pli_active_unique
  ON price_list_items (price_list_id, item_id,
    COALESCE(destination_country, ''),
    COALESCE(incoterm, ''))
  WHERE superseded_at IS NULL;
```

**INT-011 §4 단가 변경 모델**
- 변경 시 새 row INSERT + 옛 row `superseded_at = NOW()` + `superseded_by = new pli_id`
- 활성 단가 = `superseded_at IS NULL`
- 히스토리 = `effective_date DESC` 전체 row
- audit_log 도 자동 기록 (이중 안전)

### 1.11 shipping_schedules (SP별 물류 마스터)

```sql
CREATE TABLE shipping_schedules (
  schedule_id       BIGINT        PRIMARY KEY AUTO_INCREMENT,
  bp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  destination       VARCHAR(50)   NOT NULL,       -- 'PH' / 'BATAAN' / 'CAM'
  cutoff_day        ENUM('MON','TUE','WED','THU','FRI','SAT','SUN') NOT NULL,
  cutoff_time       TIME,                         -- '11:00' (VNS-017: 시간까지 명시)
  etd_day           ENUM('MON','TUE','WED','THU','FRI','SAT','SUN') NOT NULL,
  transit_days_min  INT           NOT NULL,       -- 최소 T/T
  transit_days_max  INT,                          -- 최대 T/T (범위: 5~10일)
  forwarder_id      VARCHAR(20)   REFERENCES business_partners(bp_id),
  ship_mode         ENUM('SEA','AIR','COURIER') DEFAULT 'SEA',
  remark            VARCHAR(200),                 -- 'DIRECT SERVICE' / 'TO SURABAYA'
  UNIQUE KEY uk_schedule (bp_id, destination, ship_mode)
);
```

### 1.12 vessel_schedules (월별 선박 스케줄)

```sql
CREATE TABLE vessel_schedules (
  vessel_id         BIGINT        PRIMARY KEY AUTO_INCREMENT,
  year_month        VARCHAR(7)    NOT NULL,       -- '2026-04'
  route             VARCHAR(100),
  vessel_name       VARCHAR(100),
  etd               DATE          NOT NULL,
  eta               DATE,
  forwarder_id      VARCHAR(20)   REFERENCES business_partners(bp_id),
  INDEX idx_month (year_month)
);
```

### 1.13 solto_entities (솔토 법인)

```sql
CREATE TABLE solto_entities (
  entity_id         VARCHAR(30)   PRIMARY KEY,    -- 'SOLTO_KR' / 'SOLTO_KR_PERSONAL' / 'SKS_VN'
  legal_name        VARCHAR(300)  NOT NULL,
  entity_type       ENUM('CORPORATION','PERSONAL','VN_DTP') NOT NULL,
  functional_currency VARCHAR(3)  NOT NULL,       -- 'KRW' / 'VND'
  tax_id            VARCHAR(50),
  bank_account      VARCHAR(50),
  address           TEXT,
  routing_rule      VARCHAR(200)                  -- '해외=법인, 국내=개인'
);
```

---

## 2. Sales 도메인

### 2.1 sales_orders (수주 오더 = 위클리 1행)

```sql
CREATE TABLE sales_orders (
  order_id          VARCHAR(30)   PRIMARY KEY,    -- 'SO-2026-001234'
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER') NOT NULL,
  sp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  po_number         VARCHAR(50)   NOT NULL,       -- SP PO# (형식 SP마다 다름)
  order_qty_m       DECIMAL(10,1) NOT NULL,
  open_qty_m        DECIMAL(10,1) NOT NULL,       -- 잔여 수량
  unit              ENUM('M','YD') DEFAULT 'M',
  order_date        DATE,
  confirmed_xmill   DATE,                         -- 확정 출고일
  sp_request_date   DATE,                         -- SP 요청 납기
  actual_ship_date  DATE,
  plan_month        VARCHAR(30),                  -- '2026 APR PLAN'
  season            VARCHAR(20),                  -- 'FA FY27'
  division          ENUM('OUTLET','MAINLINE','CUTUP','OFF_PRICE'),  -- MK 전용
  order_type        ENUM('BLANKET','MTO','PROJECT') DEFAULT 'MTO',
  
  -- 가격 (INT-011 §4 단가 모델 = base + surcharge → final)
  base_price        DECIMAL(10,2),                -- 마스터 스냅샷 또는 PO override
  base_price_override BOOLEAN DEFAULT FALSE,      -- TRUE = 마스터와 다른 base 로 입력 (INT-011 §4.12)
  selling_price     DECIMAL(10,2),                -- = base_price + surcharge (final, USD)
  selling_currency  VARCHAR(3)    DEFAULT 'USD',
  buying_price      DECIMAL(10,2),                -- 매 PO 수동 입력 (INT-011 §4.12 — 마스터 X)
  buying_currency   VARCHAR(3),                   -- 'KRW' / 'USD'
  factory_price     DECIMAL(10,2),                -- 공장 매입가 (MKO-006)
  tooling_cost      DECIMAL(10,2) DEFAULT 0,      -- Coach 금형/도구 비용 (COO-001 col17)
  surcharge         DECIMAL(10,2) DEFAULT 0,      -- INT-011 §4 — 모든 변동성 흡수 (ML/MOQ/CIF/운임/환율). 음수 가능
  price_note        VARCHAR(500),                 -- 단가 메모. PO 헤더 surcharge_remark 와 동일 또는 라인별 사유
  -- Coach Final Price = selling_price(=Base) + tooling_cost + surcharge
  
  factory_id        VARCHAR(20)   REFERENCES business_partners(bp_id),  -- 배정 공장
  ship_mode         ENUM('SEA','AIR','COURIER'),
  ship_to_country   VARCHAR(5),
  ship_to_destination VARCHAR(100),               -- 'BATAAN' / 'CAM'
  
  -- 인보이스 연결
  invoice_number    VARCHAR(30),                  -- 'ST-26-K108'
  
  -- PI 관리
  pi_issued         BOOLEAN       DEFAULT FALSE,
  pi_issued_date    DATE,
  pi_number         VARCHAR(30),
  
  -- Coach 전용
  stpo_number       VARCHAR(30),                  -- 'STPO-25-440'
  tc_number         VARCHAR(30),                  -- TC 인증번호
  intro_blanket     VARCHAR(50),                  -- 'Intro & Blanket' 정보
  item_code         VARCHAR(50),                  -- Coach Item Code
  lead_time_weeks   INT,
  order_priority    VARCHAR(20),
  
  -- ML 관리
  ml_flag           BOOLEAN       DEFAULT FALSE,
  ml_source         VARCHAR(200),                 -- 'left from Q3 FY26'
  
  -- 품질
  physical_test     ENUM('PASS','FAIL','PENDING'),
  chemical_test     ENUM('PASS','FAIL','PENDING'),
  development_status VARCHAR(50),
  
  -- 상태 관리 — D02 FSM 가드 (lib/order-status-fsm.ts) 로 합법 전이만 허용
  status            ENUM('DRAFT','CONFIRMED','IN_PRODUCTION','READY_TO_SHIP',
                         'PARTIALLY_SHIPPED','SHIPPED','CLOSED','CANCELLED')
                    DEFAULT 'DRAFT',
  -- 라벨 매핑 (i18n_terms common_status.*):
  --   DRAFT='PO 접수/Received', CONFIRMED='확정/Confirmed',
  --   IN_PRODUCTION='생산 중/In production', READY_TO_SHIP='출하 대기/Ready',
  --   PARTIALLY_SHIPPED='부분 출하/Partially shipped', SHIPPED='출하 완료/Shipped',
  --   CLOSED='정산 완료/Settled', CANCELLED='취소/Cancelled'
  packing_status    ENUM('PENDING','PACKED','SHIPPED'),  -- VN 패킹 상태

  -- Sub-line 모델 (INT-010 §1.3, §4.4, §7.2-7.3) — 동일 PO 라인을 단가/출하/공장/납기/목적지/재고/컬러 사유로 분할
  parent_order_id   VARCHAR(30)   REFERENCES sales_orders(order_id),  -- NULL=부모(PO 원본), 값=자식(운영 분할)
  sub_line_no       SMALLINT,                                          -- 자식 순번 1,2,3...
  source_order_id   VARCHAR(30)   REFERENCES sales_orders(order_id),  -- 분할 시 카피 원본 (부모/형제 어느 쪽이든)
  split_reason      ENUM('PRICE','SHIPMENT','FACTORY','DELIVERY','DESTINATION','STOCK','COLOR','MANUAL'),
  split_note        TEXT,
  is_split          BOOLEAN       DEFAULT FALSE,  -- 부모: 자식 1+개면 TRUE (트리거 자동 동기화)
  -- 불변식: depth ≤ 1 (자식의 자식 금지, BEFORE INSERT 트리거 차단)
  -- 부모 수량 vs Σ자식 수량: 시스템 경고만 (sales_order_allocation 뷰), 차단 안 함

  -- 단가 master 강제 (INT-010 §4.2~§4.4) — 임의 입력 차단, master 등록분만 사용
  price_list_item_id BIGINT       REFERENCES price_list_items(pli_id), -- 적용된 master 단가 스냅샷 FK
  price_source      VARCHAR(20)   DEFAULT 'NEW',                       -- 'NEW'/'ML'/'CARRY_OVER'/'SURCHARGE'
  price_snapshot_at TIMESTAMPTZ,
  price_note        TEXT,
  discount_rate     DECIMAL(6,4),
  po_raw_unit_price DECIMAL(10,4),                                     -- PO에 적힌 원본 단가 (정보 보존)
  po_raw_currency   VARCHAR(3),                                        -- PO 원본 통화

  -- 메타
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by        VARCHAR(50),

  INDEX idx_brand (brand),
  INDEX idx_sp (sp_id),
  INDEX idx_item_color (item_id, color_id),
  INDEX idx_status (status),
  INDEX idx_plan_month (plan_month),
  INDEX idx_season (season),
  INDEX idx_po (po_number),
  INDEX idx_invoice (invoice_number),
  INDEX idx_parent (parent_order_id) WHERE deleted_at IS NULL,
  INDEX idx_split_reason (split_reason) WHERE deleted_at IS NULL,
  INDEX idx_is_split (is_split) WHERE deleted_at IS NULL AND is_split = TRUE,
  INDEX idx_price_source (price_source) WHERE deleted_at IS NULL
);
-- 라인 분리 기준 (INT-006 #58): brand, sp_id, item_id, color_id, po_number,
--   ship_to_destination, season, division, ship_mode 중 1개라도 다르면 별도 행
```

### 2.1a sales_order_allocation 뷰 (Sub-line 할당 합계)

```sql
CREATE VIEW sales_order_allocation AS
SELECT
  p.order_id                          AS parent_order_id,
  p.order_qty_m                       AS parent_qty,
  COALESCE(SUM(c.order_qty_m), 0)     AS allocated_qty,
  p.order_qty_m - COALESCE(SUM(c.order_qty_m), 0) AS remaining_qty,
  COUNT(c.order_id)                   AS child_count,
  CASE
    WHEN COUNT(c.order_id) = 0                                  THEN 'NONE'
    WHEN COALESCE(SUM(c.order_qty_m), 0) = p.order_qty_m        THEN 'COMPLETE'
    WHEN COALESCE(SUM(c.order_qty_m), 0) < p.order_qty_m        THEN 'UNDER'
    ELSE                                                              'OVER'
  END                                 AS allocation_status
FROM sales_orders p
LEFT JOIN sales_orders c ON c.parent_order_id = p.order_id AND c.deleted_at IS NULL
WHERE p.parent_order_id IS NULL AND p.deleted_at IS NULL
GROUP BY p.order_id, p.order_qty_m;
```

위클리 부모 행의 🟢🟡🔴 할당 칩 데이터 소스.

### 2.2 order_events (오더 상태 변경 이력)

```sql
CREATE TABLE order_events (
  event_id          BIGINT        PRIMARY KEY AUTO_INCREMENT,
  order_id          VARCHAR(30)   NOT NULL REFERENCES sales_orders(order_id),
  from_status       VARCHAR(30),
  to_status         VARCHAR(30)   NOT NULL,
  event_type        ENUM('CREATED','QTY_CHANGED','PRICE_CHANGED','FACTORY_ASSIGNED',
                         'PI_ISSUED','SHIPPED','PARTIALLY_SHIPPED','INVOICED',
                         'CLOSED','CANCELLED','STATUS_CHANGED') NOT NULL,
  event_timestamp   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  user_id           VARCHAR(50),
  delta_detail      VARCHAR(500),                 -- '100-5' 형태 이력 (INT-003 #19)
  notes             TEXT,
  INDEX idx_order (order_id),
  INDEX idx_timestamp (event_timestamp)
);
```

---

## 3. Production 도메인

### 3.1 production_orders (생산 발주 = STPO)

```sql
CREATE TABLE production_orders (
  po_id             VARCHAR(30)   PRIMARY KEY,    -- 'STPO-25-440'
  order_id          VARCHAR(30)   REFERENCES sales_orders(order_id),  -- 원 수주 오더
  factory_id        VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  total_qty_m       DECIMAL(10,1) NOT NULL,
  stock_qty_m       DECIMAL(10,1) DEFAULT 0,      -- 재고 우선 소진분 (ML 포함)
  remarks           TEXT,                         -- '폭, 두께, 엠보, backing, NON PHTHALATE'
  status            ENUM('DRAFT','ISSUED','IN_PRODUCTION','COMPLETED','CANCELLED') DEFAULT 'DRAFT',
  issued_by         VARCHAR(50),                  -- KR 발행자 (Stanley)
  issued_date       DATE,
  vn_handler        VARCHAR(50),                  -- VN 처리자 (Jamie)
  approval_chain    VARCHAR(200),                 -- '담당→과장→이사→이사' (MKO-006)
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_factory (factory_id),
  INDEX idx_order (order_id),
  INDEX idx_status (status)
);
```

### 3.2 production_lots (생산 차수)

```sql
CREATE TABLE production_lots (
  lot_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  production_order_id VARCHAR(30) NOT NULL REFERENCES production_orders(po_id),
  lot_number        VARCHAR(20)   NOT NULL,       -- '1차' / '2차' / '재고'
  qty_m             DECIMAL(10,1) NOT NULL,
  status            ENUM('PLANNED','IN_PROGRESS','COMPLETED','CANCELLED') DEFAULT 'PLANNED',
  process_status    VARCHAR(50),                  -- 씨원: '출고완료'/'검사완료'/'AIR'
  post_processing_date DATE,                      -- 후처리 날짜
  completed_date    DATE,
  INDEX idx_po (production_order_id)
);
```

### 3.3 film_orders (전사지 발주)

```sql
CREATE TABLE film_orders (
  film_order_id     BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   REFERENCES color_variants(color_id),
  film_type         ENUM('PVC','PU','GP4') NOT NULL,
  qty_m             DECIMAL(10,1) NOT NULL,
  destination       ENUM('VN','KR') NOT NULL,
  tracking_number   VARCHAR(50),                  -- 운송 추적번호 (COD-011)
  erica_invoice_ref VARCHAR(50),                  -- Erica 인보이스 참조
  order_date        DATE,
  ship_date         DATE,
  received_date     DATE,
  status            ENUM('ORDERED','SHIPPED','RECEIVED','CANCELLED') DEFAULT 'ORDERED',
  INDEX idx_item (item_id),
  INDEX idx_status (status)
);
-- 복수 CM# 한 발송에 포함 가능: 별도 film_order_items 테이블 필요시 확장
```

### 3.4 ink_inventory (잉크 재고 — VN Design팀)

```sql
CREATE TABLE ink_inventory (
  ink_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  machine_id        VARCHAR(20)   NOT NULL,       -- 'Machine 1' / 'Machine 3' / 'Machine 6' / 'Machine 7'
  ink_color         ENUM('C','M','Y','BK','LC','LM','R') NOT NULL,
  quantity_box      DECIMAL(6,2)  NOT NULL,
  week_number       INT           NOT NULL,       -- 주차
  snapshot_date     DATE          NOT NULL,
  UNIQUE KEY uk_ink (machine_id, ink_color, snapshot_date)
);
```

### 3.5 ml_inventory (Market Leftover 재고)

```sql
CREATE TABLE ml_inventory (
  ml_id             BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  factory_id        VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  season            VARCHAR(20)   NOT NULL,       -- 발생 시즌
  original_po_qty_m DECIMAL(10,1),                -- 원 PO 수량
  produced_qty_m    DECIMAL(10,1),                -- 실제 생산 수량
  used_qty_m        DECIMAL(10,1) DEFAULT 0,      -- 사용 수량
  remaining_qty_m   DECIMAL(10,1) NOT NULL,       -- 잔여 = ML 수량
  -- ML 규칙 자동 계산: <300=전량, 300~1000=5%, 1000~3000=3%
  ml_rule_applied   VARCHAR(50),                  -- 'FULL' / '5PCT' / '3PCT'
  recolor_possible  ENUM('YES','NO','PENDING'),   -- FULIN 판단
  recolor_target_season VARCHAR(20),
  recolor_cost      DECIMAL(10,2),
  status            ENUM('ACTIVE','RECOLORED','CONSUMED','WRITTEN_OFF') DEFAULT 'ACTIVE',
  confirmed_date    DATE,                         -- 재고 실사 확정일
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_item_color (item_id, color_id),
  INDEX idx_factory (factory_id),
  INDEX idx_status (status),
  INDEX idx_season (season)
);
-- 핵심: 현재 3개 파일에 3중 입력되는 ML → 이 단일 테이블로 통합
```

---

## 4. Logistics 도메인

### 4.1 shipments (출하)

```sql
CREATE TABLE shipments (
  shipment_id       VARCHAR(30)   PRIMARY KEY,
  shipment_type     ENUM('KR_EXPORT','VN_EXPORT','KR_DOMESTIC','VN_SAMPLE',
                         'FILM','CPS_COMPENSATION') NOT NULL,
  entity_id         VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  sp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  account_bp_id     VARCHAR(20)   REFERENCES business_partners(bp_id),  -- 청구처≠수화인
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER'),
  etd               DATE,
  eta               DATE,                         -- 자동: ETD + shipping_schedule.transit_days
  actual_ship_date  DATE,
  ship_mode         ENUM('SEA','AIR','COURIER') NOT NULL,
  forwarder_id      VARCHAR(20)   REFERENCES business_partners(bp_id),
  bl_type           ENUM('SURRENDER','ORIGINAL'),
  bl_number         VARCHAR(50),
  on_behalf_of      VARCHAR(200),                 -- '3자무역: ON BEHALF OF SOLTO INDUSTRIES'
  freight_terms     ENUM('COLLECT','PREPAID') DEFAULT 'COLLECT',
  description_of_goods VARCHAR(200) DEFAULT 'WOVEN FABRIC',  -- 부킹/인보이스 품목명
  total_qty_m       DECIMAL(10,1),
  total_rolls       INT,
  gross_weight_kg   DECIMAL(10,2),                -- GW 자동: qty÷m_per_roll×kg_per_roll
  volume_cbm        DECIMAL(8,4),                 -- CBM 자동계산
  status            ENUM('BOOKING_REQUESTED','BOOKED','PACKED','SHIPPED',
                         'IN_TRANSIT','DELIVERED','CANCELLED') DEFAULT 'BOOKING_REQUESTED',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_type (shipment_type),
  INDEX idx_sp (sp_id),
  INDEX idx_status (status),
  INDEX idx_etd (etd)
);
-- entity_id 자동 결정: ship_to_country='KR' → SOLTO_KR_PERSONAL, else → SOLTO_KR
```

### 4.2 shipment_lines (출하 라인 아이템)

```sql
CREATE TABLE shipment_lines (
  line_id           BIGINT        PRIMARY KEY AUTO_INCREMENT,
  shipment_id       VARCHAR(30)   NOT NULL REFERENCES shipments(shipment_id),
  order_id          VARCHAR(30)   NOT NULL REFERENCES sales_orders(order_id),
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  qty_m             DECIMAL(10,1) NOT NULL,
  rolls             INT,
  unit_price        DECIMAL(10,2),
  total_amount      DECIMAL(12,2),
  INDEX idx_shipment (shipment_id),
  INDEX idx_order (order_id)
);
```

### 4.3 invoices (인보이스)

```sql
CREATE TABLE invoices (
  invoice_id        VARCHAR(30)   PRIMARY KEY,    -- 자동채번
  invoice_number    VARCHAR(30)   NOT NULL UNIQUE, -- 'ST-26-K108' / 'ST-26-V187'
  invoice_type      ENUM('K','V','G','ZERO') NOT NULL,  -- K=KR해외/V=VN/G=국내/0=전사지
  shipment_id       VARCHAR(30)   REFERENCES shipments(shipment_id),
  entity_id         VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  sp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  invoice_date      DATE          NOT NULL,
  currency          VARCHAR(3)    NOT NULL DEFAULT 'USD',
  total_amount      DECIMAL(12,2) NOT NULL,
  description_of_goods VARCHAR(200),              -- 'WOVEN FABRIC'
  remark            VARCHAR(500),                 -- '2026 APR PLAN'
  payment_terms     VARCHAR(20),                  -- 'TT_90'
  payment_due_date  DATE,                         -- 자동: invoice_date + payment_terms
  status            ENUM('DRAFT','ISSUED','SENT','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED')
                    DEFAULT 'DRAFT',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_number (invoice_number),
  INDEX idx_sp (sp_id),
  INDEX idx_status (status),
  INDEX idx_due_date (payment_due_date)
);
-- 1 INV = 1 partner 원칙 (INT-006 #53)
```

### 4.4 invoice_lines (인보이스 라인)

```sql
CREATE TABLE invoice_lines (
  line_id           BIGINT        PRIMARY KEY AUTO_INCREMENT,
  invoice_id        VARCHAR(30)   NOT NULL REFERENCES invoices(invoice_id),
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   REFERENCES color_variants(color_id),
  po_number         VARCHAR(50),
  qty_m             DECIMAL(10,1) NOT NULL,
  unit_price        DECIMAL(10,2) NOT NULL,
  total_amount      DECIMAL(12,2) NOT NULL,
  INDEX idx_invoice (invoice_id)
);
```

### 4.5 document_references (문서 간 참조)

```sql
CREATE TABLE document_references (
  ref_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  source_doc_type   ENUM('SALES_ORDER','PRODUCTION_ORDER','SHIPMENT','INVOICE',
                         'BS','NC','FILM_ORDER','DEBIT_NOTE','SAMPLE_ORDER') NOT NULL,
  source_doc_id     VARCHAR(30)   NOT NULL,
  target_doc_type   ENUM('SALES_ORDER','PRODUCTION_ORDER','SHIPMENT','INVOICE',
                         'BS','NC','FILM_ORDER','DEBIT_NOTE','SAMPLE_ORDER') NOT NULL,
  target_doc_id     VARCHAR(30)   NOT NULL,
  ref_type          ENUM('CREATED_FROM','INVOICED_BY','COMPENSATED_BY','CLOSED_BY',
                         'DERIVED_FROM','ALLOCATED_TO') NOT NULL,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_source (source_doc_type, source_doc_id),
  INDEX idx_target (target_doc_type, target_doc_id)
);
-- 위클리→STPO→출하→인보이스→B&S 전체 추적 가능
```

---

## 5. Finance 도메인

### 5.1 buying_selling (B&S 보고서)

```sql
CREATE TABLE buying_selling (
  bs_id             BIGINT        PRIMARY KEY AUTO_INCREMENT,
  invoice_id        VARCHAR(30)   REFERENCES invoices(invoice_id),
  order_id          VARCHAR(30)   REFERENCES sales_orders(order_id),
  bs_region         ENUM('KR','VN') NOT NULL,
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER') NOT NULL,
  factory_id        VARCHAR(20)   REFERENCES business_partners(bp_id),
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   REFERENCES color_variants(color_id),
  qty_m             DECIMAL(10,1) NOT NULL,
  
  -- 3-currency 모델
  buying_amount     DECIMAL(12,2) NOT NULL,       -- 매입액 (원 통화)
  buying_currency   VARCHAR(3)    NOT NULL,       -- KR: 'KRW', VN: 'USD'
  selling_amount    DECIMAL(12,2) NOT NULL,       -- 매출액
  selling_currency  VARCHAR(3)    NOT NULL DEFAULT 'USD',
  exchange_rate     DECIMAL(10,4),                -- KRW→USD 환산 시
  
  -- 마진 (CEO only 열람, D03 §5.2)
  margin_amount     DECIMAL(12,2),                -- selling - buying(환산)
  margin_pct        DECIMAL(5,2),                 -- 마진율 %
  
  -- 부가 비용
  courier_fee       DECIMAL(10,2) DEFAULT 0,      -- 택배비 (Selling에 포함)
  pallet_cost       DECIMAL(10,2) DEFAULT 0,      -- 수출용 파렛 (Buying에 포함)
  vat               DECIMAL(10,2) DEFAULT 0,      -- 부가세
  customs_fee       DECIMAL(10,2) DEFAULT 0,      -- 통관비
  
  etd               DATE,
  plan_month        VARCHAR(30),
  approval_status   ENUM('DRAFT','SUBMITTED','APPROVED','REJECTED') DEFAULT 'DRAFT',
  approved_by       VARCHAR(50),                  -- CEO 결재
  approved_date     DATE,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_region_brand (bs_region, brand),
  INDEX idx_invoice (invoice_id),
  INDEX idx_plan_month (plan_month),
  INDEX idx_approval (approval_status)
);
```

### 5.2 receivables (매출채권)

```sql
CREATE TABLE receivables (
  receivable_id     BIGINT        PRIMARY KEY AUTO_INCREMENT,
  invoice_id        VARCHAR(30)   NOT NULL REFERENCES invoices(invoice_id),
  sp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  entity_id         VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  amount            DECIMAL(12,2) NOT NULL,
  currency          VARCHAR(3)    NOT NULL DEFAULT 'USD',
  due_date          DATE          NOT NULL,
  paid_amount       DECIMAL(12,2) DEFAULT 0,
  status            ENUM('OPEN','PARTIALLY_PAID','PAID','OVERDUE','WRITTEN_OFF') DEFAULT 'OPEN',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sp (sp_id),
  INDEX idx_due_date (due_date),
  INDEX idx_status (status)
);
-- DUE DATE 미수금 자동 집계 (INT-003 #27): status='OPEN' AND due_date < NOW()
```

### 5.3 payables (매입채무)

```sql
CREATE TABLE payables (
  payable_id        BIGINT        PRIMARY KEY AUTO_INCREMENT,
  production_order_id VARCHAR(30) REFERENCES production_orders(po_id),
  factory_id        VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  entity_id         VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  amount            DECIMAL(12,2) NOT NULL,
  currency          VARCHAR(3)    NOT NULL,       -- 'KRW' / 'USD'
  due_date          DATE,
  paid_amount       DECIMAL(12,2) DEFAULT 0,
  status            ENUM('OPEN','PARTIALLY_PAID','PAID','OVERDUE') DEFAULT 'OPEN',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_factory (factory_id),
  INDEX idx_status (status)
);
-- FULIN 양방향: receivables(전사지 매출) + payables(PVC 매입) 동시 존재 → netting 가능
```

### 5.4 payments (결제)

```sql
CREATE TABLE payments (
  payment_id        BIGINT        PRIMARY KEY AUTO_INCREMENT,
  payment_type      ENUM('RECEIVABLE','PAYABLE') NOT NULL,
  reference_id      BIGINT        NOT NULL,       -- receivable_id or payable_id
  payment_date      DATE          NOT NULL,
  amount            DECIMAL(12,2) NOT NULL,
  currency          VARCHAR(3)    NOT NULL,
  exchange_rate     DECIMAL(10,4),
  payment_method    VARCHAR(50),                  -- 'TT' / 'LC'
  bank_reference    VARCHAR(100),
  notes             TEXT,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type_ref (payment_type, reference_id),
  INDEX idx_date (payment_date)
);
-- 물품대(ACC-003)의 256컬럼 → 이 테이블의 행으로 전환
```

### 5.5 debit_notes (VN→KR 내부 비용)

```sql
CREATE TABLE debit_notes (
  debit_note_id     BIGINT        PRIMARY KEY AUTO_INCREMENT,
  note_type         ENUM('DTP_SAMPLE','DTP_BULK','DESIGN','RECOLOR') NOT NULL,
  from_entity_id    VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  to_entity_id      VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  amount            DECIMAL(12,2) NOT NULL,
  currency          VARCHAR(3)    NOT NULL DEFAULT 'USD',
  period            VARCHAR(7),                   -- '2026-02'
  description       TEXT,
  status            ENUM('DRAFT','ISSUED','PAID') DEFAULT 'DRAFT',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type (note_type),
  INDEX idx_period (period)
);
```

---

## 6. Development 도메인

### 6.1 color_trials (컬러 트라이얼)

```sql
CREATE TABLE color_trials (
  trial_id          BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   REFERENCES color_variants(color_id),
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER') NOT NULL,
  season            VARCHAR(20)   NOT NULL,
  dev_stage         ENUM('PROTO','LINE_OPENING','DP2','MW'),  -- Coach 4단계
  trial_number      INT           NOT NULL,       -- 1, 2, 3...
  trial_type        ENUM('LAB_DIP','ETD') NOT NULL,
  requester         VARCHAR(50),                  -- MK NY: Christii
  approver          VARCHAR(50),                  -- Jay / Tiffany
  status            ENUM('SUBMITTED','APPROVED','APPROVED_WITH_COMMENTS',
                         'REJECTED','CARRY_OVER','ARCHIVED') NOT NULL DEFAULT 'SUBMITTED',
  comment_base      VARCHAR(200),                 -- Base 평가
  comment_tonal     VARCHAR(200),                 -- Tonal Dots 평가
  comment_optic     VARCHAR(200),                 -- Optic White 평가
  comment_general   TEXT,
  ai_summary_kr     TEXT,                         -- LLM 한국어 요약 (D06 §3.5)
  sent_date         DATE,
  eta               DATE,
  tracking_number   VARCHAR(50),
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_item_color (item_id, color_id),
  INDEX idx_brand_season (brand, season),
  INDEX idx_status (status)
);
```

### 6.2 bulk_submissions (벌크 제출)

```sql
CREATE TABLE bulk_submissions (
  submission_id     BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  season            VARCHAR(20)   NOT NULL,
  purpose           ENUM('BULK_REFERENCE','CUTTINGS_FOR_CO',
                         '2ND_SUBMISSION','3RD_SUBMISSION') NOT NULL,
  mk_comment        VARCHAR(500),                 -- 'OK' / 코멘트
  tracking_number   VARCHAR(50),                  -- 'NSE #6701426'
  sent_date         DATE,
  eta               DATE,
  extra_20_pct      ENUM('NO_NEED','DONE','PENDING'),
  status            ENUM('SUBMITTED','APPROVED','REJECTED','PENDING') DEFAULT 'SUBMITTED',
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_item_color (item_id, color_id),
  INDEX idx_season (season)
);
```

### 6.3 fabric_detail_sheets (FDS)

```sql
CREATE TABLE fabric_detail_sheets (
  fds_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  article_name      VARCHAR(200)  NOT NULL,       -- 'MK SIG SEMI LUX SM (Outlet)'
  ex_fty_price      DECIMAL(10,2),                -- $8.55
  fob_price         DECIMAL(10,2),                -- $8.55
  price_validity_months INT       DEFAULT 6,
  valid_from_season VARCHAR(20),                  -- 'SP26~'
  created_by        VARCHAR(50),                  -- James
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_item (item_id)
);
```

### 6.4 fds_cnf_prices (FDS 목적지별 CNF 가격)

```sql
CREATE TABLE fds_cnf_prices (
  fds_id            BIGINT        NOT NULL REFERENCES fabric_detail_sheets(fds_id),
  destination_country VARCHAR(5)  NOT NULL,       -- 18개국
  transport_mode    ENUM('SEA','AIR') NOT NULL,
  cnf_price         DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (fds_id, destination_country, transport_mode)
);
-- MKD-015: 18개국 × SEA/AIR = 최대 36행 per FDS
```

### 6.5 sample_orders (샘플 오더)

```sql
CREATE TABLE sample_orders (
  sample_id         BIGINT        PRIMARY KEY AUTO_INCREMENT,
  sr_number         VARCHAR(30),                  -- 'SR0055098' (Coach SR#)
  po_code           VARCHAR(30),                  -- 'PS4BD1055-2'
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  season            VARCHAR(20),                  -- 'LO SPFY26'
  sp_id             VARCHAR(20)   REFERENCES business_partners(bp_id),
  allocation_status ENUM('DONE','PENDING') DEFAULT 'PENDING',
  ecv_updated       BOOLEAN       DEFAULT FALSE,
  sr_stock          DECIMAL(10,1),                -- SR 기준 재고
  actual_stock      DECIMAL(10,1),                -- 실재고
  etd               DATE,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sr (sr_number),
  INDEX idx_item_color (item_id, color_id)
);
```

---

## 7. Quality 도메인

### 7.1 test_results (테스트 결과)

```sql
CREATE TABLE test_results (
  test_id           BIGINT        PRIMARY KEY AUTO_INCREMENT,
  item_id           VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id          VARCHAR(20)   REFERENCES color_variants(color_id),
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER') NOT NULL,
  test_category     ENUM('PHYSICAL','CHEMICAL','FW','RSL') NOT NULL,
  clarification     ENUM('HB','FW'),              -- 핸드백/풋웨어 (VNP-001)
  trial_number      INT,
  test_lab          ENUM('SGS','FULIN','KR_FACTORY') NOT NULL,
  report_number     VARCHAR(50),                  -- 'VNSL2405017768TX' / 'FL26/01'
  request_date      DATE,
  issue_date        DATE,                         -- 요청→발행 약 9일
  
  -- 개별 항목 Pass/Fail
  abrasion_taber          ENUM('PASS','FAIL'),
  bally_flex              ENUM('PASS','FAIL'),
  tong_tear               ENUM('PASS','FAIL'),
  color_fastness_crocking ENUM('PASS','FAIL'),
  color_fastness_water    ENUM('PASS','FAIL'),
  phenollic_yellowing     ENUM('PASS','FAIL'),    -- VN만 (PVC 황변)
  
  -- 종합: 전항목 PASS일 때만 PASS (COD-016 #95)
  overall_result    ENUM('PASS','FAIL','PENDING') NOT NULL DEFAULT 'PENDING',
  
  notes             TEXT,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_item_color (item_id, color_id),
  INDEX idx_lab (test_lab),
  INDEX idx_result (overall_result)
);
```

### 7.2 non_conformances (부적합 — NC)

```sql
CREATE TABLE non_conformances (
  nc_id             BIGINT        PRIMARY KEY AUTO_INCREMENT,
  nc_stage          ENUM('PRE_SHIPMENT','POST_SHIPMENT') NOT NULL,
  order_id          VARCHAR(30)   REFERENCES sales_orders(order_id),
  brand             ENUM('COACH','MK','KS','DOMESTIC','OTHER'),
  sp_id             VARCHAR(20)   REFERENCES business_partners(bp_id),
  item_id           VARCHAR(20)   REFERENCES items(item_id),
  color_id          VARCHAR(20)   REFERENCES color_variants(color_id),
  
  -- NC 상세
  nc_code           ENUM('ARTICLE','COLOR','DEFECT','OTHER') NOT NULL,
  nc_details        TEXT,
  nc_type           VARCHAR(50),
  called_out_date   DATE,                         -- NC 발생일
  
  -- 수량
  order_qty_m       DECIMAL(10,1),                -- 원 오더 수량
  defective_qty_m   DECIMAL(10,1),                -- 불량 수량
  grade_a_qty_m     DECIMAL(10,1),                -- 양품 수량
  
  -- 보상 (CPS)
  cps_qty_m         DECIMAL(10,1),                -- 보상 수량
  cps_cutoff_date   DATE,
  cps_ship_mode     ENUM('SEA','AIR','COURIER'),
  cps_invoice_id    VARCHAR(30)   REFERENCES invoices(invoice_id),
  cps_shipment_id   VARCHAR(30)   REFERENCES shipments(shipment_id),
  
  -- SP 통보
  informed_sp_date  DATE,
  gmail_link        VARCHAR(500),                 -- 클레임 이메일 링크 (INT-007 #59)
  
  -- 상태
  status            ENUM('OPEN','CPS_PENDING','CPS_SHIPPED','CLOSED','CANCELLED') DEFAULT 'OPEN',
  result            VARCHAR(200),                 -- 처리 결과
  
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_stage (nc_stage),
  INDEX idx_order (order_id),
  INDEX idx_status (status),
  INDEX idx_sp (sp_id)
);
```

### 7.3 inspections (검사)

```sql
CREATE TABLE inspections (
  inspection_id     BIGINT        PRIMARY KEY AUTO_INCREMENT,
  shipment_id       VARCHAR(30)   REFERENCES shipments(shipment_id),
  order_id          VARCHAR(30)   REFERENCES sales_orders(order_id),
  inspector_type    ENUM('FULIN_DAILY','FOUR_POINT_KR','SGS_AUDIT') NOT NULL,
  inspector_name    VARCHAR(50),
  inspection_date   DATE          NOT NULL,
  result            ENUM('PASS','FAIL','CONDITIONAL') NOT NULL,
  remarks           TEXT,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_shipment (shipment_id),
  INDEX idx_date (inspection_date)
);
```

---

## 8. AI / 정규화 엔진 테이블

### 8.1 token_dictionary (토큰 사전 — Description 정규화)

```sql
CREATE TABLE token_dictionary (
  token_id          BIGINT        PRIMARY KEY AUTO_INCREMENT,
  token             VARCHAR(100)  NOT NULL,
  category          ENUM('BRAND_PREFIX','PRODUCT_TYPE','QUALITY','THICKNESS',
                         'WIDTH','SIDED','BACKING','PATTERN','MODIFIER','SEPARATOR') NOT NULL,
  canonical_form    VARCHAR(100),                  -- 정규화된 형태: 'SIG' → 'SIGNATURE'
  synonyms          JSON,                          -- ["SIG","SIGNATURE","시그니처"]
  priority          INT           DEFAULT 0,
  is_active         BOOLEAN       DEFAULT TRUE,
  UNIQUE KEY uk_token (token, category)
);
-- D06 §3.2: Description 정규화 Step 1 토큰 분해에 사용
```

### 8.2 po_parse_templates (PO 파싱 템플릿)

```sql
CREATE TABLE po_parse_templates (
  template_id       BIGINT        PRIMARY KEY AUTO_INCREMENT,
  bp_id             VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  source_format     ENUM('PDF','XLS','XLSX','EMAIL','IMG') NOT NULL,
  parse_method      ENUM('TEMPLATE','LLM','OCR_LLM','MANUAL') NOT NULL,
  field_mappings    JSON          NOT NULL,        -- {"po_number":"A2","item_name":"C5:C100"}
  header_skip       INT           DEFAULT 0,
  special_rules     JSON,                          -- {"exclude_totals":true,"chinese_color":true}
  accuracy_rate     DECIMAL(5,2),                  -- 실측 정확도 %
  last_used_at      TIMESTAMP,
  INDEX idx_bp (bp_id)
);
-- D06 §3.3: 30+ SP별 파싱 방식 관리
```

### 8.3 anomaly_rules (이상 감지 규칙)

```sql
CREATE TABLE anomaly_rules (
  rule_id           BIGINT        PRIMARY KEY AUTO_INCREMENT,
  rule_name         VARCHAR(100)  NOT NULL,
  target_table      VARCHAR(50)   NOT NULL,        -- 'sales_orders' / 'invoices'
  target_field      VARCHAR(50)   NOT NULL,        -- 'order_qty_m' / 'selling_price'
  rule_type         ENUM('RANGE','DEVIATION','DUPLICATE','MISSING','CUSTOM') NOT NULL,
  condition_json    JSON          NOT NULL,
  severity          ENUM('WARNING','CRITICAL') DEFAULT 'WARNING',
  is_active         BOOLEAN       DEFAULT TRUE
);
```

### 8.4 anomaly_log (이상 감지 로그)

```sql
CREATE TABLE anomaly_log (
  log_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  rule_id           BIGINT        REFERENCES anomaly_rules(rule_id),
  target_table      VARCHAR(50),
  record_id         VARCHAR(50),
  detected_value    VARCHAR(200),
  expected_range    VARCHAR(200),
  severity          ENUM('WARNING','CRITICAL'),
  resolved          BOOLEAN       DEFAULT FALSE,
  resolved_by       VARCHAR(50),
  detected_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_resolved (resolved),
  INDEX idx_severity (severity)
);
-- D06 §3.6: "잘못된 걸 찾는 게 핵심" (CEO INT-001)
```

---

## 9. System / Audit 테이블

### 8.1 users (사용자)

```sql
CREATE TABLE users (
  user_id           VARCHAR(50)   PRIMARY KEY,
  user_name         VARCHAR(100)  NOT NULL,
  email             VARCHAR(200),
  role_id           VARCHAR(5)    NOT NULL,       -- 'R01'~'R18' (D03 참조)
  entity_scope      VARCHAR(30),                  -- 'SOLTO_KR' / 'SKS_VN' (Row-level security)
  brand_scope       VARCHAR(20),                  -- 'COACH' / 'MK' / 'ALL'
  locale            ENUM('ko','en','vi') DEFAULT 'ko',
  timezone          VARCHAR(30)   DEFAULT 'Asia/Seoul',
  is_active         BOOLEAN       DEFAULT TRUE,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);
```

### 8.2 audit_log (감사 로그)

```sql
CREATE TABLE audit_log (
  log_id            BIGINT        PRIMARY KEY AUTO_INCREMENT,
  table_name        VARCHAR(50)   NOT NULL,
  record_id         VARCHAR(50)   NOT NULL,
  action            ENUM('CREATE','UPDATE','DELETE') NOT NULL,
  changed_fields    JSON,                         -- {'field': {'old': x, 'new': y}}
  user_id           VARCHAR(50),
  timestamp         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_table_record (table_name, record_id),
  INDEX idx_user (user_id),
  INDEX idx_timestamp (timestamp)
);
```

---

## 9. 역검증

### 9.1 D01 엔티티 → D04 테이블 매핑 (전수 확인)

| D01 엔티티 | D04 테이블 | 검증 |
|-----------|----------|------|
| Item | items | ✅ 24개 속성 전부 반영 |
| ItemAlias | item_aliases | ✅ + alias_type ENUM 10종 |
| ColorVariant | color_variants | ✅ 12개 속성 |
| (컬러 종속 코드) | **color_variant_aliases** | ✅ **신규 추가** (LFAB 등 컬러별 코드) |
| BusinessPartner | business_partners | ✅ 18개 속성 |
| (SP-브랜드 관계) | **bp_brands** | ✅ **신규 추가** (다대다) |
| Factory | factory_details | ✅ 확장 테이블 |
| Forwarder | forwarder_details | ✅ 확장 테이블 |
| PriceList | price_lists | ✅ |
| PriceListItem | price_list_items | ✅ + destination_country/incoterm |
| ShippingSchedule | shipping_schedules | ✅ + cutoff_time, transit_days_min/max |
| VesselSchedule | vessel_schedules | ✅ |
| SoltoEntity | solto_entities | ✅ |
| SalesOrder | sales_orders | ✅ **42개 속성** — D01 대비 factory_price, chemical_test, pi_number 추가 |
| OrderEvent | order_events | ✅ |
| ProductionOrder | production_orders | ✅ + approval_chain |
| ProductionLot | production_lots | ✅ |
| FilmOrder | film_orders | ✅ |
| InkInventory | ink_inventory | ✅ |
| MLInventory | ml_inventory | ✅ + ml_rule_applied, confirmed_date |
| Shipment | shipments | ✅ **+ shipment_lines** 추가 (1:N) |
| Invoice | invoices + **invoice_lines** | ✅ **신규 추가** (라인 아이템) |
| DocumentReference | document_references | ✅ |
| BuyingSelling | buying_selling | ✅ + 부가비용(courier/pallet/vat/customs), approval |
| Receivable | receivables | ✅ |
| (Payable) | **payables** | ✅ **신규 추가** (D01에서 암시, D04에서 명시화) |
| Payment | payments | ✅ + exchange_rate |
| DebitNote | debit_notes | ✅ |
| ColorTrial | color_trials | ✅ + comment 3요소 분리(base/tonal/optic) |
| BulkSubmission | bulk_submissions | ✅ |
| FDS | fabric_detail_sheets + **fds_cnf_prices** | ✅ **신규 추가** (18개국 CNF 정규화) |
| SampleOrder | sample_orders | ✅ |
| TestResult | test_results | ✅ + clarification(HB/FW) |
| NonConformance | non_conformances | ✅ + cps_shipment_id 추가 |
| Inspection | inspections | ✅ |
| (User) | **users** | ✅ **신규 추가** (D03 역할 기반) |
| (Audit) | **audit_log** | ✅ **신규 추가** |

### 9.2 D01 대비 D04에서 신규 추가된 테이블 (6개)

| 신규 테이블 | 추가 이유 |
|-----------|---------|
| **color_variant_aliases** | LFAB 등 컬러 종속 외부 코드 (D01에서 item_alias에 혼재 → 분리) |
| **bp_brands** | SP-브랜드 다대다 (D01의 brands 필드 → 정규화) |
| **shipment_lines** | Shipment 1건에 복수 SalesOrder 라인 (D01에서 암시) |
| **invoice_lines** | Invoice 1건에 복수 아이템 (D01에서 암시) |
| **payables** | 매입채무 (D01에서 Receivable만 명시, Payable 누락 → 추가) |
| **fds_cnf_prices** | FDS의 18개국 CNF 가격 (D01에서 cnf_prices 단일 필드 → 정규화) |

### 9.3 D02 상태 전환 지원 확인

| D02 이벤트 | 상태 전환 | D04 지원 |
|-----------|---------|---------|
| E03 위클리 입력 | sales_orders.status: DRAFT→CONFIRMED | ✅ |
| E04 PI 발행 | sales_orders.pi_issued: false→true | ✅ |
| E06 STPO 발행 | production_orders.status: DRAFT→ISSUED | ✅ |
| E08~E09 생산 | production_orders: IN_PRODUCTION→COMPLETED | ✅ |
| E10 QC | test_results CREATE + inspections CREATE | ✅ |
| E10a NC | non_conformances CREATE (OPEN) | ✅ |
| E10c CPS 출고 | shipments CREATE (CPS_COMPENSATION) | ✅ |
| E11 부킹 | shipments.status: BOOKING_REQUESTED | ✅ |
| E12 패킹 | shipments.status: PACKED | ✅ |
| E13 출하 | shipments.status: SHIPPED | ✅ |
| E14 인보이스 | invoices CREATE | ✅ |
| E15 B&S | buying_selling CREATE | ✅ |
| E16 매출채권 | receivables CREATE (OPEN) | ✅ |
| E17 입금 | payments CREATE + receivables: PAID | ✅ |
| E18 오더 마감 | sales_orders.status: CLOSED | ✅ |
| E20 재고 실사 | ml_inventory CREATE | ✅ |

### 9.4 D03 CRUD 지원 확인 (대표 역할)

| 역할 | 핵심 CRUD | D04 지원 |
|------|---------|---------|
| R01 MK오더 | sales_orders CRUD, production_orders CRU | ✅ |
| R03 개발 | items CRU, item_aliases CRU, color_trials CRU, fds CRU | ✅ |
| R06 경리 | receivables CRUD, payables CRUD, payments CRUD | ✅ |
| R07 VN Sales | shipments CRUD, invoices CRUD | ✅ |
| R10 VN MK | production_lots CRU, ml_inventory CRU, bulk_submissions CRU | ✅ |
| R11 VN 품질 | inspections CRUD, non_conformances CRUD | ✅ |
| R16 CEO | 전체 R (buying_selling.margin READ) | ✅ |

---

## 10. 테이블 수 요약

| 도메인 | 테이블 수 | 테이블명 |
|--------|---------|---------|
| Master Data | 13 | items, item_aliases, color_variants, color_variant_aliases, business_partners, bp_brands, factory_details, forwarder_details, price_lists, price_list_items, shipping_schedules, vessel_schedules, solto_entities |
| Sales | 2 | sales_orders, order_events |
| Production | 5 | production_orders, production_lots, film_orders, ink_inventory, ml_inventory |
| Logistics | 5 | shipments, shipment_lines, invoices, invoice_lines, document_references |
| Finance | 5 | buying_selling, receivables, payables, payments, debit_notes |
| Development | 5 | color_trials, bulk_submissions, fabric_detail_sheets, fds_cnf_prices, sample_orders |
| Quality | 3 | test_results, non_conformances, inspections |
| AI/정규화 | 4 | token_dictionary, po_parse_templates, anomaly_rules, anomaly_log |
| System | 2 | users, audit_log |
| 코드 마스터 | 1 | **code_master** (18개 카테고리 통합) |
| **합계** | **45** | |

---

## 11. 이 문서의 출처

| 영역 | 근거 |
|------|------|
| 테이블 구조 | D01 전체 엔티티 속성 |
| 상태 ENUM | D02 Event Chain 상태 전환 |
| 권한/사용자 | D03 역할 매트릭스 |
| 정규화 결정 | ERP 베스트 프랙티스 (color_variant_aliases, fds_cnf_prices, bp_brands 분리) |
| 3-currency | SAP/Oracle 3-currency 모델 패턴 |
| 비즈니스 규칙 | S01~S08 전체 + _GAPS.md 402건 |

---

## 🆕 2026-04-22 INT-010 반영 스키마 보완

### 1. color_variants — 유효성 관리

기존 테이블에 다음 컬럼 추가:
```sql
ALTER TABLE color_variants ADD COLUMN confirmed_at DATE;       -- 바이어 승인일
ALTER TABLE color_variants ADD COLUMN expires_at DATE;          -- 유효기간 종료
ALTER TABLE color_variants ADD COLUMN buyer_approval_id UUID;   -- 승인 이력 FK (선택)
ALTER TABLE color_variants ADD COLUMN approval_status VARCHAR(20)
  CHECK (approval_status IN ('PENDING','CONFIRMED','EXPIRING','EXPIRED'));
```

**상태 계산 로직**:
- `expires_at IS NULL` → PENDING (미컨펌)
- `expires_at > CURRENT_DATE + 30` → CONFIRMED (유효)
- `CURRENT_DATE < expires_at <= CURRENT_DATE + 30` → EXPIRING (만료 임박)
- `expires_at < CURRENT_DATE` → EXPIRED (만료)

### 2. price_lists — 단가 다차원 확장

기존 price_lists가 단순 1:1 매핑이었다면, **복수 가격 지원**으로 확장:
```sql
CREATE TABLE price_list_items (
  price_item_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id           VARCHAR(50) NOT NULL REFERENCES items(item_id),
  sp_id             VARCHAR(50) REFERENCES business_partners(bp_id),  -- nullable (전 SP 공통)
  brand             VARCHAR(20),
  price_source      VARCHAR(20) NOT NULL  -- NEW / ML / CARRY_OVER / SURCHARGE
    CHECK (price_source IN ('NEW','ML','CARRY_OVER','SURCHARGE')),
  selling_price     DECIMAL(10,4) NOT NULL,
  buying_price      DECIMAL(10,4),
  currency          VARCHAR(3) DEFAULT 'USD',
  min_qty_m         INT,          -- 볼륨 티어 시작 수량 (nullable)
  max_qty_m         INT,          -- 볼륨 티어 종료 수량 (nullable)
  effective_from    DATE NOT NULL,
  effective_to      DATE,         -- NULL = 현재 유효
  tooling_cost      DECIMAL(10,2),
  surcharge_pct     DECIMAL(5,2),
  notes             TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  created_by        UUID REFERENCES user_profiles(id)
);

CREATE INDEX idx_price_active ON price_list_items(item_id, sp_id, effective_from, effective_to);
```

### 3. sales_orders — price_source 필드

같은 PO를 단가별로 행 분리하기 위해:
```sql
ALTER TABLE sales_orders ADD COLUMN price_source VARCHAR(20) DEFAULT 'NEW'
  CHECK (price_source IN ('NEW','ML','CARRY_OVER','SURCHARGE'));
ALTER TABLE sales_orders ADD COLUMN parent_order_id VARCHAR(50) REFERENCES sales_orders(order_id);
  -- 부모 오더 ID (분할된 자식 행의 원본 참조)
```

### 4. sales_order_custom_fields — 개인 커스텀 필드

VN 팀의 개인별 컬럼 추가 요구 대응:
```sql
CREATE TABLE sales_order_custom_fields (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES user_profiles(id),
  order_id    VARCHAR(50) NOT NULL REFERENCES sales_orders(order_id),
  field_key   VARCHAR(50) NOT NULL,   -- 'fulin_inspection_memo' 등
  field_value TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, order_id, field_key)
);

CREATE INDEX idx_custom_fields_user ON sales_order_custom_fields(user_id, order_id);
```

또한 **필드 정의 테이블**도 필요:
```sql
CREATE TABLE user_custom_field_definitions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES user_profiles(id),
  table_name  VARCHAR(50) NOT NULL,  -- 'sales_orders'
  field_key   VARCHAR(50) NOT NULL,
  field_label VARCHAR(100) NOT NULL, -- '검사 메모' 등
  field_type  VARCHAR(20) NOT NULL   -- 'TEXT','NUMBER','DATE','BOOLEAN'
    CHECK (field_type IN ('TEXT','NUMBER','DATE','BOOLEAN')),
  sort_order  INT DEFAULT 0,
  is_active   BOOLEAN DEFAULT TRUE,
  UNIQUE(user_id, table_name, field_key)
);
```

### 5. user_profiles.ui_settings — 프리셋 JSONB

기존 `ui_settings` 필드 활용:
```json
{
  "weekly_presets": [
    {
      "id": "my-default",
      "name": "내 기본",
      "is_default": true,
      "column_order": ["brand","sp_name","po_number","item_name","color","order_qty_m","..."],
      "visible_columns": ["brand","sp_name","po_number","item_name","color","order_qty_m"],
      "filters": {
        "brand": ["MK"],
        "status": ["NEW","CONFIRMED"]
      }
    }
  ],
  "weekly_team_preset_id": "mk_order_team_default"
}
```

### 6. shipments ↔ sales_orders 1:N 관계 명시

기존에도 관계는 있었지만 **분할 출고** 명시:
```sql
-- shipments.sales_order_id는 이미 존재
-- 단, shipments가 여러 개여도 OK (분할 출고)
CREATE INDEX idx_shipments_order ON shipments(sales_order_id, actual_ship_date);

-- 위클리 조회용 뷰
CREATE VIEW v_sales_order_shipment_summary AS
SELECT
  so.order_id,
  COUNT(s.shipment_id) AS shipment_count,
  ARRAY_AGG(s.actual_ship_date ORDER BY s.actual_ship_date) AS ship_dates,
  SUM(s.shipped_qty_m) AS shipped_qty_total,
  so.order_qty_m - COALESCE(SUM(s.shipped_qty_m), 0) AS remaining_qty_m
FROM sales_orders so
LEFT JOIN shipments s ON s.sales_order_id = so.order_id AND s.deleted_at IS NULL
WHERE so.deleted_at IS NULL
GROUP BY so.order_id, so.order_qty_m;
```

---

**출처**: INT-010 전체

---

## 🆕 2026-04-22 인증·프로필·i18n 보완

### 1. user_profiles — 가입 승인 + 비활성화 + MFA + 다국어

```sql
-- 가입 승인 상태 (REJECTED 명시)
ALTER TABLE user_profiles ADD COLUMN approval_status VARCHAR(20)
  DEFAULT 'PENDING'
  CHECK (approval_status IN ('PENDING','APPROVED','REJECTED'));
ALTER TABLE user_profiles ADD COLUMN rejection_reason TEXT;

-- 퇴사/비활성화 (데이터는 보존)
ALTER TABLE user_profiles ADD COLUMN deactivated_at TIMESTAMPTZ;
ALTER TABLE user_profiles ADD COLUMN deactivated_by UUID REFERENCES user_profiles(id);
ALTER TABLE user_profiles ADD COLUMN deactivation_reason TEXT;
-- 주의: 퇴사한 사용자가 입력/수정한 데이터(created_by/updated_by FK)는 그대로 유지

-- 2차 인증 (TOTP/MFA)
ALTER TABLE user_profiles ADD COLUMN mfa_enabled BOOLEAN DEFAULT FALSE;
ALTER TABLE user_profiles ADD COLUMN mfa_secret TEXT;          -- TOTP secret (암호화)
ALTER TABLE user_profiles ADD COLUMN mfa_required BOOLEAN DEFAULT FALSE;  -- 사용자별 강제
ALTER TABLE user_profiles ADD COLUMN mfa_enrolled_at TIMESTAMPTZ;
ALTER TABLE user_profiles ADD COLUMN mfa_backup_codes TEXT[];

-- 다국어: 기본값 'en'으로 변경
ALTER TABLE user_profiles ALTER COLUMN locale SET DEFAULT 'en';
-- locale 값: 'ko','en','vi','zh_cn' (4개 언어)
```

### 2. system_settings — 전체 정책

```sql
CREATE TABLE system_settings (
  key         VARCHAR(50) PRIMARY KEY,
  value       JSONB NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_by  UUID REFERENCES user_profiles(id)
);

INSERT INTO system_settings (key, value, description) VALUES
  ('mfa.required_for_all', '{"enabled": false}'::jsonb, '전 사용자 2차 인증 필수'),
  ('mfa.required_for_roles', '{"roles": ["admin","executive","accounting"]}'::jsonb, '특정 역할 강제'),
  ('default_locale', '{"locale": "en"}'::jsonb, '기본 UI 언어'),
  ('password_min_length', '{"length": 8}'::jsonb, '최소 비밀번호 길이');
```

**MFA 강제 규칙** (셋 중 하나만 참이어도 강제):
1. `system_settings.mfa.required_for_all.enabled = true`
2. 사용자 역할이 `mfa.required_for_roles.roles[]`에 포함
3. 개별 `user_profiles.mfa_required = true`

### 3. password_reset_tokens

```sql
CREATE TABLE password_reset_tokens (
  token       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES user_profiles(id),
  email       VARCHAR(200) NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  ip_address  VARCHAR(50)
);
```
- 토큰 1시간 만료, 사용 후 `used_at` 기록
- Supabase Auth `resetPasswordForEmail` API 활용

### 4. i18n_terms — zh_cn 추가

```sql
ALTER TABLE i18n_terms ADD COLUMN zh_cn TEXT;
```

### 5. user_audit_events — 인증 이벤트

```sql
CREATE TABLE user_audit_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES user_profiles(id),
  event_type   VARCHAR(30) NOT NULL,
    -- REGISTERED, APPROVED, REJECTED, LOGIN, LOGOUT,
    -- PASSWORD_RESET_REQUESTED, PASSWORD_CHANGED,
    -- MFA_ENABLED, MFA_DISABLED, MFA_REQUIRED_BY_ADMIN,
    -- DEACTIVATED, REACTIVATED
  performed_by UUID REFERENCES user_profiles(id),
  metadata     JSONB,
  ip_address   VARCHAR(50),
  user_agent   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

### 6. 퇴사 처리 — 데이터 보존 원칙

| 항목 | 처리 |
|------|------|
| `is_active` | false |
| `deactivated_at` | NOW() |
| `created_by`/`updated_by` FK | **유지** (CASCADE 금지) |
| 로그인 시 | middleware에서 차단 + 안내 |
| UI 표시 | "이름 (퇴사)" 또는 회색 |
| 재활성화 | 관리자가 `is_active=true` 복원 가능 |

---

## 🆕 2026-04-27 MFA 듀얼 방식 (TOTP + Email OTP) 보완

### 배경
- 모든 사용자가 계정 이메일을 가지므로 **Email OTP를 디폴트 방식**으로 채택
- TOTP(인증기 앱)는 **옵션** — 추가 보안이 필요한 사용자 또는 관리자 강제 시
- 사용자는 둘 중 하나 또는 둘 다 등록 가능 → 로그인 시 탭으로 선택
- 이메일 발송은 **Supabase Auth 내장 OTP** (`signInWithOtp` + `verifyOtp`) 사용 — 별도 SMTP 코드 불필요

### 1. user_profiles — MFA 방식별 컬럼 분리 (migration 00011)

기존 `mfa_enabled` 단일 플래그 → 방식별 분리:

```sql
ALTER TABLE user_profiles
  ADD COLUMN mfa_totp_enabled       BOOLEAN DEFAULT FALSE,
  ADD COLUMN mfa_email_enabled      BOOLEAN DEFAULT TRUE,   -- 디폴트 ON (00012)
  ADD COLUMN mfa_setup_completed_at TIMESTAMPTZ;            -- 첫 로그인 onboarding 완료
```

| 컬럼 | 의미 | 디폴트 |
|------|------|--------|
| `mfa_enabled` | 파생값 — `mfa_totp_enabled OR mfa_email_enabled` | (앱이 동기화) |
| `mfa_totp_enabled` | 인증기 앱(TOTP) 등록 여부 | FALSE |
| `mfa_email_enabled` | 이메일 OTP 등록 여부 | **TRUE** |
| `mfa_required` | 관리자 강제 정책 (개인 단위) | FALSE |
| `mfa_secret` | TOTP Base32 비밀 (otplib) | NULL |
| `mfa_backup_codes` | TOTP 분실 대비 1회용 코드 (10개, hex) | NULL |
| `mfa_enrolled_at` | TOTP 등록 시각 | NULL |
| `mfa_setup_completed_at` | 첫 MFA 초기 설정 완료 시각 | NULL |

**파생 동기화 규칙**: `syncMfaEnabled(userId)` Server Action이 둘 중 하나라도 true면 `mfa_enabled=true`로 세팅 (모든 enroll/disable 액션 후 호출).

### 2. mfa_email_codes — Email OTP 등록용 코드 (verify는 Supabase 내장 사용)

```sql
CREATE TABLE mfa_email_codes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash   TEXT NOT NULL,                          -- SHA-256
  purpose     TEXT NOT NULL DEFAULT 'verify',          -- 'enroll' | 'verify'
  expires_at  TIMESTAMPTZ NOT NULL,                    -- TTL 10분
  used        BOOLEAN DEFAULT FALSE,
  attempts    INTEGER DEFAULT 0,                       -- 5회 초과 시 무효화
  ip_address  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_mfa_email_codes_user_active ON mfa_email_codes(user_id, used, expires_at);
```

**RLS**: 서비스 롤만 접근 — `USING (false) WITH CHECK (false)`. 클라이언트 직접 조회 불가.

**용도 분리**:
- `purpose='enroll'`: 자체 발급 (현재 사용 안 함 — Email은 이미 디폴트)
- `purpose='verify'`: 로그인 시 자체 발급 코드 (현재는 Supabase signInWithOtp로 위임)

향후 Supabase가 아닌 자체 메일 인프라로 전환 시 활용 가능. 자동 정리: `cleanup_expired_mfa_codes()` 함수 (만료 1일 후 삭제).

### 3. system_settings — MFA 정책

| key | value (JSON) | 설명 |
|-----|-------------|------|
| `mfa.required_for_all` | `{"enabled": false}` | 모든 사용자에게 MFA 강제 |
| `mfa.required_for_roles` | `{"roles": ["admin","executive"]}` | 특정 역할만 강제 |
| `mfa.allowed_methods` | `{"methods": ["TOTP","EMAIL"]}` | 등록 가능한 방식 (`["TOTP"]` 또는 `["EMAIL"]`만으로 제한 가능) |

### 4. 이메일 인프라 — Supabase Auth + Naver SMTP

이메일 OTP/매직링크는 **Supabase Auth 내장 메일 시스템** 사용:

| 설정 | 값 |
|------|-----|
| SMTP host | `smtp.naver.com` |
| SMTP port | `465` (SSL/TLS) |
| OTP length | 6자리 |
| OTP expiry | 600초 (10분) |
| Rate limit | 동일 이메일 60초 |
| 메일 템플릿 | Magic Link 템플릿에 `{{ .Token }}` (6자리 코드) + `{{ .ConfirmationURL }}` (매직링크 버튼) 둘 다 포함 |

**플로우**:
- 발송: `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: '${SITE_URL}/auth/callback' } })`
- 검증 (코드): `supabase.auth.verifyOtp({ email, token, type: 'email' })`
- 검증 (매직링크): `/auth/callback`에서 `verifyOtp({ token_hash, type })` → MFA 검증 쿠키 발급

### 5. 첫 로그인 Onboarding 게이트

미들웨어가 다음 분기로 라우팅:

```
mfa_setup_completed_at IS NULL  → /mfa/setup    (초기 설정 화면)
mfa_setup_completed_at IS NOT NULL && !mfa_verified cookie → /mfa/verify
```

`/mfa/setup`에서 사용자가:
- **Email만 (디폴트)**: 코드 받고 검증 → `markMfaSetupCompleted()` → 대시보드
- **Email + OTP**: QR 등록 → 백업 코드 → `markMfaSetupCompleted()` → 대시보드

이후 로그인부터는 `/mfa/verify`만 거침 (탭으로 방식 선택).

### 6. 감사 이벤트 신규

| event_type | 발생 시점 |
|-----------|---------|
| `MFA_TOTP_ENABLED` | TOTP 등록 완료 |
| `MFA_EMAIL_ENABLED` | (자체 발급 enroll 사용 시) Email 등록 완료 |
| `MFA_VERIFIED` | 로그인 검증 성공 (`metadata.method`: `totp`/`email`/`backup`/`magiclink`) |
| `MFA_TOTP_DISABLED` | TOTP 비활성화 |
| `MFA_EMAIL_DISABLED` | (정책상 불가) Email은 디폴트라 비활성화 거부 |
| `MFA_BACKUP_CODES_REGENERATED` | 백업 코드 재발급 |
| `MFA_RESET_BY_ADMIN` | 관리자가 사용자 MFA 초기화 |
| `MFA_FORCED_ON` / `MFA_FORCED_OFF` | 관리자가 mfa_required 토글 |
| `SYSTEM_MFA_POLICY_CHANGED` | 관리자가 시스템 MFA 정책 변경 |
| `MFA_SETUP_COMPLETED` | 첫 로그인 setup 완료 |

### 7. 쿠키 모델

| 쿠키 | scope | 수명 | 용도 |
|------|-------|------|------|
| Supabase Auth 세션 | httpOnly | 1시간 (refresh) | 인증 자체 |
| `solto.mfa_verified` | httpOnly, sameSite=lax | 세션 (브라우저 종료 시 만료) | MFA 통과 표시 — 매 로그인마다 재검증 |
| `solto.locale` | not httpOnly | 1년 | 언어 설정 (미로그인 사용자 + 로그인 후 user_profiles.locale과 동기화) |

---

## 🆕 2026-04-27 i18n DB-as-Source-of-Truth 운영 모델

### 배경
- 기존: JSON 파일이 진실 원천 → 번역 수정 시 코드 배포 필요
- 변경: **DB(`i18n_terms`)가 런타임 진실 원천** → 관리자가 `/admin/i18n`에서 실시간 편집

### 아키텍처

```
[코드 새 키 추가]
  apps/web/src/messages/{en,ko,vi,zh_cn}.json (개발자 편집)
       │
       │ scripts/seed-i18n.mjs --mode=fill (Git 후크 또는 배포 시)
       ▼
[i18n_terms DB 테이블]   ◄── /admin/i18n CRUD (런타임 편집)
       │
       │ db-messages.ts: 5분 TTL 인메모리 캐시 + 버전 무효화
       ▼
[next-intl: getRequestConfig]
       │
       ▼
[페이지 렌더링]
```

### 시드 스크립트 정책

`apps/web/scripts/seed-i18n.mjs`:

- **`--mode=fill` (기본, 안전)**: 신규 키만 INSERT, 기존 행의 누락된 번역만 채움 → admin 편집 보존
- **`--mode=overwrite` (위험)**: JSON 값으로 모든 행 덮어쓰기 → 초기 부트스트랩 또는 마스터 리셋 시만 사용

### 캐시 + 무효화

`db-messages.ts`:
- `Map<Locale, { version, loadedAt, messages }>` 인메모리 캐시
- TTL 5분
- 관리자 편집 시 `bumpI18nVersion()` 호출 → 모든 로케일 캐시 무효화 + `revalidatePath('/', 'layout')`
- DB 실패 시 JSON 폴백 (개발/배포 안전망)

**주의 — Supabase JS 1000행 제한**: `loadFromDb`와 `seed-i18n.mjs` 둘 다 `.range(from, from+999)` 페이지네이션 필수. 누락 시 알파벳 순으로 1000번째 이후 키가 silently 사라짐.

### 폴백 순서

번역 누락 시: `locale 값 → en → ko → term_key 자체` 순으로 폴백.

### 새 컬럼 (i18n_terms)

기존 컬럼은 그대로 사용. 추가 작업 없음. 단 `description` 필드를 적극 활용 — 번역자가 컨텍스트 이해하도록 메모.

### 약어 정책

업무 약어(`PO`, `SP`, `PI`, `B&S`, `STPO`, `ML`, `NC`, `DTP`, `FDS`, `K/V/G/0` 인보이스 코드, `FULIN`, `MK`, `Coach`, `KS` 등)는 **모든 언어에서 동일하게 영문 유지**. 번역하지 않음 — 글로벌 운영팀(KR/VN/CN) 간 공통 용어로 정착.


---

## 10. Supplement v2 (D04c) 통합 (2026-04-28)

본 D04는 1차 docs(MKD-006/008/009, MKO-001/011, COO-001, INT-008, VNP-008) 시사점 일부 누락. 누락분은 **`D04c__supplement-v2.md`**에 별도 명세, 마이그레이션 17(`00017_d04c_supplement.sql`)로 라이브 DB에 적용.

### 신규 테이블 (4건)

| 테이블 | 출처 | 목적 |
|---|---|---|
| `color_standards` | MKD-006 (MK STD list 15시트 9000+ rows) | 아이템×컬러 컨펌/리젝 마스터 + 4년 만료 + Skylar 코멘트 + 한국어 자동 요약 |
| `development_charts` | MKD-008/009 (FA26/SP27 dev chart) | 시즌별 개발 진행 (15컬럼) + 다중 트라이얼 + 시즌 카운터 |
| `development_trials` | MKD-008 (1ST/2ND/3RD 트라이얼 누적) | dev_id × trial_no × submit_date × comment_en/ko × result |
| `pdt_following` + `pdt_status_log` | VNP-008 (16,346 컬럼 엑셀) | CMP(CM+P.code) 헤더 + 날짜별 상태 정규화 |

### 기존 테이블 컬럼 보강

- `sales_orders` + `payment_terms`, `bs_processed`, `base_price` (라운드 1·2 위클리 누락)
- `items` + `variant_type`, `base_item_id` (face/backing 분리)
- `invoices` + `pi_terms` JSONB (PI 9개 조건)
- `solto_entities` + `bank_name/branch/address/account_no/swift_code/director_name/director_title/signature_image_path` (PI 은행정보 + 디렉터 서명)
- `invoice_lines` + `location`, `group_key` (PI PDF Korea/Vietnam → Description → Color 그룹화)

### `getActivePrice` 우선순위 정정

> MKO-011 메타 발견: "위클리 단가(판매가)와 납기는 **개발팀의 FDS** 연동"

기존: `price_list_items` 단독
수정: **`fabric_detail_sheets` (FDS) → `price_list_items` (fallback) → NULL(수동입력)**

`apps/web/src/actions/master-data.ts::getActivePrice` 함수에 FDS 1차 lookup 추가 필요 (후속 작업).

### 화면 영향 (D09 보강 대상)

| 화면 | 작업 |
|---|---|
| `/development/std-list` | 신설 — color_standards 통합 조회 (INT-005 MK개발팀 #4) |
| `/development/dev-chart` | 신설 — 시즌별 카운터 + 다중 트라이얼 타임라인 |
| `/quality/pdt-following` | 신설 — VN PDT CMP 추적 |
| `/weekly` | 보강 — payment_terms / bs_processed / base_price 컬럼 |
| `/pi/create` & `/pi/[id]` | 보강 — 9개 조건, 라인 그룹화, 은행/Director |

이 화면 보강은 별도 D09 업데이트 라운드에서 처리 (현재 D09c__update-v2 미작성, 후속 진행).

---

## §11 결재 시스템 (D11 신규)

> **상세**: [D11__approval-system.md](D11__approval-system.md)
> **추가 테이블 6종**: `user_signatures`, `approval_lines`, `approval_line_steps`, `approval_requests`, `approval_steps`, `approval_delegations`
> **마이그레이션**: 18번 (예정)
> **설계 의도**: 12개 도메인(STPO/B&S/Invoice/Booking/DebitNote/Sample/ColorSTD/MLRecolor/PriceChange/NCComp/FDSPriceLock/UserReg)에 흩어진 단일 status 컬럼을 횡단 결재 엔진으로 통합. 기존 `approval_status` 컬럼은 호환 유지 + effect_handler가 동기화.

---

## 🆕 2026-05 보강 — Sub-line / 단가 master / Weekly UX / 워크플로 FSM

**근거**: INT-010 §1.3, §4.2, §4.4, §7.2-7.3 — 위클리 행 분할, 단가 master 강제, PI/STPO/Shipment 상태 캐스케이드, Mac Finder 라벨, 멀티 정렬·필터·프리셋.

### A. `sales_orders` 컬럼 보강 (마이그레이션 00017, 00040)

§2.1 본문 참조. 추가된 컬럼:
- `parent_order_id` (자기참조 FK) + `sub_line_no` + `source_order_id` + `split_reason` ENUM + `split_note` + `is_split`
- `price_list_item_id` (FK→price_list_items) + `price_source` + `price_snapshot_at` + `price_note` + `discount_rate`
- `po_raw_unit_price` + `po_raw_currency` (PO 원본 단가 정보 보존)

**트리거**:
- `trg_so_subline_guard` (BEFORE): depth ≤ 1 강제, is_split 일관성
- `trg_so_sync_parent_split` (AFTER): 자식 INSERT/UPDATE/DELETE 시 부모.is_split 자동 갱신

**뷰**:
- `sales_order_allocation` — 부모 행의 자식 할당 합계/잔여/상태 (NONE/UNDER/COMPLETE/OVER)

### B. `production_order_lines.order_id` FK 추가 (마이그레이션 00044)

D04d §1.2 참조. STPO 라인이 발주한 sales_order 직접 링크 → `issueProductionOrder`가 status CONFIRMED → IN_PRODUCTION 캐스케이드 가능. NULL 허용 (legacy/그룹 발주).

### C. 신규 테이블: `user_row_labels` (마이그레이션 00041)

```sql
CREATE TABLE user_row_labels (
  user_id     UUID         NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  table_name  VARCHAR(50)  NOT NULL,           -- 'sales_orders' (확장 가능)
  record_id   VARCHAR(40)  NOT NULL,           -- order_id
  color       VARCHAR(20)  NOT NULL
              CHECK (color IN ('red','orange','yellow','green','blue','purple','gray')),
  note        TEXT,                             -- 라벨 메모
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, table_name, record_id)
);
-- RLS: WHERE user_id = auth.uid() (본인만 조회/편집)
```

UI: Mac Finder 태그 스타일 7색 라벨. **본인에게만** 행 배경색 적용 + 상단 필터에서 색상별 필터링. `getWeeklyOrders`가 동일 라운드트립에서 `user_row_label` 임베드 (즉시 렌더).

### D. `unmatched_alias_queue` (마이그레이션 00038)

D06 §3.2 Step 4 — PO 파싱 미매칭 description 관리자 확인 큐. `/product-codes/queue`에서 승인/거부 → 자동 `item_aliases` 학습.

```sql
CREATE TABLE unmatched_alias_queue (
  queue_id          BIGSERIAL PRIMARY KEY,
  po_file_id        UUID         REFERENCES po_files(po_file_id) ON DELETE SET NULL,
  raw_description   VARCHAR(500) NOT NULL,
  raw_color         VARCHAR(200),
  source_sp_id      VARCHAR(20)  REFERENCES business_partners(bp_id),
  source_brand      VARCHAR(30),
  suggested_item_id VARCHAR(20)  REFERENCES items(item_id),
  suggested_score   DECIMAL(5,4),
  suggestions       JSONB,                       -- [{item_id, item_name, similarity, reason}]
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING' CHECK (...),
  resolved_item_id  VARCHAR(20)  REFERENCES items(item_id),
  resolved_by       UUID         REFERENCES user_profiles(id),
  resolved_at       TIMESTAMPTZ,
  rejection_reason  TEXT,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX uniq_uaq_pending_desc_sp
  ON unmatched_alias_queue(raw_description, COALESCE(source_sp_id, ''))
  WHERE status = 'PENDING';
```

### E. `weekly_view_presets` / `weekly_user_view_state` — sorting 컬럼 (마이그레이션 00042)

INT-010 §2 (프리셋 + 컬럼 순서/가시성) + 멀티 정렬 추가:

```sql
ALTER TABLE weekly_user_view_state ADD COLUMN sorting JSONB NOT NULL DEFAULT '[]';
ALTER TABLE weekly_view_presets    ADD COLUMN sorting JSONB NOT NULL DEFAULT '[]';
-- 형식: [{id: string, desc: boolean}, ...]
```

UI: 헤더 ⌄ 팝오버 다중 정렬 + 정렬 우선순위 DnD 리스트 + 프리셋 저장 시 함께 보존.

### F. 상태 라벨 통일 (마이그레이션 00043, 00045)

D02 워크플로 status ENUM 그대로 유지하되 표시 라벨 통일 (i18n_terms `common_status.*` + `weekly.status_*`):

| code | ko | en | vi | zh_cn |
|---|---|---|---|---|
| DRAFT | PO 접수 | Received | Đã nhận PO | 收单 |
| CONFIRMED | 확정 | Confirmed | Đã xác nhận | 已确认 |
| IN_PRODUCTION | 생산 중 | In production | Đang sản xuất | 生产中 |
| READY_TO_SHIP | 출하 대기 | Ready to ship | Sẵn sàng xuất | 待出货 |
| PARTIALLY_SHIPPED | 부분 출하 | Partially shipped | Xuất một phần | 部分出货 |
| SHIPPED | 출하 완료 | Shipped | Đã xuất hàng | 已出货 |
| CLOSED | 정산 완료 | Settled | Đã thanh toán | 已结算 |
| CANCELLED | 취소 | Cancelled | Đã hủy | 已取消 |

"초안/Draft"는 문서 작성 뉘앙스로 부적합 → "PO 접수/Received" 채택. CLOSED는 "마감"보다 "정산 완료"가 정확.

### G. FSM 가드 (코드)

`lib/order-status-fsm.ts` — 합법 전이만 허용:

```
DRAFT          → CONFIRMED / CANCELLED
CONFIRMED      → IN_PRODUCTION / DRAFT (PI 취소) / CANCELLED
IN_PRODUCTION  → READY_TO_SHIP / CANCELLED
READY_TO_SHIP  → PARTIALLY_SHIPPED / SHIPPED / CANCELLED
PARTIALLY_SHIPPED → SHIPPED / CLOSED
SHIPPED        → CLOSED
CLOSED, CANCELLED → (terminal)
```

`updateOrder` 인라인 편집 시 `assertAllowedTransition()` 호출. 비정상 전이 (CLOSED → DRAFT 등) 차단.

상세 캐스케이드: **D02 §3 신규 — 워크플로 자동 전이** 참조.
