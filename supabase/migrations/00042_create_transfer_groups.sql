-- SPEC-07: transfer_groups 테이블
CREATE TABLE IF NOT EXISTS transfer_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name VARCHAR(300) NOT NULL,
  base_item_name VARCHAR(200),
  base_color_name VARCHAR(100),
  p_code VARCHAR(50),
  quality_variants JSONB DEFAULT '[]',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

ALTER TABLE transfer_groups ADD CONSTRAINT uq_tg_item_color_pcode
  UNIQUE (base_item_name, base_color_name, p_code);

CREATE INDEX idx_tg_pcode ON transfer_groups(p_code);

CREATE TRIGGER set_tg_updated_at
  BEFORE UPDATE ON transfer_groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
