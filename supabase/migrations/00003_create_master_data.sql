-- ============================================================
-- Migration 00003: Master Data 도메인
-- D04 §1 기반: items, item_aliases, color_variants,
--   color_variant_aliases, business_partners, bp_brands,
--   factory_details, forwarder_details, solto_entities,
--   price_lists, price_list_items, shipping_schedules, vessel_schedules
-- ============================================================

-- ------------------------------------------------------------
-- items (아이템 마스터)
-- D04 §1.1: 솔토가 생산/거래하는 원단의 기본 단위
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS items (
  item_id                   VARCHAR(20)   PRIMARY KEY,
  common_name               VARCHAR(200)  NOT NULL,
  material_type             VARCHAR(30)   NOT NULL,           -- code_master(MATERIAL_TYPE)
  thickness_mm              DECIMAL(4,2),
  weight_gsm                INT,
  full_width_cm             DECIMAL(5,1),
  cutable_width_cm          DECIMAL(5,1),
  composition               VARCHAR(500),
  backing_type              VARCHAR(50),
  backing_code              VARCHAR(20),
  film_code                 VARCHAR(50),                      -- NULL = 솔리드
  pattern_scale             VARCHAR(20),                      -- '10.6cm' / '21.33cm'
  has_script                VARCHAR(20),                      -- 'WITH_SCRIPT' / 'NO_SCRIPT'
  hs_code                   VARCHAR(20)   NOT NULL,
  country_of_origin         VARCHAR(10)   NOT NULL,
  is_recycled               BOOLEAN       DEFAULT FALSE,
  old_cm_number             VARCHAR(20),
  new_cm_number             VARCHAR(20),
  moq_sample_m              INT           DEFAULT 50,
  moq_production_m          INT           DEFAULT 300,
  lead_time_sample_weeks    INT           DEFAULT 3,
  lead_time_production_weeks INT          DEFAULT 5,
  pdt_leadtime_weeks        INT,
  m_per_roll                DECIMAL(5,1),
  kg_per_roll               DECIMAL(6,2),
  kg_per_m                  DECIMAL(6,3),
  status                    VARCHAR(20)   DEFAULT 'ACTIVE',   -- ENUM: ACTIVE/ARCHIVED/DISCONTINUED
  deleted_at                TIMESTAMPTZ,
  created_at                TIMESTAMPTZ   DEFAULT NOW(),
  updated_at                TIMESTAMPTZ   DEFAULT NOW(),
  created_by                UUID          REFERENCES user_profiles(id),
  updated_by                UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_items_status ON items(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_items_material ON items(material_type);
CREATE INDEX idx_items_common_name ON items(common_name);

CREATE TRIGGER trg_items_updated
  BEFORE UPDATE ON items FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- item_aliases (거래선별 아이템 이름 매핑)
-- D04 §1.2: 핵심 테이블 — 동일 아이템의 다양한 이름/코드
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS item_aliases (
  alias_id        BIGSERIAL     PRIMARY KEY,
  item_id         VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  context_type    VARCHAR(20)   NOT NULL,              -- 'BRAND' / 'SP' / 'INTERNAL'
  context_id      VARCHAR(50)   NOT NULL,              -- 'Coach' / 'MK' / 'JS' / 'PUNGKOOK'
  alias_code      VARCHAR(100),
  alias_name      VARCHAR(500),
  alias_type      VARCHAR(30)   NOT NULL,              -- code_master(ALIAS_TYPE)
  is_primary      BOOLEAN       DEFAULT FALSE,
  created_at      TIMESTAMPTZ   DEFAULT NOW(),

  UNIQUE (context_type, context_id, alias_code)
);

CREATE INDEX idx_aliases_item ON item_aliases(item_id);
CREATE INDEX idx_aliases_code ON item_aliases(alias_code);
CREATE INDEX idx_aliases_name ON item_aliases(alias_name);
CREATE INDEX idx_aliases_type ON item_aliases(alias_type);

-- ------------------------------------------------------------
-- color_variants (컬러 변형)
-- D04 §1.3: 아이템 × 컬러 조합
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS color_variants (
  color_id            VARCHAR(20)   PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_name_en       VARCHAR(200)  NOT NULL,
  color_name_zh_tw    VARCHAR(200),
  color_name_zh_cn    VARCHAR(200),
  pantone_code        VARCHAR(20),
  coach_p_code        VARCHAR(20),
  coach_cmp           VARCHAR(50),                    -- T코드+P코드 복합키
  pu_color_code       VARCHAR(30),
  season_introduced   VARCHAR(20),
  season_expiry       VARCHAR(20),                    -- MK: 4시즌 유효
  status              VARCHAR(20)   DEFAULT 'ACTIVE', -- ACTIVE/CARRY_OVER/EXPIRED/ARCHIVED
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_colors_item ON color_variants(item_id);
CREATE INDEX idx_colors_cmp ON color_variants(coach_cmp);
CREATE INDEX idx_colors_p_code ON color_variants(coach_p_code);
CREATE INDEX idx_colors_status ON color_variants(status) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_colors_updated
  BEFORE UPDATE ON color_variants FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- color_variant_aliases (컬러 종속 외부 코드)
-- D04 §1.4: LFAB 등 컬러별 다른 외부 코드
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS color_variant_aliases (
  cva_id          BIGSERIAL     PRIMARY KEY,
  color_id        VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  context_type    VARCHAR(20)   NOT NULL,
  context_id      VARCHAR(50)   NOT NULL,
  alias_code      VARCHAR(100)  NOT NULL,
  alias_type      VARCHAR(30)   NOT NULL,
  created_at      TIMESTAMPTZ   DEFAULT NOW(),

  UNIQUE (context_id, alias_code)
);

-- ------------------------------------------------------------
-- business_partners (거래 상대방)
-- D04 §1.5: SP, 공장, 포워더 통합. self-ref 계층
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS business_partners (
  bp_id               VARCHAR(20)   PRIMARY KEY,
  bp_type             VARCHAR(30)   NOT NULL,          -- code_master(BP_TYPE)
  bp_level            VARCHAR(30)   NOT NULL,          -- code_master(BP_LEVEL)
  parent_bp_id        VARCHAR(20)   REFERENCES business_partners(bp_id),
  legal_name          VARCHAR(300)  NOT NULL,
  kr_display_name     VARCHAR(100),
  vn_display_name     VARCHAR(100),
  country             VARCHAR(5)    NOT NULL,
  address             TEXT,
  currency            VARCHAR(3)    DEFAULT 'USD',
  payment_terms       VARCHAR(30)   DEFAULT 'TT_60',   -- code_master(PAYMENT_TERMS)
  payment_terms_days  INT,
  solto_vendor_code   VARCHAR(50),
  po_prefix           VARCHAR(20),
  material_code_system VARCHAR(30),                    -- code_master(MATERIAL_CODE_SYSTEM)
  fob_port            VARCHAR(30),
  tax_id              VARCHAR(50),
  has_own_erp         BOOLEAN       DEFAULT FALSE,
  contact_name        VARCHAR(100),
  contact_email       VARCHAR(200),
  contact_phone       VARCHAR(30),
  status              VARCHAR(20)   DEFAULT 'ACTIVE',
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_bp_parent ON business_partners(parent_bp_id);
CREATE INDEX idx_bp_type ON business_partners(bp_type);
CREATE INDEX idx_bp_vendor_code ON business_partners(solto_vendor_code);
CREATE INDEX idx_bp_status ON business_partners(status) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_bp_updated
  BEFORE UPDATE ON business_partners FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- bp_brands (SP-브랜드 다대다)
-- D04 §1.6: "COACH-MK-KS" 통합 거래 SP 지원
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bp_brands (
  bp_id   VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  brand   VARCHAR(30)   NOT NULL,                      -- code_master(BRAND)
  PRIMARY KEY (bp_id, brand)
);

-- ------------------------------------------------------------
-- factory_details (공장 확장 속성)
-- D04 §1.7
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS factory_details (
  bp_id               VARCHAR(20)   PRIMARY KEY REFERENCES business_partners(bp_id),
  factory_code        VARCHAR(5)    NOT NULL UNIQUE,
  location            VARCHAR(5)    NOT NULL,          -- 'KR' / 'VN'
  has_test_lab        BOOLEAN       DEFAULT FALSE,
  lab_certification   VARCHAR(100),
  order_list_format   VARCHAR(20),                     -- 'DELTA' / 'SNAPSHOT' / 'NONE'
  order_list_columns  INT
);

-- 초기 공장 데이터
-- (business_partners에 먼저 INSERT 후, factory_details에 INSERT)

-- ------------------------------------------------------------
-- forwarder_details (포워더 확장 속성)
-- D04 §1.8
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS forwarder_details (
  bp_id           VARCHAR(20)   PRIMARY KEY REFERENCES business_partners(bp_id),
  forwarder_code  VARCHAR(20)   NOT NULL UNIQUE,
  service_area    VARCHAR(100)
);

-- ------------------------------------------------------------
-- solto_entities (솔토 법인)
-- D04 §1.13
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS solto_entities (
  entity_id       VARCHAR(30)   PRIMARY KEY,
  legal_name      VARCHAR(300)  NOT NULL,
  entity_type     VARCHAR(20)   NOT NULL,              -- ENUM: CORPORATION/PERSONAL/VN_DTP
  functional_currency VARCHAR(3) NOT NULL,
  tax_id          VARCHAR(50),
  bank_account    VARCHAR(50),
  address         TEXT,
  routing_rule    VARCHAR(200)
);

-- 초기 법인 데이터
INSERT INTO solto_entities (entity_id, legal_name, entity_type, functional_currency, tax_id, bank_account, routing_rule) VALUES
  ('SOLTO_KR',          'SOLTO INDUSTRIES CO., LTD.',  'CORPORATION', 'KRW', NULL,            '311-062859-56-00015', '해외 출고 시 사용'),
  ('SOLTO_KR_PERSONAL', '솔토인더스트리스',              'PERSONAL',    'KRW', '120-88-06572', '311-025129-56-00015', '국내 출고 시 사용'),
  ('SKS_VN',            'SKS INTERNATIONAL CO., LTD.', 'VN_DTP',      'VND', NULL,            NULL,                  'DTP 비용 청구 법인');

-- ------------------------------------------------------------
-- price_lists (가격표 헤더)
-- D04 §1.9
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS price_lists (
  price_list_id       VARCHAR(20)   PRIMARY KEY,
  price_list_type     VARCHAR(30)   NOT NULL,          -- code_master(PRICE_LIST_TYPE)
  currency            VARCHAR(3)    NOT NULL,
  valid_from          DATE          NOT NULL,
  valid_to            DATE,
  description         VARCHAR(200),
  created_by          UUID          REFERENCES user_profiles(id),
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_pl_type_date ON price_lists(price_list_type, valid_from);

-- ------------------------------------------------------------
-- price_list_items (가격표 항목)
-- D04 §1.10
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS price_list_items (
  pli_id              BIGSERIAL     PRIMARY KEY,
  price_list_id       VARCHAR(20)   NOT NULL REFERENCES price_lists(price_list_id),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  bp_id               VARCHAR(20)   REFERENCES business_partners(bp_id),
  destination_country VARCHAR(5),
  incoterm            VARCHAR(30),                     -- code_master(INCOTERM)
  price               DECIMAL(10,2) NOT NULL,
  min_qty             INT,

  UNIQUE (price_list_id, item_id, bp_id, destination_country, incoterm)
);

-- ------------------------------------------------------------
-- shipping_schedules (SP별 물류 마스터)
-- D04 §1.11: VNS-017 기반
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipping_schedules (
  schedule_id         BIGSERIAL     PRIMARY KEY,
  bp_id               VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  destination         VARCHAR(50)   NOT NULL,
  cutoff_day          VARCHAR(3)    NOT NULL,           -- ENUM: MON~SUN
  cutoff_time         TIME,
  etd_day             VARCHAR(3)    NOT NULL,
  transit_days_min    INT           NOT NULL,
  transit_days_max    INT,
  forwarder_id        VARCHAR(20)   REFERENCES business_partners(bp_id),
  ship_mode           VARCHAR(10)   DEFAULT 'SEA',      -- ENUM: SEA/AIR/COURIER
  remark              VARCHAR(200),

  UNIQUE (bp_id, destination, ship_mode)
);

-- ------------------------------------------------------------
-- vessel_schedules (월별 선박 스케줄)
-- D04 §1.12
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vessel_schedules (
  vessel_id           BIGSERIAL     PRIMARY KEY,
  year_month          VARCHAR(7)    NOT NULL,
  route               VARCHAR(100),
  vessel_name         VARCHAR(100),
  etd                 DATE          NOT NULL,
  eta                 DATE,
  forwarder_id        VARCHAR(20)   REFERENCES business_partners(bp_id),
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_vessel_month ON vessel_schedules(year_month);

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE color_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE color_variant_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE bp_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE factory_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE forwarder_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE solto_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE vessel_schedules ENABLE ROW LEVEL SECURITY;

-- 마스터 데이터: 모든 인증 사용자 읽기, admin/특정 역할만 쓰기
-- (간결화: 일단 authenticated 전체 읽기, admin만 쓰기)

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'items', 'item_aliases', 'color_variants', 'color_variant_aliases',
    'business_partners', 'bp_brands', 'factory_details', 'forwarder_details',
    'solto_entities', 'price_lists', 'price_list_items',
    'shipping_schedules', 'vessel_schedules'
  ])
  LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (true)', tbl || '_read', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN (''admin'', ''mk_dev'', ''coach_dev'', ''accounting'')
    )', tbl || '_write', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN (''admin'', ''mk_dev'', ''coach_dev'', ''accounting'')
    )', tbl || '_update', tbl);
  END LOOP;
END $$;
