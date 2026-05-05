-- ============================================================
-- Migration 00013: Weekly AI/price MVP
-- - 사람/그룹 단위 weekly view 권한
-- - 사용자별 임시 view state 및 저장 프리셋
-- - AI PO 파싱 감사 로그
-- - 단가 스냅샷 메타
-- ============================================================

ALTER TABLE sales_orders
  ADD COLUMN IF NOT EXISTS price_list_item_id BIGINT REFERENCES price_list_items(pli_id),
  ADD COLUMN IF NOT EXISTS price_source VARCHAR(20) DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS discount_rate DECIMAL(6,4),
  ADD COLUMN IF NOT EXISTS price_snapshot_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS price_note TEXT,
  ADD COLUMN IF NOT EXISTS parent_order_id VARCHAR(30) REFERENCES sales_orders(order_id);

CREATE INDEX IF NOT EXISTS idx_so_price_source ON sales_orders(price_source) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_so_parent_order ON sales_orders(parent_order_id) WHERE deleted_at IS NULL;

ALTER TABLE price_list_items
  ADD COLUMN IF NOT EXISTS selling_price DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS buying_price DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS discount_rate DECIMAL(6,4),
  ADD COLUMN IF NOT EXISTS price_source VARCHAR(20) DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS max_qty INT,
  ADD COLUMN IF NOT EXISTS notes TEXT;

UPDATE price_list_items
SET selling_price = COALESCE(selling_price, price)
WHERE selling_price IS NULL;

CREATE TABLE IF NOT EXISTS weekly_permission_groups (
  group_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name VARCHAR(100) NOT NULL,
  description TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weekly_permission_group_members (
  group_id UUID NOT NULL REFERENCES weekly_permission_groups(group_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  member_role VARCHAR(20) DEFAULT 'MEMBER',
  added_by UUID REFERENCES user_profiles(id),
  added_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS weekly_view_presets (
  preset_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  preset_name VARCHAR(100) NOT NULL,
  owner_user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  scope VARCHAR(20) NOT NULL DEFAULT 'PRIVATE' CHECK (scope IN ('PRIVATE','GROUP')),
  group_id UUID REFERENCES weekly_permission_groups(group_id) ON DELETE CASCADE,
  brand VARCHAR(30),
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  column_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  visible_columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wvp_owner ON weekly_view_presets(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_wvp_group ON weekly_view_presets(group_id);

CREATE TABLE IF NOT EXISTS weekly_user_view_state (
  user_id UUID PRIMARY KEY REFERENCES user_profiles(id) ON DELETE CASCADE,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  column_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  visible_columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weekly_custom_values (
  order_id VARCHAR(30) NOT NULL REFERENCES sales_orders(order_id) ON DELETE CASCADE,
  column_key VARCHAR(80) NOT NULL,
  value JSONB,
  updated_by UUID REFERENCES user_profiles(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (order_id, column_key)
);

CREATE TABLE IF NOT EXISTS ai_po_parse_logs (
  log_id BIGSERIAL PRIMARY KEY,
  po_file_id UUID REFERENCES po_files(po_file_id) ON DELETE SET NULL,
  file_name VARCHAR(255),
  file_format VARCHAR(20),
  provider VARCHAR(30) NOT NULL DEFAULT 'openai',
  model VARCHAR(80) NOT NULL,
  request_task VARCHAR(80) NOT NULL DEFAULT 'po_multimodal_parse',
  response_confidence DECIMAL(4,3),
  line_count INT,
  latency_ms INT,
  status VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
  error_message TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE weekly_permission_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_permission_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_view_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_user_view_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_custom_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_po_parse_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY weekly_groups_read ON weekly_permission_groups
  FOR SELECT TO authenticated USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM weekly_permission_group_members m
      WHERE m.group_id = weekly_permission_groups.group_id AND m.user_id = auth.uid()
    )
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY weekly_groups_write ON weekly_permission_groups
  FOR ALL TO authenticated USING (
    created_by = auth.uid()
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    created_by = auth.uid()
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY weekly_group_members_read ON weekly_permission_group_members
  FOR SELECT TO authenticated USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM weekly_permission_groups g
      WHERE g.group_id = weekly_permission_group_members.group_id AND g.created_by = auth.uid()
    )
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY weekly_group_members_write ON weekly_permission_group_members
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM weekly_permission_groups g
      WHERE g.group_id = weekly_permission_group_members.group_id AND g.created_by = auth.uid()
    )
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM weekly_permission_groups g
      WHERE g.group_id = weekly_permission_group_members.group_id AND g.created_by = auth.uid()
    )
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY weekly_presets_read ON weekly_view_presets
  FOR SELECT TO authenticated USING (
    owner_user_id = auth.uid()
    OR (
      scope = 'GROUP'
      AND EXISTS (
        SELECT 1 FROM weekly_permission_group_members m
        WHERE m.group_id = weekly_view_presets.group_id AND m.user_id = auth.uid()
      )
    )
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY weekly_presets_write ON weekly_view_presets
  FOR ALL TO authenticated USING (
    owner_user_id = auth.uid()
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    owner_user_id = auth.uid()
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY weekly_state_own ON weekly_user_view_state
  FOR ALL TO authenticated USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY weekly_custom_values_read ON weekly_custom_values
  FOR SELECT TO authenticated USING (true);

CREATE POLICY weekly_custom_values_write ON weekly_custom_values
  FOR ALL TO authenticated USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order','shipping')
  )
  WITH CHECK (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order','shipping')
  );

CREATE POLICY ai_po_logs_read ON ai_po_parse_logs
  FOR SELECT TO authenticated USING (
    created_by = auth.uid()
    OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin'
  );

CREATE POLICY ai_po_logs_insert ON ai_po_parse_logs
  FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
