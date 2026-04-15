-- Migration: 00017_create_po_parse_lines
-- Description: PO 파싱 결과 라인 테이블

CREATE TABLE po_parse_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  line_number INTEGER NOT NULL,
  -- raw 필드 (원본 텍스트)
  raw_description TEXT,
  raw_color TEXT,
  raw_quantity TEXT,
  raw_unit_price TEXT,
  raw_unit TEXT,
  raw_delivery_date TEXT,
  raw_destination TEXT,
  raw_item_code TEXT,
  -- parsed 필드 (변환된 값)
  parsed_description TEXT,
  parsed_color TEXT,
  parsed_quantity DECIMAL(12,2),
  parsed_unit_price DECIMAL(10,4),
  parsed_unit VARCHAR(5),
  parsed_delivery_date DATE,
  parsed_destination VARCHAR(200),
  parsed_item_code VARCHAR(50),
  -- 매칭 결과
  matched_product_id UUID REFERENCES products(id),
  matched_color_id UUID REFERENCES colors(id),
  product_match_confidence DECIMAL(3,2),
  color_match_confidence DECIMAL(3,2),
  is_new_product BOOLEAN NOT NULL DEFAULT false,
  -- 상태
  line_status VARCHAR(20) NOT NULL DEFAULT 'PARSED'
    CHECK (line_status IN ('PARSED', 'MODIFIED', 'APPROVED', 'REJECTED')),
  modified_by UUID REFERENCES auth.users(id),
  modified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_po_parse_lines_po ON po_parse_lines (purchase_order_id);
CREATE INDEX idx_po_parse_lines_product ON po_parse_lines (matched_product_id);
CREATE INDEX idx_po_parse_lines_new ON po_parse_lines (is_new_product) WHERE is_new_product = true;

CREATE TRIGGER set_po_parse_lines_updated_at
  BEFORE UPDATE ON po_parse_lines
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
