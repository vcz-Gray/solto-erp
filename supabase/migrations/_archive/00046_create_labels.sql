-- SPEC-07: label_templates + labels 테이블
CREATE TABLE IF NOT EXISTS label_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_name VARCHAR(100) NOT NULL,
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH')),
  label_type VARCHAR(10) NOT NULL CHECK (label_type IN ('SAMPLE','BULK')),
  layout_config JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_lt_brand_type ON label_templates(brand, label_type);

CREATE TRIGGER set_lt_updated_at
  BEFORE UPDATE ON label_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 시드 데이터: 4종 기본 템플릿
INSERT INTO label_templates (template_name, brand, label_type, layout_config) VALUES
  ('MK 샘플 라벨', 'MK', 'SAMPLE', '{"width":100,"height":60,"fontSize":10,"showLogo":true}'),
  ('MK 벌크 라벨', 'MK', 'BULK', '{"width":100,"height":60,"fontSize":10,"showLogo":true}'),
  ('Coach 샘플 라벨', 'COACH', 'SAMPLE', '{"width":100,"height":60,"fontSize":10,"showLogo":true}'),
  ('Coach 벌크 라벨', 'COACH', 'BULK', '{"width":100,"height":60,"fontSize":10,"showLogo":true}');

-- labels
CREATE TABLE IF NOT EXISTS labels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label_template_id UUID REFERENCES label_templates(id),
  batch_id UUID,
  source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('ORDER_LINE','DEVELOPMENT_RECORD')),
  source_id UUID NOT NULL,
  to_company VARCHAR(200),
  attn VARCHAR(200),
  from_company VARCHAR(200) DEFAULT 'SOLTO',
  po_number VARCHAR(100),
  item_name VARCHAR(200),
  color_name VARCHAR(100),
  quantity DECIMAL(12,2),
  label_date DATE,
  file_path TEXT,
  status VARCHAR(20) CHECK (status IN ('GENERATED','PRINTED')),
  printed_at TIMESTAMPTZ,
  printed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_labels_batch ON labels(batch_id);
CREATE INDEX idx_labels_source ON labels(source_type, source_id);
CREATE INDEX idx_labels_template ON labels(label_template_id);
CREATE INDEX idx_labels_created ON labels(created_at);
