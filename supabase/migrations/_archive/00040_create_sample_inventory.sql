-- SPEC-06: sample_inventory + inventory_transactions 테이블
CREATE TABLE IF NOT EXISTS sample_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  factory_id UUID REFERENCES factories(id),
  season_id UUID REFERENCES seasons(id),
  qty_meters DECIMAL(10,2) NOT NULL DEFAULT 0,
  min_threshold_meters DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

ALTER TABLE sample_inventory ADD CONSTRAINT uq_si_product_color_factory_season
  UNIQUE (product_id, color_id, factory_id, season_id);

CREATE INDEX idx_si_product ON sample_inventory(product_id);
CREATE INDEX idx_si_color ON sample_inventory(color_id);
CREATE INDEX idx_si_factory ON sample_inventory(factory_id);
CREATE INDEX idx_si_season ON sample_inventory(season_id);

CREATE TRIGGER set_si_updated_at
  BEFORE UPDATE ON sample_inventory
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- inventory_transactions
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sample_inventory_id UUID NOT NULL REFERENCES sample_inventory(id) ON DELETE CASCADE,
  transaction_type VARCHAR(15) NOT NULL CHECK (transaction_type IN ('IN','OUT','CARRYOVER','ADJUSTMENT')),
  qty_meters DECIMAL(10,2) NOT NULL,
  reference_type VARCHAR(30),
  reference_id UUID,
  from_season_id UUID REFERENCES seasons(id),
  to_season_id UUID REFERENCES seasons(id),
  notes TEXT,
  transacted_at TIMESTAMPTZ DEFAULT now(),
  transacted_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_it_inventory ON inventory_transactions(sample_inventory_id);
CREATE INDEX idx_it_type ON inventory_transactions(transaction_type);
CREATE INDEX idx_it_date ON inventory_transactions(transacted_at);
