-- ============================================================
-- Migration 00009: AI/Engine 도메인 + STPO 시퀀스 + Audit 트리거
-- D04 §8: token_dictionary, po_parse_templates, anomaly_rules, anomaly_log
-- D10 §30: STPO 채번
-- D10 §2: Audit 트리거
-- ============================================================

-- ------------------------------------------------------------
-- token_dictionary (Description 정규화 토큰 사전)
-- D06 §3.2, SRS 10.2.1
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS token_dictionary (
  token_id            BIGSERIAL     PRIMARY KEY,
  token               VARCHAR(100)  NOT NULL,
  category            VARCHAR(30)   NOT NULL,
    -- BRAND_PREFIX/PRODUCT_TYPE/QUALITY/THICKNESS/WIDTH/
    -- SIDED/BACKING/PATTERN/MODIFIER/SEPARATOR
  canonical_form      VARCHAR(100),                         -- 정규화된 형태: 'SIG' → 'SIGNATURE'
  synonyms            JSONB,                                -- ["SIG","SIGNATURE","시그니처"]
  priority            INT           DEFAULT 0,
  is_active           BOOLEAN       DEFAULT TRUE,

  UNIQUE (token, category)
);

CREATE INDEX idx_td_category ON token_dictionary(category);
CREATE INDEX idx_td_token ON token_dictionary(token);

