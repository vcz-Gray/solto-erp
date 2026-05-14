-- ============================================================
-- 00038 — unmatched_alias_queue
-- ============================================================
-- D09 Screen M2 §M2.4 /product-codes/queue
-- D06 §3.2 Step 4: 사용자 확인 → 학습 피드백
--
-- PO 파싱 시 score < 임계값이거나 매칭 실패한 description은
-- 이 큐에 적재. 관리자가 승인/거부 → item_aliases 자동 등록.
-- ============================================================

CREATE TABLE IF NOT EXISTS unmatched_alias_queue (
  queue_id          BIGSERIAL PRIMARY KEY,
  po_file_id        UUID         REFERENCES po_files(po_file_id) ON DELETE SET NULL,
  raw_description   VARCHAR(500) NOT NULL,
  raw_color         VARCHAR(200),
  source_sp_id      VARCHAR(20)  REFERENCES business_partners(bp_id),
  source_brand      VARCHAR(30),
  suggested_item_id VARCHAR(20)  REFERENCES items(item_id),
  suggested_score   DECIMAL(5,4),
  suggestions       JSONB,                       -- top N 후보: [{item_id, item_name, similarity, reason}]
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  resolved_item_id  VARCHAR(20)  REFERENCES items(item_id),
  resolved_by       UUID         REFERENCES user_profiles(id),
  resolved_at       TIMESTAMPTZ,
  rejection_reason  TEXT,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uaq_status ON unmatched_alias_queue(status);
CREATE INDEX IF NOT EXISTS idx_uaq_po_file ON unmatched_alias_queue(po_file_id);
CREATE INDEX IF NOT EXISTS idx_uaq_created ON unmatched_alias_queue(created_at DESC);

-- 동일 raw_description + sp 조합 중복 PENDING 방지 (admin이 한 번에 처리 가능)
CREATE UNIQUE INDEX IF NOT EXISTS uniq_uaq_pending_desc_sp
  ON unmatched_alias_queue(raw_description, COALESCE(source_sp_id, ''))
  WHERE status = 'PENDING';

COMMENT ON TABLE unmatched_alias_queue IS
  'PO 파싱 미매칭 description 확인 큐 (D09 M2.4 /product-codes/queue)';
