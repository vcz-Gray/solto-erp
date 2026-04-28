-- 직원별 Gmail 연동 — 각자 자신의 받은편지함에서 PO 메일 수집
-- pgcrypto로 토큰 암호화 (대칭키, .env GMAIL_TOKEN_ENCRYPTION_KEY)
--
-- 워크플로우:
--   1. 사용자가 프로필 메뉴에서 "Gmail 연동" 클릭
--   2. OAuth 동의 (scope: gmail.readonly + gmail.modify)
--   3. /api/gmail/oauth-callback에서 refresh_token 획득 → 암호화 저장
--   4. 5분 cron으로 connected 사용자 받은편지함 폴링 (po-email-collector)
--   5. 사용자도 PO 화면에서 "내 메일 동기화" 수동 트리거 가능

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS user_gmail_credentials (
  user_id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  gmail_email          VARCHAR(200) NOT NULL,
  -- 토큰은 service_role에서 pgp_sym_encrypt(token, key)로 암호화 후 저장
  access_token_enc     BYTEA NOT NULL,
  refresh_token_enc    BYTEA NOT NULL,
  expires_at           TIMESTAMPTZ NOT NULL,
  scopes               TEXT[] NOT NULL,
  last_synced_at       TIMESTAMPTZ,
  last_message_id      VARCHAR(100),  -- 마지막으로 처리한 Gmail message ID (delta 동기화용)
  history_id           VARCHAR(50),    -- Gmail history API용 (증분 동기화)
  is_active            BOOLEAN NOT NULL DEFAULT TRUE,
  sync_label           VARCHAR(100),   -- 사용자가 지정한 라벨 (예: 'PO', 'Solto/Orders')
  sync_query           TEXT,           -- 추가 검색쿼리 (예: 'has:attachment from:tapestry.com')
  failed_count         INT NOT NULL DEFAULT 0,
  last_error           TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_gmail_email
  ON user_gmail_credentials(gmail_email);
CREATE INDEX IF NOT EXISTS idx_user_gmail_active_synced
  ON user_gmail_credentials(is_active, last_synced_at)
  WHERE is_active = TRUE;

-- updated_at trigger
CREATE OR REPLACE FUNCTION user_gmail_credentials_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS trg_user_gmail_credentials_updated_at ON user_gmail_credentials;
CREATE TRIGGER trg_user_gmail_credentials_updated_at
  BEFORE UPDATE ON user_gmail_credentials
  FOR EACH ROW EXECUTE FUNCTION user_gmail_credentials_updated_at();

-- RLS — 사용자는 자기 행만, service_role은 전체 (cron job용)
ALTER TABLE user_gmail_credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_gmail_self ON user_gmail_credentials;
CREATE POLICY user_gmail_self ON user_gmail_credentials
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

COMMENT ON TABLE user_gmail_credentials IS '직원별 Gmail OAuth 토큰 (개인 받은편지함에서 PO 자동 수집용). 토큰은 pgp_sym_encrypt 암호화';
COMMENT ON COLUMN user_gmail_credentials.access_token_enc IS 'pgp_sym_encrypt(token, vault.gmail_encryption_key)';
COMMENT ON COLUMN user_gmail_credentials.refresh_token_enc IS '동일. 1시간 만료된 access_token 갱신용';
COMMENT ON COLUMN user_gmail_credentials.history_id IS 'Gmail history API의 증분 동기화 시작점';

-- po_files에 수집 출처 보강 (어느 사용자/메일에서 왔는지)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='po_files' AND column_name='collected_by_user_id') THEN
    ALTER TABLE po_files ADD COLUMN collected_by_user_id UUID REFERENCES auth.users(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='po_files' AND column_name='gmail_message_id') THEN
    ALTER TABLE po_files ADD COLUMN gmail_message_id VARCHAR(100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='po_files' AND column_name='sender_email') THEN
    ALTER TABLE po_files ADD COLUMN sender_email VARCHAR(200);
  END IF;
END$$;

CREATE INDEX IF NOT EXISTS idx_po_files_gmail_message
  ON po_files(gmail_message_id) WHERE gmail_message_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_po_files_gmail_unique
  ON po_files(collected_by_user_id, gmail_message_id)
  WHERE gmail_message_id IS NOT NULL AND collected_by_user_id IS NOT NULL;
