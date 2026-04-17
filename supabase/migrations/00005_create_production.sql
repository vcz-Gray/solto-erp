-- ============================================================
-- Migration 00005: Production 도메인
-- D04 §3: production_orders(STPO), production_lots,
--   film_orders, ink_inventory, ml_inventory
-- ============================================================

-- ------------------------------------------------------------
-- production_orders (공장 발주 = STPO)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS production_orders (
  po_id               VARCHAR(30)   PRIMARY KEY,            -- STPO-26-123
  order_id            VARCHAR(30)   REFERENCES sales_orders(order_id),
  factory_id          VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  total_qty_m         DECIMAL(10,1) NOT NULL,
  stock_qty_m         DECIMAL(10,1) DEFAULT 0,              -- ML 우선 소진분
  remarks             TEXT,
  approval_chain      VARCHAR(200),                         -- '담당→과장→이사→이사'
  status              VARCHAR(20)   DEFAULT 'DRAFT',        -- DRAFT/ISSUED/IN_PRODUCTION/COMPLETED/CANCELLED
  issued_by           UUID          REFERENCES user_profiles(id),
  issued_date         DATE,
  vn_handler          UUID          REFERENCES user_profiles(id),  -- VN Jamie
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_po_factory ON production_orders(factory_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_po_order ON production_orders(order_id);
CREATE INDEX idx_po_status ON production_orders(status) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_po_updated
  BEFORE UPDATE ON production_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- production_lots (생산 차수)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS production_lots (
  lot_id                  BIGSERIAL     PRIMARY KEY,
  production_order_id     VARCHAR(30)   NOT NULL REFERENCES production_orders(po_id),
  lot_number              VARCHAR(20)   NOT NULL,            -- '1차' / '2차' / '재고'
  qty_m                   DECIMAL(10,1) NOT NULL,
  status                  VARCHAR(20)   DEFAULT 'PLANNED',   -- PLANNED/IN_PROGRESS/COMPLETED/CANCELLED
  process_status          VARCHAR(50),                       -- 씨원: '출고완료'/'검사완료'/'AIR'
  post_processing_date    DATE,
  completed_date          DATE,
  created_at              TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_lot_po ON production_lots(production_order_id);

-- ------------------------------------------------------------
-- film_orders (전사지 발주)
-- S03 §3, D09 Screen N1
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS film_orders (
  film_order_id       BIGSERIAL     PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   REFERENCES color_variants(color_id),
  film_type           VARCHAR(10)   NOT NULL,                -- ENUM: PVC/PU/GP4
  qty_m               DECIMAL(10,1) NOT NULL,
  destination         VARCHAR(5)    NOT NULL,                -- ENUM: VN/KR
  tracking_number     VARCHAR(50),
  erica_invoice_ref   VARCHAR(50),
  order_date          DATE,
  ship_date           DATE,
  received_date       DATE,
  status              VARCHAR(20)   DEFAULT 'ORDERED',       -- ORDERED/SHIPPED/RECEIVED/CANCELLED
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_film_item ON film_orders(item_id);
CREATE INDEX idx_film_status ON film_orders(status);

CREATE TRIGGER trg_film_updated
  BEFORE UPDATE ON film_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- ink_inventory (VN DTP 잉크 재고)
-- VND-001, D09 Screen N3
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ink_inventory (
  ink_id              BIGSERIAL     PRIMARY KEY,
  machine_id          VARCHAR(20)   NOT NULL,                -- 'Machine 1'/'Machine 3'/'Machine 6'/'Machine 7'
  ink_color           VARCHAR(3)    NOT NULL,                -- ENUM: C/M/Y/BK/LC/LM/R
  quantity_box        DECIMAL(6,2)  NOT NULL,
  week_number         INT           NOT NULL,
  snapshot_date       DATE          NOT NULL,

  UNIQUE (machine_id, ink_color, snapshot_date)
);

-- ------------------------------------------------------------
-- ml_inventory (Market Leftover 재고)
-- S01 §5, D09 Screen 14
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ml_inventory (
  ml_id               BIGSERIAL     PRIMARY KEY,
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  factory_id          VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  season              VARCHAR(20)   NOT NULL,
  original_po_qty_m   DECIMAL(10,1),
  produced_qty_m      DECIMAL(10,1),
  used_qty_m          DECIMAL(10,1) DEFAULT 0,
  remaining_qty_m     DECIMAL(10,1) NOT NULL,
  ml_rule_applied     VARCHAR(20),                           -- 'FULL'/'5PCT'/'3PCT'
  recolor_possible    VARCHAR(10),                           -- ENUM: YES/NO/PENDING
  recolor_target_season VARCHAR(20),
  recolor_cost        DECIMAL(10,2),
  status              VARCHAR(20)   DEFAULT 'ACTIVE',        -- ACTIVE/RECOLORED/CONSUMED/WRITTEN_OFF
  confirmed_date      DATE,
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_ml_item_color ON ml_inventory(item_id, color_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_ml_factory ON ml_inventory(factory_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_ml_status ON ml_inventory(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_ml_season ON ml_inventory(season);

CREATE TRIGGER trg_ml_updated
  BEFORE UPDATE ON ml_inventory FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE production_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE film_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE ink_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_inventory ENABLE ROW LEVEL SECURITY;

-- 읽기: 인증 전체, 쓰기: 역할 기반
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'production_orders', 'production_lots', 'film_orders', 'ink_inventory', 'ml_inventory'
  ])
  LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (true)', tbl || '_read', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''mk_order'',''coach_order'',''vn_pdt_mk'',''vn_pdt_quality'',''vn_design'',''shipping'')
    )', tbl || '_write', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''mk_order'',''coach_order'',''vn_pdt_mk'',''vn_pdt_quality'',''vn_design'',''shipping'')
    )', tbl || '_update', tbl);
  END LOOP;
END $$;
