-- ============================================================
-- Migration 00002: user_profiles + departments + audit_log
-- D04 System 도메인 + D09 Screen 16~17 기반
-- ============================================================

-- ------------------------------------------------------------
-- departments (부서)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(100)  NOT NULL,
  name_en       VARCHAR(100),
  parent_id     UUID          REFERENCES departments(id),
  location      VARCHAR(5),                          -- 'KR' / 'VN'
  sort_order    INT           DEFAULT 0,
  head_user_id  UUID,                                -- 팀장 (user_profiles FK는 후순위)
  is_active     BOOLEAN       DEFAULT TRUE,
  created_at    TIMESTAMPTZ   DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_departments_parent ON departments(parent_id);

-- 초기 부서 데이터
INSERT INTO departments (id, name, name_en, location, sort_order) VALUES
  ('00000000-0000-0000-0000-000000000001', '경영진',       'Executive',    'KR', 0),
  ('00000000-0000-0000-0000-000000000010', '한국 본사',     'Korea HQ',     'KR', 1),
  ('00000000-0000-0000-0000-000000000020', '베트남',        'Vietnam',      'VN', 2);

INSERT INTO departments (id, name, name_en, parent_id, location, sort_order) VALUES
  ('00000000-0000-0000-0000-000000000011', 'MK 오더팀',    'MK Order',     '00000000-0000-0000-0000-000000000010', 'KR', 1),
  ('00000000-0000-0000-0000-000000000012', 'Coach 오더팀',  'Coach Order',  '00000000-0000-0000-0000-000000000010', 'KR', 2),
  ('00000000-0000-0000-0000-000000000013', '개발팀',        'Development',  '00000000-0000-0000-0000-000000000010', 'KR', 3),
  ('00000000-0000-0000-0000-000000000014', '출고팀',        'Shipping',     '00000000-0000-0000-0000-000000000010', 'KR', 4),
  ('00000000-0000-0000-0000-000000000015', '경리팀',        'Accounting',   '00000000-0000-0000-0000-000000000010', 'KR', 5),
  ('00000000-0000-0000-0000-000000000021', 'VN Sales',      'VN Sales',     '00000000-0000-0000-0000-000000000020', 'VN', 1),
  ('00000000-0000-0000-0000-000000000022', 'VN PDT',        'VN PDT',       '00000000-0000-0000-0000-000000000020', 'VN', 2),
  ('00000000-0000-0000-0000-000000000023', 'VN Design',     'VN Design',    '00000000-0000-0000-0000-000000000020', 'VN', 3),
  ('00000000-0000-0000-0000-000000000024', 'VN Dev',        'VN Dev',       '00000000-0000-0000-0000-000000000020', 'VN', 4),
  ('00000000-0000-0000-0000-000000000025', 'VN Finance',    'VN Finance',   '00000000-0000-0000-0000-000000000020', 'VN', 5);

