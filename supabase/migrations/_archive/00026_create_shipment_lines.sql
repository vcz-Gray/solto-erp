-- Migration: 00026_create_shipment_lines
-- Description: 출고 라인 테이블 생성

CREATE TABLE shipment_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  order_line_id UUID NOT NULL REFERENCES order_lines(id),
  line_number INTEGER NOT NULL,
  product_name VARCHAR(200),
  color_name VARCHAR(100),
  shipped_quantity DECIMAL(12,2) NOT NULL DEFAULT 0,
  unit VARCHAR(5) DEFAULT 'YD',
  roll_count INTEGER DEFAULT 0,
  weight_kg DECIMAL(10,2) DEFAULT 0,
  buying_unit_price DECIMAL(10,4),
  selling_unit_price DECIMAL(10,4),
  buying_amount DECIMAL(15,2) GENERATED ALWAYS AS (shipped_quantity * buying_unit_price) STORED,
  selling_amount DECIMAL(15,2) GENERATED ALWAYS AS (shipped_quantity * selling_unit_price) STORED,
  hs_code VARCHAR(20),
  po_number VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(shipment_id, order_line_id)
);

CREATE INDEX idx_shipment_lines_shipment ON shipment_lines(shipment_id);
CREATE INDEX idx_shipment_lines_order ON shipment_lines(order_line_id);
