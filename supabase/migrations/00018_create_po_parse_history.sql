-- Migration: 00018_create_po_parse_history
-- Description: PO 파싱 이력 테이블

CREATE TABLE po_parse_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  action VARCHAR(30) NOT NULL
    CHECK (action IN ('PARSED', 'REPARSED', 'MODIFIED', 'APPROVED', 'REJECTED')),
  parse_method VARCHAR(20) CHECK (parse_method IN ('TEMPLATE', 'LLM', 'OCR', 'MANUAL')),
  parse_duration_ms INTEGER,
  total_lines INTEGER,
  confidence_avg DECIMAL(3,2),
  changes JSONB,
  performed_by UUID NOT NULL REFERENCES auth.users(id),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_po_parse_history_po_time
  ON po_parse_history (purchase_order_id, performed_at);
