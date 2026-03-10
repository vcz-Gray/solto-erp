-- SPEC-08: daily_reports + daily_report_snapshots 테이블
CREATE TABLE IF NOT EXISTS daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date DATE NOT NULL,
  report_type VARCHAR(20) CHECK (report_type IN ('MK_DAILY','COACH_DAILY')),
  brand VARCHAR(10) CHECK (brand IN ('MK','COACH','KS')),
  season_id UUID REFERENCES seasons(id),
  html_content TEXT,
  excel_file_path TEXT,
  summary_json JSONB,
  status VARCHAR(20) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','GENERATED','SENT','FAILED')),
  generated_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  trigger_type VARCHAR(20) CHECK (trigger_type IN ('SCHEDULED','MANUAL')),
  triggered_by UUID REFERENCES auth.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_dr_date_type ON daily_reports(report_date, report_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_dr_date ON daily_reports(report_date);
CREATE INDEX idx_dr_type ON daily_reports(report_type);
CREATE INDEX idx_dr_brand ON daily_reports(brand);
CREATE INDEX idx_dr_status ON daily_reports(status);

CREATE TRIGGER set_dr_updated_at
  BEFORE UPDATE ON daily_reports
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- daily_report_snapshots
CREATE TABLE IF NOT EXISTS daily_report_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_report_id UUID NOT NULL REFERENCES daily_reports(id) ON DELETE CASCADE,
  snapshot_type VARCHAR(30) CHECK (snapshot_type IN ('NEW_ORDER','QTY_CHANGE','SHIPMENT_COMPLETE','CANCELLED','SEASON_SUMMARY','OPEN_BALANCE')),
  data_json JSONB NOT NULL DEFAULT '{}',
  record_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_drs_report ON daily_report_snapshots(daily_report_id);
CREATE INDEX idx_drs_type ON daily_report_snapshots(snapshot_type);
