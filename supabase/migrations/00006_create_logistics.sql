-- ============================================================
-- Migration 00006: Logistics 도메인
-- D04 §4: shipments, shipment_lines, invoices, invoice_lines,
--   document_references
-- ============================================================

-- ------------------------------------------------------------
-- shipments (출하)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipments (
  shipment_id         VARCHAR(30)   PRIMARY KEY,
  shipment_type       VARCHAR(30)   NOT NULL,              -- code_master(SHIPMENT_TYPE)
  entity_id           VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  sp_id               VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  account_bp_id       VARCHAR(20)   REFERENCES business_partners(bp_id),  -- 청구처 ≠ 수화인
  brand               VARCHAR(30),                          -- code_master(BRAND)
  etd                 DATE,
  eta                 DATE,
  actual_ship_date    DATE,
  ship_mode           VARCHAR(10)   NOT NULL,               -- ENUM: SEA/AIR/COURIER
  forwarder_id        VARCHAR(20)   REFERENCES business_partners(bp_id),
  bl_type             VARCHAR(15),                          -- ENUM: SURRENDER/ORIGINAL
  bl_number           VARCHAR(50),
  on_behalf_of        VARCHAR(200),                         -- 3자무역: 'ON BEHALF OF SOLTO INDUSTRIES'
  freight_terms       VARCHAR(10)   DEFAULT 'COLLECT',      -- ENUM: COLLECT/PREPAID
  description_of_goods VARCHAR(200) DEFAULT 'WOVEN FABRIC',
  total_qty_m         DECIMAL(10,1),
  total_rolls         INT,
  gross_weight_kg     DECIMAL(10,2),
  volume_cbm          DECIMAL(8,4),
  status              VARCHAR(30)   DEFAULT 'BOOKING_REQUESTED',
    -- BOOKING_REQUESTED/BOOKED/PACKED/SHIPPED/IN_TRANSIT/DELIVERED/CANCELLED
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_ship_type ON shipments(shipment_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_ship_sp ON shipments(sp_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_ship_status ON shipments(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_ship_etd ON shipments(etd) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_ship_updated
  BEFORE UPDATE ON shipments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- shipment_lines (출하 라인)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shipment_lines (
  line_id             BIGSERIAL     PRIMARY KEY,
  shipment_id         VARCHAR(30)   NOT NULL REFERENCES shipments(shipment_id),
  order_id            VARCHAR(30)   NOT NULL REFERENCES sales_orders(order_id),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   NOT NULL REFERENCES color_variants(color_id),
  qty_m               DECIMAL(10,1) NOT NULL,
  rolls               INT,
  unit_price          DECIMAL(10,2),
  total_amount        DECIMAL(12,2),
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_sl_shipment ON shipment_lines(shipment_id);
CREATE INDEX idx_sl_order ON shipment_lines(order_id);

-- ------------------------------------------------------------
-- 인보이스 채번 시퀀스 (D10 §30)
-- ------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS inv_k_seq START 1;
CREATE SEQUENCE IF NOT EXISTS inv_v_seq START 1;
CREATE SEQUENCE IF NOT EXISTS inv_g_seq START 1;
CREATE SEQUENCE IF NOT EXISTS inv_0_seq START 1;

-- 채번 함수
CREATE OR REPLACE FUNCTION generate_invoice_number(inv_type TEXT)
RETURNS TEXT AS $$
DECLARE
  year_prefix TEXT;
  seq_val INT;
BEGIN
  year_prefix := TO_CHAR(NOW(), 'YY');

  CASE inv_type
    WHEN 'K' THEN seq_val := nextval('inv_k_seq');
    WHEN 'V' THEN seq_val := nextval('inv_v_seq');
    WHEN 'G' THEN seq_val := nextval('inv_g_seq');
    WHEN '0' THEN seq_val := nextval('inv_0_seq');
    ELSE RAISE EXCEPTION 'Unknown invoice type: %', inv_type;
  END CASE;

  RETURN 'ST-' || year_prefix || '-' || inv_type || LPAD(seq_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------
-- invoices (인보이스)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
  invoice_id          VARCHAR(30)   PRIMARY KEY,
  invoice_number      VARCHAR(30)   NOT NULL UNIQUE,
  invoice_type        VARCHAR(10)   NOT NULL,               -- code_master(INVOICE_TYPE): K/V/G/ZERO
  shipment_id         VARCHAR(30)   REFERENCES shipments(shipment_id),
  entity_id           VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  sp_id               VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  invoice_date        DATE          NOT NULL,
  currency            VARCHAR(3)    NOT NULL DEFAULT 'USD',
  total_amount        DECIMAL(12,2) NOT NULL,
  description_of_goods VARCHAR(200),
  remark              VARCHAR(500),
  payment_terms       VARCHAR(30),
  payment_due_date    DATE,
  status              VARCHAR(20)   DEFAULT 'DRAFT',
    -- DRAFT/ISSUED/SENT/PARTIALLY_PAID/PAID/OVERDUE/CANCELLED
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_inv_number ON invoices(invoice_number);
CREATE INDEX idx_inv_sp ON invoices(sp_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_inv_status ON invoices(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_inv_due ON invoices(payment_due_date) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_inv_updated
  BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- invoice_lines (인보이스 라인)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoice_lines (
  line_id             BIGSERIAL     PRIMARY KEY,
  invoice_id          VARCHAR(30)   NOT NULL REFERENCES invoices(invoice_id),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   REFERENCES color_variants(color_id),
  po_number           VARCHAR(50),
  qty_m               DECIMAL(10,1) NOT NULL,
  unit_price          DECIMAL(10,2) NOT NULL,
  total_amount        DECIMAL(12,2) NOT NULL,
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_il_invoice ON invoice_lines(invoice_id);

-- ------------------------------------------------------------
-- document_references (문서 간 참조)
-- D04 §4.5: PO→STPO→출하→인보이스→B&S 전체 추적
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_references (
  ref_id              BIGSERIAL     PRIMARY KEY,
  source_doc_type     VARCHAR(30)   NOT NULL,
  source_doc_id       VARCHAR(30)   NOT NULL,
  target_doc_type     VARCHAR(30)   NOT NULL,
  target_doc_id       VARCHAR(30)   NOT NULL,
  ref_type            VARCHAR(30)   NOT NULL,
    -- CREATED_FROM/INVOICED_BY/COMPENSATED_BY/CLOSED_BY/DERIVED_FROM/ALLOCATED_TO
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_dr_source ON document_references(source_doc_type, source_doc_id);
CREATE INDEX idx_dr_target ON document_references(target_doc_type, target_doc_id);

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_references ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'shipments','shipment_lines','invoices','invoice_lines','document_references'
  ])
  LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (true)', tbl || '_read', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''shipping'',''vn_sales'',''accounting'',''mk_order'',''coach_order'')
    )', tbl || '_write', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''shipping'',''vn_sales'',''accounting'')
    )', tbl || '_update', tbl);
  END LOOP;
END $$;
