-- ============================================================
-- MFA 방식 분리: TOTP + Email OTP
-- 사용자가 둘 중 하나 또는 둘 다 등록 가능, 로그인 시 선택
-- ============================================================

-- 1. user_profiles에 방식별 활성화 플래그 추가
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS mfa_totp_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS mfa_email_enabled BOOLEAN DEFAULT FALSE;

-- 2. 기존 mfa_enabled=true 사용자는 TOTP로 간주 (백필)
UPDATE user_profiles
   SET mfa_totp_enabled = TRUE
 WHERE mfa_enabled = TRUE
   AND mfa_secret IS NOT NULL
   AND COALESCE(mfa_totp_enabled, FALSE) = FALSE;

-- 3. Email OTP 코드 저장 테이블
CREATE TABLE IF NOT EXISTS mfa_email_codes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash   TEXT NOT NULL,
  purpose     TEXT NOT NULL DEFAULT 'verify',  -- 'enroll' | 'verify'
  expires_at  TIMESTAMPTZ NOT NULL,
  used        BOOLEAN DEFAULT FALSE,
  attempts    INTEGER DEFAULT 0,
  ip_address  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mfa_email_codes_user_active
  ON mfa_email_codes(user_id, used, expires_at);

CREATE INDEX IF NOT EXISTS idx_mfa_email_codes_cleanup
  ON mfa_email_codes(expires_at);

-- RLS: 서비스 롤만 접근 (서버 액션에서만 처리)
ALTER TABLE mfa_email_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "mfa_email_codes_no_client" ON mfa_email_codes;
CREATE POLICY "mfa_email_codes_no_client"
  ON mfa_email_codes FOR ALL TO authenticated
  USING (false) WITH CHECK (false);

-- 4. system_settings에 허용 방식 정책 시드
INSERT INTO system_settings (key, value, description)
VALUES (
  'mfa.allowed_methods',
  '{"methods": ["TOTP", "EMAIL"]}'::jsonb,
  'MFA 등록 시 사용자에게 허용되는 방식 — admin이 ["TOTP"] 또는 ["EMAIL"]만으로 제한 가능'
)
ON CONFLICT (key) DO NOTHING;

-- 5. 만료된 OTP 자동 정리 (선택적, 추후 cron으로 호출)
CREATE OR REPLACE FUNCTION cleanup_expired_mfa_codes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM mfa_email_codes
   WHERE expires_at < NOW() - INTERVAL '1 day';
END;
$$;
