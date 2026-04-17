-- ============================================================
-- Migration 00007: Finance 도메인
-- D04 §5: buying_selling, receivables, payables, payments, debit_notes
-- ============================================================

-- ------------------------------------------------------------
-- buying_selling (B&S 매입매출 보고서)
-- "돈 남는지" = CEO 핵심 KPI
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS buying_selling (
  bs_id               BIGSERIAL     PRIMARY KEY,
  invoice_id          VARCHAR(30)   REFERENCES invoices(invoice_id),
  order_id            VARCHAR(30)   REFERENCES sales_orders(order_id),
  bs_region           VARCHAR(5)    NOT NULL,               -- ENUM: KR/VN
  brand               VARCHAR(30)   NOT NULL,               -- code_master(BRAND)
  factory_id          VARCHAR(20)   REFERENCES business_partners(bp_id),
  item_id             VARCHAR(20)   NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(20)   REFERENCES color_variants(color_id),
  qty_m               DECIMAL(10,1) NOT NULL,

  -- 3-currency 모델
  buying_amount       DECIMAL(12,2) NOT NULL,
  buying_currency     VARCHAR(3)    NOT NULL,               -- KR: 'KRW', VN: 'USD'
  selling_amount      DECIMAL(12,2) NOT NULL,
  selling_currency    VARCHAR(3)    NOT NULL DEFAULT 'USD',
  exchange_rate       DECIMAL(10,4),

  -- 마진 (CEO만 열람, D03 §5.2)
  margin_amount       DECIMAL(12,2),
  margin_pct          DECIMAL(5,2),

  -- 부가 비용 (SHP-002)
  courier_fee         DECIMAL(10,2) DEFAULT 0,
  pallet_cost         DECIMAL(10,2) DEFAULT 0,
  vat                 DECIMAL(10,2) DEFAULT 0,
  customs_fee         DECIMAL(10,2) DEFAULT 0,

  etd                 DATE,
  plan_month          VARCHAR(30),

  -- CEO 결재
  approval_status     VARCHAR(20)   DEFAULT 'DRAFT',        -- DRAFT/SUBMITTED/APPROVED/REJECTED
  approved_by         UUID          REFERENCES user_profiles(id),
  approved_date       DATE,

  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_bs_region_brand ON buying_selling(bs_region, brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_bs_invoice ON buying_selling(invoice_id);
CREATE INDEX idx_bs_plan ON buying_selling(plan_month) WHERE deleted_at IS NULL;
CREATE INDEX idx_bs_approval ON buying_selling(approval_status) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_bs_updated
  BEFORE UPDATE ON buying_selling FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- receivables (매출채권)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS receivables (
  receivable_id       BIGSERIAL     PRIMARY KEY,
  invoice_id          VARCHAR(30)   NOT NULL REFERENCES invoices(invoice_id),
  sp_id               VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  entity_id           VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  amount              DECIMAL(12,2) NOT NULL,
  currency            VARCHAR(3)    NOT NULL DEFAULT 'USD',
  due_date            DATE          NOT NULL,
  paid_amount         DECIMAL(12,2) DEFAULT 0,
  status              VARCHAR(20)   DEFAULT 'OPEN',         -- OPEN/PARTIALLY_PAID/PAID/OVERDUE/WRITTEN_OFF
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_recv_sp ON receivables(sp_id);
CREATE INDEX idx_recv_due ON receivables(due_date);
CREATE INDEX idx_recv_status ON receivables(status);

CREATE TRIGGER trg_recv_updated
  BEFORE UPDATE ON receivables FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- payables (매입채무)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payables (
  payable_id          BIGSERIAL     PRIMARY KEY,
  production_order_id VARCHAR(30)   REFERENCES production_orders(po_id),
  factory_id          VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  entity_id           VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  amount              DECIMAL(12,2) NOT NULL,
  currency            VARCHAR(3)    NOT NULL,
  due_date            DATE,
  paid_amount         DECIMAL(12,2) DEFAULT 0,
  status              VARCHAR(20)   DEFAULT 'OPEN',
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_pay_factory ON payables(factory_id);
CREATE INDEX idx_pay_status ON payables(status);

CREATE TRIGGER trg_pay_updated
  BEFORE UPDATE ON payables FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- payments (결제)
-- 물품대(ACC-003) 256컬럼 → 행 기반으로 전환
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  payment_id          BIGSERIAL     PRIMARY KEY,
  payment_type        VARCHAR(15)   NOT NULL,               -- ENUM: RECEIVABLE/PAYABLE
  reference_id        BIGINT        NOT NULL,               -- receivable_id or payable_id
  payment_date        DATE          NOT NULL,
  amount              DECIMAL(12,2) NOT NULL,
  currency            VARCHAR(3)    NOT NULL,
  exchange_rate       DECIMAL(10,4),
  payment_method      VARCHAR(50),                          -- 'TT' / 'LC'
  bank_reference      VARCHAR(100),
  notes               TEXT,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_pmt_type_ref ON payments(payment_type, reference_id);
CREATE INDEX idx_pmt_date ON payments(payment_date);

-- ------------------------------------------------------------
-- debit_notes (VN→KR 내부 비용)
-- VND-004/005/007, D09 Screen N5
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS debit_notes (
  debit_note_id       BIGSERIAL     PRIMARY KEY,
  note_type           VARCHAR(30)   NOT NULL,               -- code_master(DEBIT_NOTE_TYPE)
  from_entity_id      VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  to_entity_id        VARCHAR(30)   NOT NULL REFERENCES solto_entities(entity_id),
  amount              DECIMAL(12,2) NOT NULL,
  currency            VARCHAR(3)    NOT NULL DEFAULT 'USD',
  period              VARCHAR(7),                           -- '2026-04'
  description         TEXT,
  status              VARCHAR(20)   DEFAULT 'DRAFT',        -- DRAFT/ISSUED/PAID
  deleted_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW(),
  created_by          UUID          REFERENCES user_profiles(id)
);

CREATE INDEX idx_dn_type ON debit_notes(note_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_dn_period ON debit_notes(period);

CREATE TRIGGER trg_dn_updated
  BEFORE UPDATE ON debit_notes FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE buying_selling ENABLE ROW LEVEL SECURITY;
ALTER TABLE receivables ENABLE ROW LEVEL SECURITY;
ALTER TABLE payables ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE debit_notes ENABLE ROW LEVEL SECURITY;

-- Finance: 읽기 제한 (경리+CEO+출고+VN Finance만)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'buying_selling','receivables','payables','payments','debit_notes'
  ])
  LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''executive'',''accounting'',''shipping'',''vn_finance'',''vn_sales'')
    )', tbl || '_read', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''accounting'',''shipping'',''vn_finance'')
    )', tbl || '_write', tbl);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (
      (SELECT role FROM user_profiles WHERE id = auth.uid()) IN
      (''admin'',''accounting'',''shipping'',''vn_finance'')
    )', tbl || '_update', tbl);
  END LOOP;
END $$;
