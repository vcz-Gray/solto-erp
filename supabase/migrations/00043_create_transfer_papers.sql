-- SPEC-07: transfer_papers 테이블
CREATE TABLE IF NOT EXISTS transfer_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number VARCHAR(20) NOT NULL,
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  p_code VARCHAR(50),
  plate_count INTEGER,
  fg_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
  film_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_core_color BOOLEAN DEFAULT false,
  min_threshold_fg DECIMAL(10,2) DEFAULT 0,
  min_threshold_film DECIMAL(10,2) DEFAULT 0,
  group_id UUID REFERENCES transfer_groups(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_tp_roll_number ON transfer_papers(roll_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_tp_product ON transfer_papers(product_id);
CREATE INDEX idx_tp_color ON transfer_papers(color_id);
CREATE INDEX idx_tp_pcode ON transfer_papers(p_code);
CREATE INDEX idx_tp_core ON transfer_papers(is_core_color) WHERE is_core_color = true;
CREATE INDEX idx_tp_group ON transfer_papers(group_id);
CREATE INDEX idx_tp_deleted ON transfer_papers(deleted_at) WHERE deleted_at IS NULL;

CREATE TRIGGER set_tp_updated_at
  BEFORE UPDATE ON transfer_papers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
