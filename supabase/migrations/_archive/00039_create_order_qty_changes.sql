-- SPEC-06: order_qty_changes 테이블
CREATE TABLE IF NOT EXISTS order_qty_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_line_id UUID NOT NULL REFERENCES order_lines(id) ON DELETE CASCADE,
  change_type VARCHAR(10) NOT NULL CHECK (change_type IN ('ADD','CANCEL','MODIFY')),
  previous_qty DECIMAL(12,2) NOT NULL,
  new_qty DECIMAL(12,2) NOT NULL,
  change_reason TEXT,
  changed_at TIMESTAMPTZ DEFAULT now(),
  changed_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_oqc_order ON order_qty_changes(order_line_id, changed_at);
