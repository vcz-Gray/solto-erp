-- ============================================================
-- Migration 00008: Development + Quality 도메인
-- D04 §6~7: color_trials, bulk_submissions, fabric_detail_sheets,
--   fds_cnf_prices, sample_orders, test_results, non_conformances, inspections
-- ============================================================

-- ==================== DEVELOPMENT ====================

-- ------------------------------------------------------------
-- color_trials (컬러 트라이얼)
-- S06 §1: MK ETD / Coach L/DIP
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS color_trials (
  trial_id            BIGSERIAL     PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   REFERENCES color_variants(color_id),
  brand               VARCHAR(30)   NOT NULL,
  season              VARCHAR(20)   NOT NULL,
  dev_stage           VARCHAR(20),                          -- Coach: PROTO/LINE_OPENING/DP2/MW
  trial_number        INT           NOT NULL,               -- 1, 2, 3...
  trial_type          VARCHAR(15)   NOT NULL,               -- ENUM: LAB_DIP/ETD
  requester           VARCHAR(50),                          -- MK NY: Christii
  approver            VARCHAR(50),                          -- Jay / Tiffany
  status              VARCHAR(30)   NOT NULL DEFAULT 'SUBMITTED',
    -- SUBMITTED/APPROVED/APPROVED_WITH_COMMENTS/REJECTED/CARRY_OVER/ARCHIVED
  comment_base        VARCHAR(200),
  comment_tonal       VARCHAR(200),
  comment_optic       VARCHAR(200),
  comment_general     TEXT,
  ai_summary_kr       TEXT,                                 -- D06 §3.5: LLM 한국어 요약
  sent_date           DATE,
  eta                 DATE,
  tracking_number     VARCHAR(50),
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_ct_item_color ON color_trials(item_id, color_id);
CREATE INDEX idx_ct_brand_season ON color_trials(brand, season);
CREATE INDEX idx_ct_status ON color_trials(status) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_ct_updated
  BEFORE UPDATE ON color_trials FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- bulk_submissions (벌크 제출)
-- VNP-006: 7년치 1,191행 히스토리
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bulk_submissions (
  submission_id       BIGSERIAL     PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  season              VARCHAR(20)   NOT NULL,
  purpose             VARCHAR(30)   NOT NULL,
    -- BULK_REFERENCE/CUTTINGS_FOR_CO/2ND_SUBMISSION/3RD_SUBMISSION
  mk_comment          VARCHAR(500),
  tracking_number     VARCHAR(50),
  sent_date           DATE,
  eta                 DATE,
  extra_20_pct        VARCHAR(10),                          -- NO_NEED/DONE/PENDING
  status              VARCHAR(20)   DEFAULT 'SUBMITTED',    -- SUBMITTED/APPROVED/REJECTED/PENDING
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_bs_item_color ON bulk_submissions(item_id, color_id);
CREATE INDEX idx_bs_season ON bulk_submissions(season);

-- ------------------------------------------------------------
-- fabric_detail_sheets (FDS)
-- MKD-015: 18개국 CNF 가격
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fabric_detail_sheets (
  fds_id              BIGSERIAL     PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  article_name        VARCHAR(200)  NOT NULL,
  ex_fty_price        DECIMAL(10,2),
  fob_price           DECIMAL(10,2),
  price_validity_months INT         DEFAULT 6,
  valid_from_season   VARCHAR(20),
  created_by          UUID          REFERENCES user_profiles(id),
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_fds_item ON fabric_detail_sheets(item_id);

-- ------------------------------------------------------------
-- fds_cnf_prices (FDS 목적지별 CNF 가격)
-- MKD-015: 18개국 × SEA/AIR
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fds_cnf_prices (
  fds_id                  BIGINT        NOT NULL REFERENCES fabric_detail_sheets(fds_id),
  destination_country     VARCHAR(5)    NOT NULL,
  transport_mode          VARCHAR(5)    NOT NULL,            -- ENUM: SEA/AIR
  cnf_price               DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (fds_id, destination_country, transport_mode)
);

-- ------------------------------------------------------------
-- sample_orders (샘플 오더 — Coach)
-- COD-006~007: SR#, 이중 재고
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sample_orders (
  sample_id           BIGSERIAL     PRIMARY KEY,
  sr_number           VARCHAR(30),
  po_code             VARCHAR(30),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  season              VARCHAR(20),
  sp_id               VARCHAR(20)   REFERENCES business_partners(bp_id),
  allocation_status   VARCHAR(10)   DEFAULT 'PENDING',      -- ENUM: DONE/PENDING
  ecv_updated         BOOLEAN       DEFAULT FALSE,
  sr_stock            DECIMAL(10,1),
  actual_stock        DECIMAL(10,1),
  etd                 DATE,
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_sample_sr ON sample_orders(sr_number);
CREATE INDEX idx_sample_item_color ON sample_orders(item_id, color_id);

-- ==================== QUALITY ====================

-- ------------------------------------------------------------
-- test_results (테스트 결과)
-- S06 §2: 5+1항목 Pass/Fail
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS test_results (
  test_id             BIGSERIAL     PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   REFERENCES color_variants(color_id),
  brand               VARCHAR(30)   NOT NULL,
  test_category       VARCHAR(30)   NOT NULL,               -- code_master(TEST_CATEGORY)
  clarification       VARCHAR(5),                           -- ENUM: HB/FW
  trial_number        INT,
  test_lab            VARCHAR(30)   NOT NULL,               -- code_master(TEST_LAB)
  report_number       VARCHAR(50),
  request_date        DATE,
  issue_date          DATE,

  -- 개별 항목 Pass/Fail
  abrasion_taber              VARCHAR(5),                   -- ENUM: PASS/FAIL
  bally_flex                  VARCHAR(5),
  tong_tear                   VARCHAR(5),
  color_fastness_crocking     VARCHAR(5),
  color_fastness_water        VARCHAR(5),
  phenollic_yellowing         VARCHAR(5),                   -- VN만

  -- 종합: 전항목 PASS일 때만 PASS (COD-016)
  overall_result      VARCHAR(10)   NOT NULL DEFAULT 'PENDING',  -- PASS/FAIL/PENDING

  notes               TEXT,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_test_item_color ON test_results(item_id, color_id);
CREATE INDEX idx_test_lab ON test_results(test_lab);
CREATE INDEX idx_test_result ON test_results(overall_result);

-- ------------------------------------------------------------
-- non_conformances (NC 부적합)
-- S06 §3: 2단계 (출하전 FULIN / 출하후 SP)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS non_conformances (
  nc_id               BIGSERIAL     PRIMARY KEY,
  nc_stage            VARCHAR(20)   NOT NULL,               -- ENUM: PRE_SHIPMENT/POST_SHIPMENT
  order_id            VARCHAR(30)   REFERENCES sales_orders(order_id),
  brand               VARCHAR(30),
  sp_id               VARCHAR(20)   REFERENCES business_partners(bp_id),
  item_id             VARCHAR(20)   REFERENCES items(item_id),
  color_id            VARCHAR(20)   REFERENCES color_variants(color_id),

  -- NC 상세
  nc_code             VARCHAR(30)   NOT NULL,               -- code_master(NC_CODE)
  nc_details          TEXT,
  nc_type             VARCHAR(50),
  called_out_date     DATE,

  -- 수량
  order_qty_m         DECIMAL(10,1),
  defective_qty_m     DECIMAL(10,1),
  grade_a_qty_m       DECIMAL(10,1),

  -- CPS (보상)
  cps_qty_m           DECIMAL(10,1),
  cps_cutoff_date     DATE,
  cps_ship_mode       VARCHAR(10),
  cps_invoice_id      VARCHAR(30)   REFERENCES invoices(invoice_id),
  cps_shipment_id     VARCHAR(30)   REFERENCES shipments(shipment_id),

  -- SP 통보
  informed_sp_date    DATE,
  gmail_link          VARCHAR(500),                         -- INT-007 #59

  -- 상태
  status              VARCHAR(20)   DEFAULT 'OPEN',
    -- OPEN/CPS_PENDING/CPS_SHIPPED/CLOSED/CANCELLED
  result              VARCHAR(200),

  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_nc_stage ON non_conformances(nc_stage) WHERE deleted_at IS NULL;
CREATE INDEX idx_nc_order ON non_conformances(order_id);
CREATE INDEX idx_nc_status ON non_conformances(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_nc_sp ON non_conformances(sp_id);

CREATE TRIGGER trg_nc_updated
  BEFORE UPDATE ON non_conformances FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- inspections (검사)
-- FULIN daily + 4Point KR
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inspections (
  inspection_id       BIGSERIAL     PRIMARY KEY,
  shipment_id         VARCHAR(30)   REFERENCES shipments(shipment_id),
  order_id            VARCHAR(30)   REFERENCES sales_orders(order_id),
  inspector_type      VARCHAR(30)   NOT NULL,               -- code_master(INSPECTOR_TYPE)
  inspector_name      VARCHAR(50),
  inspection_date     DATE          NOT NULL,
  result              VARCHAR(15)   NOT NULL,               -- ENUM: PASS/FAIL/CONDITIONAL
  remarks             TEXT,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_insp_shipment ON inspections(shipment_id);
CREATE INDEX idx_insp_date ON inspections(inspection_date);

-- ============================================================
-- RLS (Development + Quality)
-- ============================================================

ALTER TABLE color_trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabric_detail_sheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE fds_cnf_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE sample_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE non_conformances ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;

-- 전체 읽기, 역할별 쓰기
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'color_trials','bulk_submissions','fabric_detail_sheets','fds_cnf_prices',
    'sample_orders','test_results','non_conformances','inspections'
  ])
  LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (true)', tbl || '_read', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''mk_dev'',''coach_dev'',''vn_pdt_test'',''vn_pdt_mk'',''vn_pdt_quality'',''vn_dev'')
    )', tbl || '_write', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''mk_dev'',''coach_dev'',''vn_pdt_test'',''vn_pdt_mk'',''vn_pdt_quality'',''vn_dev'')
    )', tbl || '_update', tbl);
  END LOOP;
END $$;
