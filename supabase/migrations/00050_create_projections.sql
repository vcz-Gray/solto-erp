-- SPEC-08: projections 테이블
CREATE TABLE IF NOT EXISTS projections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  season_id UUID NOT NULL REFERENCES seasons(id),
  supplier_id UUID REFERENCES suppliers(id),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  projection_type VARCHAR(20) CHECK (projection_type IN ('BLANKET','ACTUAL','VMI','MTO','GAORDER')),
  projected_quantity DECIMAL(12,2) NOT NULL DEFAULT 0,
  projected_amount DECIMAL(15,2),
  unit VARCHAR(5) DEFAULT 'M',
  plan_month VARCHAR(20),
  plan_stage VARCHAR(20),
  source_file TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_proj_brand ON projections(brand);
CREATE INDEX idx_proj_season ON projections(season_id);
CREATE INDEX idx_proj_supplier ON projections(supplier_id);
CREATE INDEX idx_proj_product ON projections(product_id);
CREATE INDEX idx_proj_color ON projections(color_id);

CREATE UNIQUE INDEX idx_proj_unique ON projections(brand, season_id, supplier_id, product_id, color_id, projection_type, plan_month) WHERE deleted_at IS NULL;

CREATE TRIGGER set_proj_updated_at
  BEFORE UPDATE ON projections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
