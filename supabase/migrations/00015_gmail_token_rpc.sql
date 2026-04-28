-- Gmail 토큰 암호화 RPC — service_role에서만 호출
--   * pgp_sym_encrypt/decrypt 사용 (대칭 키)
--   * 키는 호출 시 매개변수로 전달 (테이블 저장 안 함 — 환경변수만)

-- 신규 토큰 저장 (upsert)
CREATE OR REPLACE FUNCTION save_user_gmail_credentials(
  p_user_id UUID,
  p_gmail_email VARCHAR,
  p_access_token TEXT,
  p_refresh_token TEXT,
  p_expires_at TIMESTAMPTZ,
  p_scopes TEXT[],
  p_key TEXT
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO user_gmail_credentials (
    user_id, gmail_email, access_token_enc, refresh_token_enc,
    expires_at, scopes, is_active, failed_count, last_error
  ) VALUES (
    p_user_id,
    p_gmail_email,
    pgp_sym_encrypt(p_access_token, p_key),
    pgp_sym_encrypt(p_refresh_token, p_key),
    p_expires_at,
    p_scopes,
    TRUE,
    0,
    NULL
  )
  ON CONFLICT (user_id) DO UPDATE SET
    gmail_email = EXCLUDED.gmail_email,
    access_token_enc = EXCLUDED.access_token_enc,
    refresh_token_enc = EXCLUDED.refresh_token_enc,
    expires_at = EXCLUDED.expires_at,
    scopes = EXCLUDED.scopes,
    is_active = TRUE,
    failed_count = 0,
    last_error = NULL,
    updated_at = now();
END;
$$;

-- access_token만 갱신 (refresh 후)
CREATE OR REPLACE FUNCTION update_user_gmail_access_token(
  p_user_id UUID,
  p_access_token TEXT,
  p_expires_at TIMESTAMPTZ,
  p_key TEXT
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  UPDATE user_gmail_credentials SET
    access_token_enc = pgp_sym_encrypt(p_access_token, p_key),
    expires_at = p_expires_at,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

-- 토큰 복호화 조회 (앱 사용 시점)
CREATE OR REPLACE FUNCTION get_decrypted_gmail_tokens(
  p_user_id UUID,
  p_key TEXT
) RETURNS TABLE (
  gmail_email VARCHAR,
  access_token TEXT,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.gmail_email,
    pgp_sym_decrypt(c.access_token_enc, p_key)::TEXT,
    pgp_sym_decrypt(c.refresh_token_enc, p_key)::TEXT,
    c.expires_at
  FROM user_gmail_credentials c
  WHERE c.user_id = p_user_id AND c.is_active = TRUE;
END;
$$;

-- 동기화 상태 갱신 (cron/수동 동기화 후)
CREATE OR REPLACE FUNCTION mark_user_gmail_synced(
  p_user_id UUID,
  p_history_id VARCHAR DEFAULT NULL,
  p_last_message_id VARCHAR DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  UPDATE user_gmail_credentials SET
    last_synced_at = now(),
    history_id = COALESCE(p_history_id, history_id),
    last_message_id = COALESCE(p_last_message_id, last_message_id),
    failed_count = 0,
    last_error = NULL,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

-- 실패 기록
CREATE OR REPLACE FUNCTION mark_user_gmail_failed(
  p_user_id UUID,
  p_error TEXT
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  UPDATE user_gmail_credentials SET
    failed_count = failed_count + 1,
    last_error = p_error,
    -- 5회 연속 실패 시 자동 비활성화 (재인증 필요)
    is_active = CASE WHEN failed_count >= 4 THEN FALSE ELSE is_active END,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

-- 권한: service_role만 실행
REVOKE ALL ON FUNCTION save_user_gmail_credentials FROM PUBLIC;
REVOKE ALL ON FUNCTION update_user_gmail_access_token FROM PUBLIC;
REVOKE ALL ON FUNCTION get_decrypted_gmail_tokens FROM PUBLIC;
REVOKE ALL ON FUNCTION mark_user_gmail_synced FROM PUBLIC;
REVOKE ALL ON FUNCTION mark_user_gmail_failed FROM PUBLIC;
GRANT EXECUTE ON FUNCTION save_user_gmail_credentials TO service_role;
GRANT EXECUTE ON FUNCTION update_user_gmail_access_token TO service_role;
GRANT EXECUTE ON FUNCTION get_decrypted_gmail_tokens TO service_role;
GRANT EXECUTE ON FUNCTION mark_user_gmail_synced TO service_role;
GRANT EXECUTE ON FUNCTION mark_user_gmail_failed TO service_role;
