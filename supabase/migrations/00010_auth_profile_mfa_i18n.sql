-- ============================================================
-- 00010: 인증 / 프로필 / MFA / i18n 보완 (D04 §1~5 신규)
-- 작성일: 2026-04-22 (INT-010 후속)
-- ============================================================

-- ── 1. user_profiles 보완 ──
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'PENDING'
    CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')),
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deactivated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deactivation_reason TEXT,
  ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS mfa_secret TEXT,
  ADD COLUMN IF NOT EXISTS mfa_required BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS mfa_enrolled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS mfa_backup_codes TEXT[];

-- 기본 언어를 'en'으로
ALTER TABLE user_profiles ALTER COLUMN locale SET DEFAULT 'en';

-- 기존 활성 사용자는 APPROVED로 마킹
UPDATE user_profiles
  SET approval_status = 'APPROVED', approved_at = COALESCE(approved_at, NOW())
  WHERE is_active = TRUE AND approval_status IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_approval ON user_profiles(approval_status, is_active);

-- ── 2. system_settings ──
CREATE TABLE IF NOT EXISTS system_settings (
  key         VARCHAR(50) PRIMARY KEY,
  value       JSONB NOT NULL,
  description TEXT,
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_by  UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

INSERT INTO system_settings (key, value, description) VALUES
  ('mfa.required_for_all', '{"enabled": false}'::jsonb, '전 사용자 2차 인증 필수'),
  ('mfa.required_for_roles', '{"roles": ["admin","executive","accounting"]}'::jsonb, '특정 역할 강제'),
  ('default_locale', '{"locale": "en"}'::jsonb, '기본 UI 언어'),
  ('password_min_length', '{"length": 8}'::jsonb, '최소 비밀번호 길이'),
  ('session_timeout_hours', '{"hours": 24}'::jsonb, '세션 만료 시간')
ON CONFLICT (key) DO NOTHING;

-- ── 3. password_reset_tokens ──
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  email       VARCHAR(200) NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  ip_address  VARCHAR(50)
);
CREATE INDEX IF NOT EXISTS idx_pwreset_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_pwreset_expires ON password_reset_tokens(expires_at);

-- ── 4. user_audit_events ──
CREATE TABLE IF NOT EXISTS user_audit_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  event_type   VARCHAR(30) NOT NULL,
  performed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  metadata     JSONB,
  ip_address   VARCHAR(50),
  user_agent   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_user_event ON user_audit_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_event_type ON user_audit_events(event_type);

-- ── 5. i18n_terms zh_cn 컬럼 추가 ──
ALTER TABLE i18n_terms ADD COLUMN IF NOT EXISTS zh_cn TEXT;

-- ── 6. RLS 정책 ──
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_audit_events ENABLE ROW LEVEL SECURITY;

-- system_settings: 인증된 모두 읽기, admin만 쓰기
DROP POLICY IF EXISTS "system_settings_select" ON system_settings;
CREATE POLICY "system_settings_select" ON system_settings
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "system_settings_write" ON system_settings;
CREATE POLICY "system_settings_write" ON system_settings
  FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

-- password_reset_tokens: 본인만
DROP POLICY IF EXISTS "pwreset_select_own" ON password_reset_tokens;
CREATE POLICY "pwreset_select_own" ON password_reset_tokens
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- user_audit_events: 본인 이벤트 + admin 전체
DROP POLICY IF EXISTS "audit_select_own_or_admin" ON user_audit_events;
CREATE POLICY "audit_select_own_or_admin" ON user_audit_events
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');
