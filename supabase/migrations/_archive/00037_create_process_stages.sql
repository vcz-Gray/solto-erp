-- SPEC-06: process_stage_masters 테이블 + 시드 데이터
CREATE TABLE IF NOT EXISTS process_stage_masters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stage_name VARCHAR(100) NOT NULL,
  stage_order INTEGER NOT NULL,
  product_type VARCHAR(50),
  description TEXT,
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

ALTER TABLE process_stage_masters ADD CONSTRAINT uq_stage_type_order
  UNIQUE (product_type, stage_order);

-- 기본 공정 단계 시드 데이터
INSERT INTO process_stage_masters (stage_name, stage_order, is_default) VALUES
  ('원단생산', 1, true),
  ('전사', 2, true),
  ('검사', 3, true),
  ('포장', 4, true),
  ('출고', 5, true);

CREATE TRIGGER set_process_stages_updated_at
  BEFORE UPDATE ON process_stage_masters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
