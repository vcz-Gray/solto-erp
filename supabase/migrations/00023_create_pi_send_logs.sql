-- Migration: 00023_create_pi_send_logs
-- Description: PI 이메일 발송 로그 테이블 생성

CREATE TABLE pi_send_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pi_document_id UUID NOT NULL REFERENCES pi_documents(id),
  recipient_email VARCHAR(255),
  email_subject VARCHAR(500),
  email_body_template VARCHAR(50) DEFAULT 'default',
  gmail_message_id VARCHAR(200),
  send_status VARCHAR(20) DEFAULT 'PENDING' CHECK (send_status IN ('PENDING','SENT','FAILED','BOUNCED')),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  sent_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_pi_send_logs_pi ON pi_send_logs(pi_document_id);
CREATE INDEX idx_pi_send_logs_status ON pi_send_logs(send_status);
