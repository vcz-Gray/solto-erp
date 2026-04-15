-- SPEC-06: production_tracking + production_stage_logs 테이블
CREATE TABLE IF NOT EXISTS production_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_line_id UUID REFERENCES order_lines(id),
  factory_id UUID REFERENCES factories(id),
  batch_number INTEGER NOT NULL DEFAULT 1,
  batch_qty DECIMAL(12,2),
  batch_input_date DATE,
  current_stage_id UUID REFERENCES process_stage_masters(id),
  stage_started_at TIMESTAMPTZ,
  stage_completed_at TIMESTAMPTZ,
  expected_completion_date DATE,
  factory_report_id VARCHAR(200),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

ALTER TABLE production_tracking ADD CONSTRAINT uq_pt_order_batch
  UNIQUE (order_line_id, batch_number);

CREATE INDEX idx_pt_order ON production_tracking(order_line_id);
CREATE INDEX idx_pt_factory ON production_tracking(factory_id);
CREATE INDEX idx_pt_stage ON production_tracking(current_stage_id);
CREATE INDEX idx_pt_expected ON production_tracking(expected_completion_date);

CREATE TRIGGER set_pt_updated_at
  BEFORE UPDATE ON production_tracking
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- production_stage_logs
CREATE TABLE IF NOT EXISTS production_stage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_tracking_id UUID NOT NULL REFERENCES production_tracking(id) ON DELETE CASCADE,
  from_stage_id UUID REFERENCES process_stage_masters(id),
  to_stage_id UUID NOT NULL REFERENCES process_stage_masters(id),
  changed_at TIMESTAMPTZ DEFAULT now(),
  changed_by UUID REFERENCES auth.users(id),
  source VARCHAR(20) CHECK (source IN ('MANUAL','EXCEL_UPLOAD','AUTO')),
  notes TEXT
);

CREATE INDEX idx_psl_tracking ON production_stage_logs(production_tracking_id, changed_at);
