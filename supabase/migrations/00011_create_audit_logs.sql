-- Migration: 00011_create_audit_logs
-- Description: audit_logs 테이블, 감사 트리거 함수, 7개 테이블 감사 트리거 생성

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  action VARCHAR(10) NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[],
  user_id UUID REFERENCES auth.users(id),
  user_role VARCHAR(30),
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_logs_table ON audit_logs(table_name, created_at DESC);
CREATE INDEX idx_audit_logs_record ON audit_logs(record_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);

-- 감사 로그 자동 기록 트리거 함수
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
DECLARE
  changed TEXT[];
  col TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (table_name, record_id, action, new_data, user_id, user_role)
    VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', to_jsonb(NEW),
            auth.uid(), current_setting('request.jwt.claims', true)::jsonb->>'role');
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    changed := '{}';
    FOR col IN SELECT column_name FROM information_schema.columns
      WHERE table_name = TG_TABLE_NAME AND table_schema = TG_TABLE_SCHEMA
    LOOP
      IF to_jsonb(NEW) -> col IS DISTINCT FROM to_jsonb(OLD) -> col THEN
        changed := array_append(changed, col);
      END IF;
    END LOOP;
    INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, changed_fields, user_id, user_role)
    VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), changed,
            auth.uid(), current_setting('request.jwt.claims', true)::jsonb->>'role');
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (table_name, record_id, action, old_data, user_id, user_role)
    VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', to_jsonb(OLD),
            auth.uid(), current_setting('request.jwt.claims', true)::jsonb->>'role');
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 감사 대상 테이블에 트리거 적용 (7개 테이블)
CREATE TRIGGER audit_products AFTER INSERT OR UPDATE OR DELETE ON products
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_colors AFTER INSERT OR UPDATE OR DELETE ON colors
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_suppliers AFTER INSERT OR UPDATE OR DELETE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_order_lines AFTER INSERT OR UPDATE OR DELETE ON order_lines
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_token_dictionary AFTER INSERT OR UPDATE OR DELETE ON token_dictionary
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_seasons AFTER INSERT OR UPDATE OR DELETE ON seasons
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_user_profiles AFTER INSERT OR UPDATE OR DELETE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
