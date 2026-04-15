-- Migration: 00016_create_po_parse_templates
-- Description: 업체별 PO 파싱 템플릿 테이블

CREATE TABLE po_parse_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  template_name VARCHAR(200) NOT NULL,
  file_format VARCHAR(10) NOT NULL CHECK (file_format IN ('PDF', 'XLS', 'XLSX', 'CSV', 'IMG')),
  data_start_row INTEGER NOT NULL,
  header_row INTEGER NOT NULL,
  field_mapping JSONB NOT NULL DEFAULT '{}',
  special_rules JSONB NOT NULL DEFAULT '{}',
  sample_file_path TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_po_parse_templates_supplier_active
  ON po_parse_templates (supplier_id, is_active);

CREATE TRIGGER set_po_parse_templates_updated_at
  BEFORE UPDATE ON po_parse_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
