-- SPEC-06: color_comments 테이블
CREATE TABLE IF NOT EXISTS color_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  development_record_id UUID NOT NULL REFERENCES development_records(id) ON DELETE CASCADE,
  comment_type VARCHAR(10) NOT NULL CHECK (comment_type IN ('APPROVE','REJECT','REVISE')),
  comment_date DATE NOT NULL,
  source_email_id VARCHAR(200),
  source_email_subject TEXT,
  source_email_from VARCHAR(255),
  raw_content TEXT,
  parsed_summary TEXT,
  auto_parsed BOOLEAN DEFAULT false,
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  is_confirmed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_cc_dev_record ON color_comments(development_record_id);
CREATE INDEX idx_cc_type ON color_comments(comment_type);
CREATE INDEX idx_cc_date ON color_comments(comment_date);
CREATE INDEX idx_cc_confirmed ON color_comments(is_confirmed) WHERE is_confirmed = false;
