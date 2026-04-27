-- ============================================================
-- Email MFA 디폴트 활성화
-- 모든 사용자는 계정 이메일이 있으므로 Email OTP는 기본 제공
-- TOTP는 옵션 (verify 화면에서 인라인 등록 가능)
-- ============================================================

-- 1. 신규 사용자 디폴트
ALTER TABLE user_profiles
  ALTER COLUMN mfa_email_enabled SET DEFAULT TRUE;

-- 2. 승인된 활성 사용자 백필
UPDATE user_profiles
   SET mfa_email_enabled = TRUE,
       mfa_enabled = TRUE
 WHERE is_active = TRUE
   AND approval_status = 'APPROVED';
