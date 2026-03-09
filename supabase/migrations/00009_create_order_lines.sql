-- Migration: 00009_create_order_lines
-- Description: order_lines 테이블 생성 — MK 32열 + Coach 34열 통합 스키마, GENERATED ALWAYS AS 파생 필드, 인덱스

CREATE TABLE order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  factory_id UUID REFERENCES factories(id),
  season_id UUID NOT NULL REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  channel VARCHAR(20),
  order_type VARCHAR(10),
  supplier_name VARCHAR(200),
  po_number VARCHAR(100),
  quantity DECIMAL(12,2) NOT NULL DEFAULT 0,
  shipped_quantity DECIMAL(12,2) DEFAULT 0,
  open_quantity DECIMAL(12,2) GENERATED ALWAYS AS (quantity - shipped_quantity) STORED,
  unit VARCHAR(5) DEFAULT 'M' CHECK (unit IN ('M','YD','KG')),
  selling_price DECIMAL(10,4),
  selling_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_price) STORED,
  buying_price DECIMAL(10,4),
  buying_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * buying_price) STORED,
  base_price DECIMAL(10,4),
  tooling_cost DECIMAL(10,4),
  surcharge DECIMAL(10,4),
  supplier_requested_etd DATE,
  factory_confirmed_etd DATE,
  actual_ship_date DATE,
  destination VARCHAR(200),
  ship_method VARCHAR(10) CHECK (ship_method IN ('AIR','SEA','TRUCK')),
  invoice_number VARCHAR(100),
  pi_sent BOOLEAN DEFAULT false,
  bs_processed BOOLEAN DEFAULT false,
  dev_status VARCHAR(30),
  physical_test VARCHAR(10) CHECK (physical_test IN ('PASS','FAIL','PENDING')),
  test_completed_date DATE,
  plan_month VARCHAR(20),
  plan_stage VARCHAR(20),
  intro_blanket_details TEXT,
  item_code VARCHAR(50),
  order_priority INTEGER,
  lead_time INTEGER,
  payment_terms VARCHAR(100),
  division VARCHAR(50),
  comments TEXT,
  row_color VARCHAR(20) DEFAULT 'WHITE' CHECK (row_color IN ('WHITE','ORANGE','GRAY')),
  status VARCHAR(20) DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','PRODUCING','SHIPPED','COMPLETED','CANCELLED')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_order_lines_brand_season ON order_lines(brand, season_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_status ON order_lines(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_supplier ON order_lines(supplier_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_po ON order_lines(po_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_product ON order_lines(product_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_updated ON order_lines(updated_at);