-- ------------------------------------------------------------
-- user_profiles (사용자 프로필)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_profiles (
  id                      UUID          PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email                   VARCHAR(200)  NOT NULL,
  display_name            VARCHAR(100),
  avatar_url              TEXT,
  phone                   VARCHAR(30),
  role                    VARCHAR(30)   NOT NULL DEFAULT 'viewer',  -- code_master ROLE 아닌, 직접 관리
  department_id           UUID          REFERENCES departments(id),
  job_title               VARCHAR(100),
  location                VARCHAR(5)    DEFAULT 'KR',               -- 'KR' / 'VN'
  locale                  VARCHAR(5)    DEFAULT 'ko',               -- 'ko' / 'en' / 'vi'
  timezone                VARCHAR(30)   DEFAULT 'Asia/Seoul',
  notification_settings   JSONB         DEFAULT '{"inapp": true, "email": false, "kakao": false}',
  ui_settings             JSONB         DEFAULT '{}',               -- 컬럼 설정 등 사용자별 UI 상태
  is_active               BOOLEAN       DEFAULT FALSE,              -- 관리자 승인 후 true
  approved_by             UUID          REFERENCES auth.users(id),
  approved_at             TIMESTAMPTZ,
  last_login_at           TIMESTAMPTZ,
  deleted_at              TIMESTAMPTZ,                              -- Soft Delete
  created_at              TIMESTAMPTZ   DEFAULT NOW(),
  updated_at              TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_role ON user_profiles(role);
CREATE INDEX idx_user_profiles_dept ON user_profiles(department_id);
CREATE INDEX idx_user_profiles_active ON user_profiles(is_active) WHERE deleted_at IS NULL;

-- departments.head_user_id FK (user_profiles 생성 후)
ALTER TABLE departments
  ADD CONSTRAINT fk_departments_head
  FOREIGN KEY (head_user_id) REFERENCES user_profiles(id);

-- updated_at 트리거
CREATE TRIGGER trg_user_profiles_updated
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_departments_updated
  BEFORE UPDATE ON departments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ------------------------------------------------------------
-- audit_log (감사 로그)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
  id              BIGSERIAL     PRIMARY KEY,
  table_name      VARCHAR(50)   NOT NULL,
  record_id       VARCHAR(100)  NOT NULL,
  action          VARCHAR(20)   NOT NULL,            -- 'INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'CUSTOM'
  changed_fields  JSONB,
  user_id         UUID,
  ip_address      VARCHAR(45),
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_audit_table_record ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_user ON audit_log(user_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);

-- 파티셔닝은 Phase 3에서 검토 (데이터 증가 시)

-- ------------------------------------------------------------
-- notifications (알림)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID          NOT NULL REFERENCES user_profiles(id),
  type            VARCHAR(30)   NOT NULL,             -- 'SYSTEM','ANOMALY','APPROVAL','TASK','ANNOUNCEMENT'
  category        VARCHAR(50),                        -- 'pi_overdue','nc_detected','bs_approval'
  title           VARCHAR(200)  NOT NULL,
  body            TEXT,
  link            VARCHAR(500),
  metadata        JSONB,
  is_read         BOOLEAN       DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- ------------------------------------------------------------
-- announcements (공지사항)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  title           VARCHAR(200)  NOT NULL,
  body            TEXT          NOT NULL,
  target_type     VARCHAR(20)   NOT NULL DEFAULT 'ALL',  -- 'ALL','DEPARTMENT','USER'
  target_id       UUID,
  priority        VARCHAR(10)   DEFAULT 'NORMAL',        -- 'URGENT','NORMAL'
  is_pinned       BOOLEAN       DEFAULT FALSE,
  expires_at      TIMESTAMPTZ,
  created_by      UUID          REFERENCES user_profiles(id),
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- ------------------------------------------------------------
-- feature_flags (기능 플래그)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS feature_flags (
  flag_key        VARCHAR(50)   PRIMARY KEY,
  is_enabled      BOOLEAN       DEFAULT FALSE,
  description     VARCHAR(200),
  target_type     VARCHAR(20)   DEFAULT 'ALL',          -- 'ALL','ROLE','USER','PERCENT'
  target_value    JSONB,
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- 초기 플래그
INSERT INTO feature_flags (flag_key, is_enabled, description, target_type) VALUES
  ('ai_po_parsing',      FALSE, 'AI PO 자동 파싱',             'ALL'),
  ('ai_comment_summary', FALSE, 'MK Comment AI 한국어 요약',    'ALL'),
  ('ceo_dashboard_v2',   FALSE, 'CEO 대시보드 v2',             'ALL'),
  ('realtime_weekly',    TRUE,  '위클리 실시간 동기화',          'ALL'),
  ('kakao_notifications',FALSE, '카카오톡 알림',                'ALL');

-- ------------------------------------------------------------
-- exchange_rates (환율)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exchange_rates (
  date            DATE          NOT NULL,
  currency        VARCHAR(3)    NOT NULL,
  rate            DECIMAL(10,2) NOT NULL,
  source          VARCHAR(20)   NOT NULL DEFAULT 'KOREAEXIM',  -- 'KOREAEXIM','MANUAL'
  created_at      TIMESTAMPTZ   DEFAULT NOW(),

  PRIMARY KEY (date, currency)
);

-- ------------------------------------------------------------
-- i18n_terms (다국어)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS i18n_terms (
  term_key        VARCHAR(200)  PRIMARY KEY,
  namespace       VARCHAR(50)   NOT NULL DEFAULT 'common',
  ko              TEXT          NOT NULL,
  en              TEXT,
  vi              TEXT,
  zh_cn           TEXT,
  zh_tw           TEXT,
  description     VARCHAR(500),
  updated_at      TIMESTAMPTZ   DEFAULT NOW(),
  updated_by      UUID
);

CREATE INDEX idx_i18n_namespace ON i18n_terms(namespace);

-- ------------------------------------------------------------
-- RLS Policies
-- ------------------------------------------------------------

-- user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_profiles_self_read" ON user_profiles
  FOR SELECT TO authenticated
  USING (true);  -- 모든 인증 사용자가 프로필 조회 가능 (조직도)

CREATE POLICY "user_profiles_self_update" ON user_profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

CREATE POLICY "user_profiles_admin_insert" ON user_profiles
  FOR INSERT TO authenticated
  WITH CHECK (true);  -- 가입 시 자동 생성

-- notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_own" ON notifications
  FOR ALL TO authenticated
  USING (user_id = auth.uid());

-- departments
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "departments_read" ON departments
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "departments_admin_write" ON departments
  FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

-- audit_log (admin만 조회)
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_admin_read" ON audit_log
  FOR SELECT TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

-- feature_flags (모두 조회, admin만 수정)
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ff_read" ON feature_flags
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "ff_admin_write" ON feature_flags
  FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

-- exchange_rates (모두 조회)
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exchange_rates_read" ON exchange_rates
  FOR SELECT TO authenticated USING (true);

-- i18n_terms (모두 조회, admin만 수정)
ALTER TABLE i18n_terms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "i18n_read" ON i18n_terms
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "i18n_admin_write" ON i18n_terms
  FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');
