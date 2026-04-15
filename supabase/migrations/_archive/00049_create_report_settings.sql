-- SPEC-08: report_send_logs + report_settings 테이블
CREATE TABLE IF NOT EXISTS report_send_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_report_id UUID REFERENCES daily_reports(id),
  recipient_email VARCHAR(255) NOT NULL,
  recipient_type VARCHAR(10) CHECK (recipient_type IN ('TO','CC')),
  gmail_message_id VARCHAR(200),
  send_status VARCHAR(20) DEFAULT 'PENDING' CHECK (send_status IN ('PENDING','SENT','FAILED')),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_rsl_report ON report_send_logs(daily_report_id);
CREATE INDEX idx_rsl_status ON report_send_logs(send_status);

CREATE TABLE IF NOT EXISTS report_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type VARCHAR(20) NOT NULL UNIQUE CHECK (report_type IN ('MK_DAILY','COACH_DAILY')),
  schedule_time TIME NOT NULL DEFAULT '18:00',
  schedule_timezone VARCHAR(50) DEFAULT 'Asia/Seoul',
  is_active BOOLEAN DEFAULT true,
  recipients_to JSONB DEFAULT '[]',
  recipients_cc JSONB DEFAULT '[]',
  included_sections JSONB DEFAULT '[]',
  email_subject_template VARCHAR(500),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

CREATE TRIGGER set_rs_updated_at
  BEFORE UPDATE ON report_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 시드 데이터
INSERT INTO report_settings (report_type, included_sections, email_subject_template) VALUES
  ('MK_DAILY', '["new_orders","qty_changes","season_summary","open_balance"]', '[SOLTO] MK Daily Report - {date}'),
  ('COACH_DAILY', '["new_orders","qty_changes","fy_summary","brand_summary","plan_stage"]', '[SOLTO] Coach Daily Report - {date}');
