-- SPEC-05: buying_selling_lines 테이블
CREATE TABLE IF NOT EXISTS buying_selling_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bs_id UUID NOT NULL REFERENCES buying_selling(id) ON DELETE CASCADE,
  shipment_line_id UUID REFERENCES shipment_lines(id),
  order_line_id UUID REFERENCES order_lines(id),
  line_number INTEGER,
  product_name VARCHAR(200),
  color_name VARCHAR(100),
  quantity DECIMAL(12,2),
  unit VARCHAR(5),
  buying_unit_price DECIMAL(10,4),
  selling_unit_price DECIMAL(10,4),
  buying_amount DECIMAL(15,2) GENERATED ALWAYS AS (quantity * buying_unit_price) STORED,
  selling_amount DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_unit_price) STORED,
  margin DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_unit_price - quantity * buying_unit_price) STORED,
  po_number VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 인덱스
CREATE INDEX idx_bsl_bs ON buying_selling_lines(bs_id);
CREATE INDEX idx_bsl_order_line ON buying_selling_lines(order_line_id);

-- 복합 유니크
ALTER TABLE buying_selling_lines ADD CONSTRAINT uq_bsl_bs_shipment_line
  UNIQUE (bs_id, shipment_line_id);
