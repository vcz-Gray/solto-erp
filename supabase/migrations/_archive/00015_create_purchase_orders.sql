-- Migration: 00015_create_purchase_orders
-- Description: purchase_orders 테이블 + updated_at 자동 갱신 함수

-- updated_at 자동 갱신 공통 함수 (최초 생성)
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number VARCHAR(100) NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK', 'COACH', 'KS')),
  received_date DATE NOT NULL DEFAULT CURRENT_DATE,
  po_date DATE,
  source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('EMAIL', 'UPLOAD', 'RMS')),
  source_email_id VARCHAR(200),
  parse_method VARCHAR(20) CHECK (parse_method IN ('TEMPLATE', 'LLM', 'OCR', 'MANUAL')),
  parse_confidence DECIMAL(3,2),
  status VARCHAR(20) NOT NULL DEFAULT 'RECEIVED'
    CHECK (status IN ('RECEIVED', 'PARSING', 'PARSED', 'CONFIRMED', 'REJECTED')),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  total_lines INTEGER,
  total_quantity DECIMAL(12,2),
  currency VARCHAR(3) DEFAULT 'USD',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

-- 조건부 유니크 (soft delete 고려)
CREATE UNIQUE INDEX uq_purchase_orders_po_supplier
  ON purchase_orders (po_number, supplier_id)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_purchase_orders_brand ON purchase_orders (brand);
CREATE INDEX idx_purchase_orders_status ON purchase_orders (status);
CREATE INDEX idx_purchase_orders_supplier ON purchase_orders (supplier_id);
CREATE INDEX idx_purchase_orders_season ON purchase_orders (season_id);
CREATE INDEX idx_purchase_orders_received ON purchase_orders (received_date);

CREATE TRIGGER set_purchase_orders_updated_at
  BEFORE UPDATE ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER audit_purchase_orders
  AFTER INSERT OR UPDATE OR DELETE ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
