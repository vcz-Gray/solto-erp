-- Migration: 00025_create_shipments
-- Description: 출고 헤더 테이블 생성

CREATE TABLE shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  factory_id UUID REFERENCES factories(id),
  supplier_id UUID REFERENCES suppliers(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  invoice_number VARCHAR(50) UNIQUE,
  shipment_date DATE,
  ship_method VARCHAR(10) CHECK (ship_method IN ('AIR','SEA','TRUCK')),
  destination VARCHAR(200),
  origin VARCHAR(200),
  payment_terms VARCHAR(200),
  total_lines INTEGER DEFAULT 0,
  total_quantity DECIMAL(12,2) DEFAULT 0,
  total_rolls INTEGER DEFAULT 0,
  total_weight_kg DECIMAL(10,2) DEFAULT 0,
  total_buying_amount DECIMAL(15,2) DEFAULT 0,
  total_selling_amount DECIMAL(15,2) DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'USD',
  shipment_type VARCHAR(20) DEFAULT 'EXPORT' CHECK (shipment_type IN ('EXPORT','DOMESTIC','SAMPLE')),
  document_type VARCHAR(20) DEFAULT 'CI_PL' CHECK (document_type IN ('CI_PL','TRANSACTION_STATEMENT')),
  status VARCHAR(20) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','CANCELLED')),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  cancel_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_shipments_factory ON shipments(factory_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_shipments_supplier ON shipments(supplier_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_shipments_season ON shipments(season_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_shipments_brand ON shipments(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_shipments_status ON shipments(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_shipments_date ON shipments(shipment_date);

CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON shipments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
