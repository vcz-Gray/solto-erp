-- D11 결재 시스템 — 횡단 결재 엔진
-- 12개 도메인(STPO/B&S/Booking/CommercialInvoice/DebitNote/Sample/ColorSTD/MLRecolor/PriceChange/NCComp/FDSPriceLock/UserReg)
-- 자동 적용 결재선 없음. 사용자가 조직도에서 자유 선택, 프리셋은 본인이 저장한 것만.

BEGIN;

-- ─────────────────────────────────────────────────────────
-- 1. user_signatures — 직원별 서명 이미지
-- ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS user_signatures (
  signature_id      BIGSERIAL    PRIMARY KEY,
  user_id           UUID         NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  storage_path      TEXT         NOT NULL,
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ  DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_signature
  ON user_signatures(user_id) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_user_signature_user ON user_signatures(user_id);

-- ─────────────────────────────────────────────────────────
-- 2. approval_lines — 결재선 프리셋 (개인 / GLOBAL)
-- ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS approval_lines (
  line_id           BIGSERIAL    PRIMARY KEY,
  name              VARCHAR(100) NOT NULL,
  target_type       VARCHAR(30),
  scope             VARCHAR(20)  NOT NULL DEFAULT 'PERSONAL'
                    CHECK (scope IN ('PERSONAL', 'GLOBAL')),
  owner_id          UUID         REFERENCES user_profiles(id),
  created_at        TIMESTAMPTZ  DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ,
  CHECK (
    (scope = 'PERSONAL' AND owner_id IS NOT NULL)
    OR (scope = 'GLOBAL' AND owner_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_apl_owner ON approval_lines(owner_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_apl_scope ON approval_lines(scope, target_type) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS approval_line_steps (
  line_id           BIGINT       NOT NULL REFERENCES approval_lines(line_id) ON DELETE CASCADE,
  step_no           INT          NOT NULL,
  step_type         VARCHAR(15)  NOT NULL CHECK (step_type IN ('APPROVE', 'CONSULT', 'REFERENCE')),
  approver_user_id  UUID         NOT NULL REFERENCES user_profiles(id),
  PRIMARY KEY (line_id, step_no)
);

-- ─────────────────────────────────────────────────────────
-- 3. approval_requests — 결재 요청
-- ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS approval_requests (
  request_id        BIGSERIAL    PRIMARY KEY,
  target_type       VARCHAR(30)  NOT NULL,
  target_id         VARCHAR(50)  NOT NULL,
  title             VARCHAR(200) NOT NULL,
  summary           TEXT,
  amount            DECIMAL(14,2),
  currency          VARCHAR(3),

  initiator_id      UUID         NOT NULL REFERENCES user_profiles(id),
  current_step_no   INT          NOT NULL DEFAULT 1,
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN')),
  metadata          JSONB,

  submitted_at      TIMESTAMPTZ  DEFAULT NOW(),
  finalized_at      TIMESTAMPTZ,

  UNIQUE (target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_apr_status ON approval_requests(status);
CREATE INDEX IF NOT EXISTS idx_apr_initiator ON approval_requests(initiator_id);
CREATE INDEX IF NOT EXISTS idx_apr_target ON approval_requests(target_type, target_id);

-- ─────────────────────────────────────────────────────────
-- 4. approval_steps — 단계별 결재 이력
-- ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS approval_steps (
  step_id           BIGSERIAL    PRIMARY KEY,
  request_id        BIGINT       NOT NULL REFERENCES approval_requests(request_id) ON DELETE CASCADE,
  step_no           INT          NOT NULL,
  step_type         VARCHAR(15)  NOT NULL CHECK (step_type IN ('APPROVE', 'CONSULT', 'REFERENCE')),
  approver_id       UUID         NOT NULL REFERENCES user_profiles(id),
  delegated_from    UUID         REFERENCES user_profiles(id),
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SKIPPED')),
  decided_at        TIMESTAMPTZ,
  signature_path    TEXT,
  comment           TEXT,
  UNIQUE (request_id, step_no)
);

CREATE INDEX IF NOT EXISTS idx_aps_pending
  ON approval_steps(approver_id, status) WHERE status = 'PENDING';
CREATE INDEX IF NOT EXISTS idx_aps_request ON approval_steps(request_id, step_no);

-- ─────────────────────────────────────────────────────────
-- 5. approval_delegations — 대결 (출장/휴가)
-- ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS approval_delegations (
  delegation_id     BIGSERIAL    PRIMARY KEY,
  delegator_id      UUID         NOT NULL REFERENCES user_profiles(id),
  delegate_id       UUID         NOT NULL REFERENCES user_profiles(id),
  start_date        DATE         NOT NULL,
  end_date          DATE         NOT NULL,
  reason            VARCHAR(200),
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ  DEFAULT NOW(),
  CHECK (start_date <= end_date),
  CHECK (delegator_id <> delegate_id)
);

CREATE INDEX IF NOT EXISTS idx_apd_delegator
  ON approval_delegations(delegator_id, is_active);
CREATE INDEX IF NOT EXISTS idx_apd_active_range
  ON approval_delegations(start_date, end_date) WHERE is_active = TRUE;

-- ─────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────

ALTER TABLE user_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_line_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_delegations ENABLE ROW LEVEL SECURITY;

-- user_signatures: 본인만 CRUD, 다른 사용자는 SELECT (PDF 합성용)
CREATE POLICY "user_signatures_read" ON user_signatures
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "user_signatures_self_write" ON user_signatures
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- approval_lines: PERSONAL은 본인만, GLOBAL은 admin만 쓰기
CREATE POLICY "approval_lines_read" ON approval_lines
  FOR SELECT TO authenticated USING (
    scope = 'GLOBAL' OR owner_id = auth.uid()
  );
CREATE POLICY "approval_lines_personal_write" ON approval_lines
  FOR ALL TO authenticated
  USING (scope = 'PERSONAL' AND owner_id = auth.uid())
  WITH CHECK (scope = 'PERSONAL' AND owner_id = auth.uid());
CREATE POLICY "approval_lines_global_admin" ON approval_lines
  FOR ALL TO authenticated
  USING (
    scope = 'GLOBAL'
    AND (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    scope = 'GLOBAL'
    AND (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

-- approval_line_steps: line 권한 따라감
CREATE POLICY "approval_line_steps_read" ON approval_line_steps
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM approval_lines l
      WHERE l.line_id = approval_line_steps.line_id
        AND (l.scope = 'GLOBAL' OR l.owner_id = auth.uid())
    )
  );
CREATE POLICY "approval_line_steps_write" ON approval_line_steps
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM approval_lines l
      WHERE l.line_id = approval_line_steps.line_id
        AND (
          (l.scope = 'PERSONAL' AND l.owner_id = auth.uid())
          OR (l.scope = 'GLOBAL'
              AND (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin')
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM approval_lines l
      WHERE l.line_id = approval_line_steps.line_id
        AND (
          (l.scope = 'PERSONAL' AND l.owner_id = auth.uid())
          OR (l.scope = 'GLOBAL'
              AND (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin')
        )
    )
  );

-- approval_requests: 기안자/단계 결재자/admin만 SELECT, 기안자만 INSERT/UPDATE 본인 것
CREATE POLICY "approval_requests_visibility" ON approval_requests
  FOR SELECT TO authenticated USING (
    initiator_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM approval_steps s
      WHERE s.request_id = approval_requests.request_id
        AND s.approver_id = auth.uid()
    )
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'executive')
  );
CREATE POLICY "approval_requests_initiator_insert" ON approval_requests
  FOR INSERT TO authenticated WITH CHECK (initiator_id = auth.uid());
CREATE POLICY "approval_requests_initiator_update" ON approval_requests
  FOR UPDATE TO authenticated
  USING (initiator_id = auth.uid())
  WITH CHECK (initiator_id = auth.uid());

-- approval_steps: PENDING step은 본인만 UPDATE (결재), SELECT는 request 따라감
CREATE POLICY "approval_steps_visibility" ON approval_steps
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM approval_requests r
      WHERE r.request_id = approval_steps.request_id
        AND (
          r.initiator_id = auth.uid()
          OR approval_steps.approver_id = auth.uid()
          OR (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin', 'executive')
        )
    )
  );
CREATE POLICY "approval_steps_decide" ON approval_steps
  FOR UPDATE TO authenticated
  USING (approver_id = auth.uid() AND status = 'PENDING')
  WITH CHECK (approver_id = auth.uid());
CREATE POLICY "approval_steps_initiator_insert" ON approval_steps
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM approval_requests r
      WHERE r.request_id = approval_steps.request_id
        AND r.initiator_id = auth.uid()
    )
  );

-- approval_delegations: 본인만 CRUD, 결재 라우팅 시 SELECT는 모두 (서버 액션에서)
CREATE POLICY "approval_delegations_self" ON approval_delegations
  FOR ALL TO authenticated
  USING (delegator_id = auth.uid())
  WITH CHECK (delegator_id = auth.uid());
CREATE POLICY "approval_delegations_read_all" ON approval_delegations
  FOR SELECT TO authenticated USING (TRUE);

-- ─────────────────────────────────────────────────────────
-- Storage bucket: signatures (private, signed URL only)
-- ─────────────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public)
VALUES ('signatures', 'signatures', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "signatures_self_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
CREATE POLICY "signatures_self_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
CREATE POLICY "signatures_self_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
CREATE POLICY "signatures_authenticated_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'signatures');

COMMIT;
