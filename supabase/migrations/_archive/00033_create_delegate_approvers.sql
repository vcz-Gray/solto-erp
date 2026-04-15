-- SPEC-05: delegate_approvers 테이블
CREATE TABLE IF NOT EXISTS delegate_approvers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_approver_id UUID NOT NULL REFERENCES auth.users(id),
  delegate_id UUID NOT NULL REFERENCES auth.users(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  CHECK (end_date >= start_date)
);

-- 인덱스
CREATE INDEX idx_da_original ON delegate_approvers(original_approver_id, is_active);
