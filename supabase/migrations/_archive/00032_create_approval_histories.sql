-- SPEC-05: approval_histories 테이블
CREATE TABLE IF NOT EXISTS approval_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bs_id UUID NOT NULL REFERENCES buying_selling(id) ON DELETE CASCADE,
  step VARCHAR(20) NOT NULL CHECK (step IN ('SUBMIT','MANAGER_REVIEW','EXECUTIVE_REVIEW')),
  action VARCHAR(10) NOT NULL CHECK (action IN ('APPROVE','REJECT')),
  actor_id UUID NOT NULL REFERENCES auth.users(id),
  is_delegate BOOLEAN DEFAULT false,
  delegate_for UUID REFERENCES auth.users(id),
  comment TEXT,
  acted_at TIMESTAMPTZ DEFAULT now()
);

-- 인덱스
CREATE INDEX idx_ah_bs ON approval_histories(bs_id);
CREATE INDEX idx_ah_actor ON approval_histories(actor_id);
