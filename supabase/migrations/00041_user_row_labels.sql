-- ============================================================
-- 00041 — 행별 개인 라벨 색상 (Mac Finder 태그 UX)
-- ============================================================
-- 사용자가 위클리 행에 색상 라벨을 지정. 본인에게만 보임.
-- 한 행에 사용자별로 1색상만 (1:1). 같은 행을 여러 사용자가 각자 다른 색으로.
-- ============================================================

CREATE TABLE IF NOT EXISTS user_row_labels (
  user_id     UUID         NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  table_name  VARCHAR(50)  NOT NULL,           -- 'sales_orders' 등 확장 가능
  record_id   VARCHAR(40)  NOT NULL,           -- order_id
  color       VARCHAR(20)  NOT NULL
              CHECK (color IN ('red','orange','yellow','green','blue','purple','gray')),
  note        TEXT,                             -- 선택: 라벨 메모
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, table_name, record_id)
);

CREATE INDEX IF NOT EXISTS idx_url_user_table ON user_row_labels(user_id, table_name);
CREATE INDEX IF NOT EXISTS idx_url_record    ON user_row_labels(table_name, record_id);

ALTER TABLE user_row_labels ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_row_labels_own ON user_row_labels
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

COMMENT ON TABLE user_row_labels IS '위클리 행 개인 색상 라벨 (Mac Finder 태그). 본인만 조회/편집';
