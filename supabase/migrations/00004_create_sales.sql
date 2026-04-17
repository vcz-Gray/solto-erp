-- ============================================================
-- Migration 00004: Sales 도메인
-- D04 §2: sales_orders (통합 위클리 = ERP 핵심), order_events
-- D08: MK32 + Coach34 → 통합 38필드
-- ============================================================

-- ------------------------------------------------------------
-- sales_orders (수주 오더 = 통합 위클리 1행)
-- 솔토 ERP의 핵심 트랜잭션 테이블
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales_orders (
  order_id            VARCHAR(30)   PRIMARY KEY,

  -- [A] 식별 정보
  brand               VARCHAR(30)   NOT NULL,              -- code_master(BRAND)
  sp_id               VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  po_number           VARCHAR(50)   NOT NULL,
  division            VARCHAR(30),                          -- code_master(DIVISION)

  -- [B] 수량
  order_qty_m         DECIMAL(10,1) NOT NULL,
  shipped_qty_m       DECIMAL(10,1) DEFAULT 0,
  open_qty_m          DECIMAL(10,1) GENERATED ALWAYS AS (order_qty_m - shipped_qty_m) STORED,
  unit                VARCHAR(3)    DEFAULT 'M',            -- ENUM: M/YD

  -- [C] 가격 (3-currency)
  selling_price       DECIMAL(10,2),
  selling_currency    VARCHAR(3)    DEFAULT 'USD',
  buying_price        DECIMAL(10,2),
  buying_currency     VARCHAR(3),                           -- 'KRW' / 'USD'
  factory_price       DECIMAL(10,2),
  tooling_cost        DECIMAL(10,2) DEFAULT 0,              -- Coach 전용
  surcharge           DECIMAL(10,2) DEFAULT 0,              -- Coach 전용

  -- [D] 일정
  order_date          DATE,
  sp_request_date     DATE,
  confirmed_xmill     DATE,
  actual_ship_date    DATE,
  lead_time_weeks     INT,
  plan_month          VARCHAR(30),
  season              VARCHAR(20),

  -- [E] 출하/문서
  factory_id          VARCHAR(20)   REFERENCES business_partners(bp_id),
  ship_to_destination VARCHAR(100),
  ship_to_country     VARCHAR(5),
  ship_mode           VARCHAR(10),                          -- ENUM: SEA/AIR/COURIER
  invoice_number      VARCHAR(30),
  pi_issued           BOOLEAN       DEFAULT FALSE,
  pi_issued_date      DATE,
  pi_number           VARCHAR(30),
  stpo_number         VARCHAR(30),
  ml_flag             BOOLEAN       DEFAULT FALSE,
  ml_source           VARCHAR(200),

  -- [F] 품질/개발/기타
  development_status  VARCHAR(50),
  physical_test       VARCHAR(10),                          -- ENUM: PASS/FAIL/PENDING
  chemical_test       VARCHAR(10),
  tc_number           VARCHAR(30),
  order_type          VARCHAR(30)   DEFAULT 'MTO',          -- code_master(ORDER_TYPE)
  order_priority      VARCHAR(20),
  intro_blanket       VARCHAR(50),                          -- Coach 전용
  item_code           VARCHAR(50),                          -- Coach SP Item Code

  -- 상태
  status              VARCHAR(30)   DEFAULT 'DRAFT',
    -- ENUM: DRAFT/CONFIRMED/IN_PRODUCTION/READY_TO_SHIP/
    --       PARTIALLY_SHIPPED/SHIPPED/CLOSED/CANCELLED
  packing_status      VARCHAR(20),                          -- ENUM: PENDING/PACKED/SHIPPED (VN)

  -- 메타
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id),
  updated_by          UUID          REFERENCES user_profiles(id)
);

-- 핵심 인덱스
CREATE INDEX idx_so_brand ON sales_orders(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_sp ON sales_orders(sp_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_item_color ON sales_orders(item_id, color_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_status ON sales_orders(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_plan_month ON sales_orders(plan_month) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_season ON sales_orders(season) WHERE deleted_at IS NULL;
CREATE INDEX idx_so_po ON sales_orders(po_number);
CREATE INDEX idx_so_invoice ON sales_orders(invoice_number);
CREATE INDEX idx_so_factory ON sales_orders(factory_id);
CREATE INDEX idx_so_confirmed ON sales_orders(confirmed_xmill) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_so_updated
  BEFORE UPDATE ON sales_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- order_events (오더 상태 변경 이력)
-- D04 §2.2: 모든 상태 변경 + 수량 변동("100-5") 기록
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_events (
  event_id        BIGSERIAL     PRIMARY KEY,
  order_id        VARCHAR(30)   NOT NULL REFERENCES sales_orders(order_id),
  from_status     VARCHAR(30),
  to_status       VARCHAR(30),
  event_type      VARCHAR(30)   NOT NULL,
    -- CREATED/QTY_CHANGED/PRICE_CHANGED/FACTORY_ASSIGNED/
    -- PI_ISSUED/SHIPPED/PARTIALLY_SHIPPED/INVOICED/CLOSED/CANCELLED/STATUS_CHANGED
  delta_detail    VARCHAR(500),                            -- "500→450" 변경 이력
  notes           TEXT,
  user_id         UUID          REFERENCES user_profiles(id),
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_oe_order ON order_events(order_id);
CREATE INDEX idx_oe_created ON order_events(created_at);
CREATE INDEX idx_oe_type ON order_events(event_type);

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE sales_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;

-- sales_orders: 인증 사용자 읽기 (브랜드 필터는 앱 레벨에서)
CREATE POLICY "so_read" ON sales_orders
  FOR SELECT TO authenticated USING (deleted_at IS NULL);

-- sales_orders: 역할 기반 쓰기
CREATE POLICY "so_write" ON sales_orders
  FOR INSERT TO authenticated WITH CHECK (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
    ('admin','mk_order','coach_order','shipping','vn_sales')
  );

CREATE POLICY "so_update" ON sales_orders
  FOR UPDATE TO authenticated USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
    ('admin','mk_order','coach_order','shipping','vn_sales','accounting')
  );

-- order_events: 읽기 전체, 쓰기 제한
CREATE POLICY "oe_read" ON order_events
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "oe_write" ON order_events
  FOR INSERT TO authenticated WITH CHECK (true);  -- 시스템이 자동 기록