-- ------------------------------------------------------------
-- po_parse_templates (PO 파싱 템플릿)
-- D06 §3.3: 30+ SP별 파싱 방식
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS po_parse_templates (
  template_id         BIGSERIAL     PRIMARY KEY,
  bp_id               VARCHAR(20)   NOT NULL REFERENCES business_partners(bp_id),
  source_format       VARCHAR(10)   NOT NULL,               -- ENUM: PDF/XLS/XLSX/EMAIL/IMG
  parse_method        VARCHAR(15)   NOT NULL,               -- ENUM: TEMPLATE/LLM/OCR_LLM/MANUAL
  field_mappings      JSONB         NOT NULL,               -- {"po_number":"A2","item_name":"C5:C100"}
  header_skip         INT           DEFAULT 0,
  special_rules       JSONB,                                -- {"exclude_totals":true,"chinese_color":true}
  accuracy_rate       DECIMAL(5,2),
  last_used_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_ppt_bp ON po_parse_templates(bp_id);

-- ------------------------------------------------------------
-- po_files (PO 파일 관리)
-- D09 Screen 01: PO 수신함
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS po_files (
  po_file_id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  original_filename   VARCHAR(255)  NOT NULL,
  file_format         VARCHAR(10)   NOT NULL,               -- PDF/XLS/XLSX/IMG/EMAIL
  storage_path        TEXT          NOT NULL,
  file_size           INT,
  sp_id               VARCHAR(20)   REFERENCES business_partners(bp_id),
  brand               VARCHAR(30),
  source              VARCHAR(20)   NOT NULL DEFAULT 'MANUAL_UPLOAD',  -- MANUAL_UPLOAD/GMAIL
  gmail_message_id    VARCHAR(100),
  parse_method        VARCHAR(15),
  parse_confidence    DECIMAL(3,2),
  parse_result        JSONB,                                -- 파싱 결과 JSON (임시 저장)
  line_count          INT,
  status              VARCHAR(20)   DEFAULT 'PENDING',
    -- PENDING/PARSING/PARSED/CONFIRMED/FAILED
  confirmed_by        UUID          REFERENCES user_profiles(id),
  confirmed_at        TIMESTAMPTZ,
  error_message       TEXT,
  received_at         TIMESTAMPTZ   DEFAULT NOW(),
  created_at          TIMESTAMPTZ   DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_pf_status ON po_files(status);
CREATE INDEX idx_pf_sp ON po_files(sp_id);
CREATE INDEX idx_pf_received ON po_files(received_at);

CREATE TRIGGER trg_pf_updated
  BEFORE UPDATE ON po_files FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- anomaly_rules (이상 감지 규칙)
-- D06 §3.6, D10 §5.2
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS anomaly_rules (
  rule_id             BIGSERIAL     PRIMARY KEY,
  rule_name           VARCHAR(100)  NOT NULL,
  target_table        VARCHAR(50)   NOT NULL,
  target_field        VARCHAR(50)   NOT NULL,
  rule_type           VARCHAR(20)   NOT NULL,               -- RANGE/DEVIATION/DUPLICATE/MISSING/CUSTOM
  condition_json      JSONB         NOT NULL,
  severity            VARCHAR(10)   DEFAULT 'WARNING',      -- ENUM: WARNING/CRITICAL
  is_active           BOOLEAN       DEFAULT TRUE
);

-- 기본 감지 규칙
INSERT INTO anomaly_rules (rule_name, target_table, target_field, rule_type, condition_json, severity) VALUES
  ('수량 범위 이상',     'sales_orders', 'order_qty_m',   'RANGE',     '{"min": 5, "max": 50000}',   'WARNING'),
  ('판매단가 범위',      'sales_orders', 'selling_price',  'RANGE',     '{"min": 1, "max": 50}',      'WARNING'),
  ('매입단가 범위',      'sales_orders', 'buying_price',   'RANGE',     '{"min": 1, "max": 30}',      'WARNING'),
  ('납기 역전',          'sales_orders', 'confirmed_xmill','CUSTOM',    '{"check": "confirmed_xmill >= order_date"}', 'CRITICAL'),
  ('PI 3일 미발행',      'sales_orders', 'pi_issued',      'CUSTOM',    '{"check": "pi_issued=false AND age > 3 days"}', 'WARNING'),
  ('미수금 60일 초과',   'receivables',  'due_date',       'CUSTOM',    '{"check": "due_date + 60 < NOW() AND status=OPEN"}', 'CRITICAL');

-- ------------------------------------------------------------
-- anomaly_log (이상 감지 로그)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS anomaly_log (
  log_id              BIGSERIAL     PRIMARY KEY,
  rule_id             BIGINT        REFERENCES anomaly_rules(rule_id),
  target_table        VARCHAR(50),
  record_id           VARCHAR(100),
  detected_value      VARCHAR(200),
  expected_range      VARCHAR(200),
  severity            VARCHAR(10),
  resolved            BOOLEAN       DEFAULT FALSE,
  resolved_by         UUID          REFERENCES user_profiles(id),
  resolved_at         TIMESTAMPTZ,
  detected_at         TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_al_resolved ON anomaly_log(resolved) WHERE resolved = FALSE;
CREATE INDEX idx_al_severity ON anomaly_log(severity);
CREATE INDEX idx_al_detected ON anomaly_log(detected_at);

-- ------------------------------------------------------------
-- STPO 채번 시퀀스
-- ------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS stpo_seq START 1;

CREATE OR REPLACE FUNCTION generate_stpo_number()
RETURNS TEXT AS $$
DECLARE
  year_prefix TEXT;
  seq_val INT;
BEGIN
  year_prefix := TO_CHAR(NOW(), 'YY');
  seq_val := nextval('stpo_seq');
  RETURN 'STPO-' || year_prefix || '-' || LPAD(seq_val::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------
-- Audit 트리거 (주요 테이블에 설치)
-- D10 §2.2
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (table_name, record_id, action, changed_fields, user_id)
  VALUES (
    TG_TABLE_NAME,
    COALESCE(
      CASE WHEN TG_OP = 'DELETE' THEN (OLD).order_id ELSE (NEW).order_id END,
      CASE WHEN TG_OP = 'DELETE' THEN (OLD).bp_id ELSE (NEW).bp_id END,
      CASE WHEN TG_OP = 'DELETE' THEN (OLD).item_id ELSE (NEW).item_id END,
      'unknown'
    ),
    TG_OP,
    CASE
      WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('old', to_jsonb(OLD), 'new', to_jsonb(NEW))
      WHEN TG_OP = 'INSERT' THEN to_jsonb(NEW)
      WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD)
    END,
    NULLIF(current_setting('app.current_user_id', true), '')::UUID
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 주요 테이블에 Audit 트리거 설치
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'sales_orders', 'production_orders', 'shipments', 'invoices',
    'buying_selling', 'non_conformances', 'color_trials', 'ml_inventory',
    'code_master', 'items', 'business_partners'
  ])
  LOOP
    EXECUTE format('
      CREATE TRIGGER %I
        AFTER INSERT OR UPDATE OR DELETE ON %I
        FOR EACH ROW EXECUTE FUNCTION audit_trigger_func()
    ', 'audit_' || tbl, tbl);
  END LOOP;
END $$;

-- ============================================================
-- RLS
-- ============================================================

ALTER TABLE token_dictionary ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_parse_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE anomaly_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE anomaly_log ENABLE ROW LEVEL SECURITY;

-- 토큰 사전, 파싱 템플릿: 전체 읽기, admin만 쓰기
CREATE POLICY "td_read" ON token_dictionary FOR SELECT TO authenticated USING (true);
CREATE POLICY "td_write" ON token_dictionary FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

CREATE POLICY "ppt_read" ON po_parse_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "ppt_write" ON po_parse_templates FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

-- PO 파일: 오더팀 + admin
CREATE POLICY "pf_read" ON po_files FOR SELECT TO authenticated USING (true);
CREATE POLICY "pf_write" ON po_files FOR INSERT TO authenticated WITH CHECK (
  (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order')
);
CREATE POLICY "pf_update" ON po_files FOR UPDATE TO authenticated USING (
  (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order')
);

-- 이상 감지: 전체 읽기, admin만 규칙 관리
CREATE POLICY "ar_read" ON anomaly_rules FOR SELECT TO authenticated USING (true);
CREATE POLICY "ar_write" ON anomaly_rules FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

CREATE POLICY "al_read" ON anomaly_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "al_write" ON anomaly_log FOR INSERT TO authenticated WITH CHECK (true);
