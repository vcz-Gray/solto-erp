-- Migration: 00024_create_pi_rls_policies
-- Description: PI 관련 테이블 RLS 정책

ALTER TABLE pi_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE pi_document_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE pi_send_logs ENABLE ROW LEVEL SECURITY;

-- pi_documents: 역할별 접근
CREATE POLICY pi_documents_select ON pi_documents FOR SELECT TO authenticated
  USING (
    CASE (current_setting('request.jwt.claims', true)::json->>'user_role')
      WHEN 'admin' THEN true
      WHEN 'executive' THEN true
      WHEN 'mk_order' THEN brand = 'MK'
      WHEN 'coach_order' THEN brand IN ('COACH','KS')
      ELSE false
    END
  );

CREATE POLICY pi_documents_insert ON pi_documents FOR INSERT TO authenticated
  WITH CHECK (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','mk_order','coach_order')
  );

CREATE POLICY pi_documents_update ON pi_documents FOR UPDATE TO authenticated
  USING (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','mk_order','coach_order')
  );

-- pi_document_lines: pi_documents 접근 가능하면 라인도 접근 가능
CREATE POLICY pi_doc_lines_select ON pi_document_lines FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM pi_documents WHERE id = pi_document_id AND deleted_at IS NULL));

CREATE POLICY pi_doc_lines_insert ON pi_document_lines FOR INSERT TO authenticated
  WITH CHECK (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','mk_order','coach_order')
  );

-- pi_send_logs: 인증된 사용자 조회 가능
CREATE POLICY pi_send_logs_select ON pi_send_logs FOR SELECT TO authenticated USING (true);

CREATE POLICY pi_send_logs_insert ON pi_send_logs FOR INSERT TO authenticated
  WITH CHECK (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','mk_order','coach_order')
  );
