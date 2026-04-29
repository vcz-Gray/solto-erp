-- D04d 반영: STPO 다중 그룹/라인 + Invoice 16박스 양식 풀 지원
-- 출처: MKO-006/MKO-009/SHP-007 PDF 풀스캔, S03/S04, IMPL03

BEGIN;

-- ─────────────────────────────────────────────────────────
-- production_orders 헤더 보강
-- ─────────────────────────────────────────────────────────
ALTER TABLE production_orders
  ADD COLUMN IF NOT EXISTS attn_override      VARCHAR(300),
  ADD COLUMN IF NOT EXISTS season             VARCHAR(20),
  ADD COLUMN IF NOT EXISTS delivery_to        VARCHAR(100),
  ADD COLUMN IF NOT EXISTS payment_terms_code VARCHAR(30),
  ADD COLUMN IF NOT EXISTS packing_note       TEXT,
  ADD COLUMN IF NOT EXISTS color_std_note     TEXT,
  ADD COLUMN IF NOT EXISTS non_phthalate      BOOLEAN DEFAULT TRUE;

ALTER TABLE production_orders ALTER COLUMN item_id DROP NOT NULL;
ALTER TABLE production_orders ALTER COLUMN color_id DROP NOT NULL;
ALTER TABLE production_orders ALTER COLUMN total_qty_m DROP NOT NULL;

-- 다중 ATTN 표기 ('조학동 전무님, 조덕호 팀장님' 등)
ALTER TABLE business_partners ALTER COLUMN contact_name TYPE VARCHAR(300);

-- ─────────────────────────────────────────────────────────
-- production_order_lines (다중 그룹 + 다중 컬러)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS production_order_lines (
  line_id              BIGSERIAL PRIMARY KEY,
  po_id                VARCHAR(30) NOT NULL REFERENCES production_orders(po_id) ON DELETE CASCADE,
  group_no             INT NOT NULL DEFAULT 1,
  description_category VARCHAR(50),
  item_id              VARCHAR(20) NOT NULL REFERENCES items(item_id),
  color_id             VARCHAR(20) NOT NULL REFERENCES color_variants(color_id),
  qty_m                DECIMAL(10,1) NOT NULL,
  stock_qty_m          DECIMAL(10,1) NOT NULL DEFAULT 0,
  unit_price           DECIMAL(10,4),
  unit_price_term_code VARCHAR(20) DEFAULT 'FOB',
  currency             VARCHAR(3)  NOT NULL DEFAULT 'USD',
  line_amount          DECIMAL(12,2) GENERATED ALWAYS AS (qty_m * unit_price) STORED,
  line_no              INT NOT NULL DEFAULT 1,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (po_id, group_no, line_no)
);

CREATE INDEX IF NOT EXISTS idx_pol_po ON production_order_lines(po_id);
CREATE INDEX IF NOT EXISTS idx_pol_item ON production_order_lines(item_id);

-- ─────────────────────────────────────────────────────────
-- production_order_remarks (REMARKS 6항)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS production_order_remarks (
  remark_id   BIGSERIAL PRIMARY KEY,
  po_id       VARCHAR(30) NOT NULL REFERENCES production_orders(po_id) ON DELETE CASCADE,
  seq         INT NOT NULL,
  text        TEXT NOT NULL,
  is_warning  BOOLEAN DEFAULT FALSE,
  UNIQUE (po_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_por_po ON production_order_remarks(po_id);

-- ─────────────────────────────────────────────────────────
-- invoices 16박스 보강
-- ─────────────────────────────────────────────────────────
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS bill_to_label         VARCHAR(50)  DEFAULT 'For account&Risk messrs',
  ADD COLUMN IF NOT EXISTS account_bp_id         VARCHAR(20)  REFERENCES business_partners(bp_id),
  ADD COLUMN IF NOT EXISTS notify_party_text     TEXT,
  ADD COLUMN IF NOT EXISTS port_of_loading       VARCHAR(100),
  ADD COLUMN IF NOT EXISTS final_destination     VARCHAR(100),
  ADD COLUMN IF NOT EXISTS carrier               VARCHAR(50),
  ADD COLUMN IF NOT EXISTS sailing_date          DATE,
  ADD COLUMN IF NOT EXISTS lc_no_date            VARCHAR(100),
  ADD COLUMN IF NOT EXISTS lc_issuing_bank       TEXT,
  ADD COLUMN IF NOT EXISTS remarks_text          TEXT,
  ADD COLUMN IF NOT EXISTS shipping_marks        JSONB,
  ADD COLUMN IF NOT EXISTS show_compensation_col BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS show_sample_label     BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS show_fob_label        BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS hs_code               VARCHAR(20),
  ADD COLUMN IF NOT EXISTS freight_account_no    VARCHAR(50),
  ADD COLUMN IF NOT EXISTS metadata              JSONB;

-- SP별 Box 2 라벨 디폴트 (SP 마스터 보강)
ALTER TABLE business_partners
  ADD COLUMN IF NOT EXISTS default_invoice_label VARCHAR(50);

-- ─────────────────────────────────────────────────────────
-- invoice_lines 그룹 + 변형 + 보상
-- ─────────────────────────────────────────────────────────
ALTER TABLE invoice_lines
  ADD COLUMN IF NOT EXISTS group_no                  INT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS group_label               VARCHAR(100),
  ADD COLUMN IF NOT EXISTS item_description_override VARCHAR(200),
  ADD COLUMN IF NOT EXISTS color_pantone             VARCHAR(20),
  ADD COLUMN IF NOT EXISTS compensation_qty_m        DECIMAL(10,1) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS line_no                   INT;

CREATE INDEX IF NOT EXISTS idx_il_group ON invoice_lines(invoice_id, group_no, line_no);

-- ─────────────────────────────────────────────────────────
-- RLS — 신규 테이블
-- ─────────────────────────────────────────────────────────
ALTER TABLE production_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_order_remarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pol_read" ON production_order_lines
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "pol_write" ON production_order_lines
  FOR ALL TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order')
  );

CREATE POLICY "por_read" ON production_order_remarks
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "por_write" ON production_order_remarks
  FOR ALL TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order')
  );

COMMIT;
