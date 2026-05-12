-- P2: 위클리 뷰 설정 (컬럼 표시/순서/필터) + 프리셋 저장
-- 원천: D09 §3.6 (컬럼 설정 + 프리셋 + 사용자/팀별 저장)

BEGIN;

-- 1. 권한 그룹 (역할/팀 기반)
CREATE TABLE IF NOT EXISTS weekly_permission_groups (
  group_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name  VARCHAR(50) NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO weekly_permission_groups (group_name) VALUES
  ('MK 오더팀'), ('Coach 오더팀'), ('출고팀'), ('경리팀'), ('VN Sales팀'), ('CEO')
ON CONFLICT (group_name) DO NOTHING;

-- 2. 사용자별 현재 상태 (마지막으로 선택한 뷰)
CREATE TABLE IF NOT EXISTS weekly_user_view_state (
  user_id          UUID PRIMARY KEY REFERENCES user_profiles(id) ON DELETE CASCADE,
  filters          JSONB DEFAULT '{}'::jsonb,
  column_order     JSONB DEFAULT '[]'::jsonb,
  visible_columns  JSONB DEFAULT '[]'::jsonb,
  custom_columns   JSONB DEFAULT '[]'::jsonb,
  active_preset_id UUID,
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 프리셋 (개인 + 그룹 공유)
CREATE TABLE IF NOT EXISTS weekly_view_presets (
  preset_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  preset_name      VARCHAR(100) NOT NULL,
  owner_user_id    UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
  scope            VARCHAR(20) NOT NULL CHECK (scope IN ('PRIVATE','GROUP','SYSTEM')),
  group_id         UUID REFERENCES weekly_permission_groups(group_id),
  brand            VARCHAR(20),
  filters          JSONB DEFAULT '{}'::jsonb,
  column_order     JSONB DEFAULT '[]'::jsonb,
  visible_columns  JSONB DEFAULT '[]'::jsonb,
  custom_columns   JSONB DEFAULT '[]'::jsonb,
  is_default       BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wvp_scope ON weekly_view_presets(scope);
CREATE INDEX IF NOT EXISTS idx_wvp_owner ON weekly_view_presets(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_wvp_group ON weekly_view_presets(group_id);

ALTER TABLE weekly_user_view_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_view_presets    ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_permission_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wuvs_self" ON weekly_user_view_state
  FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "wvp_read" ON weekly_view_presets
  FOR SELECT TO authenticated
  USING (scope='SYSTEM' OR scope='GROUP' OR owner_user_id = auth.uid());

CREATE POLICY "wvp_write_own" ON weekly_view_presets
  FOR ALL TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "wpg_read" ON weekly_permission_groups
  FOR SELECT TO authenticated USING (TRUE);

-- 4. 시스템 기본 프리셋 4종 (역할별)
INSERT INTO weekly_view_presets (preset_name, scope, brand, filters, visible_columns, is_default) VALUES
  ('MK 기본', 'SYSTEM', 'MK',
   '{"brand":"MK"}'::jsonb,
   '["status","brand","sp_name","item_name","color_name","po_number","division","order_qty_m","shipped_qty_m","open_qty_m","selling_price","buying_price","confirmed_xmill","sp_request_date","factory_name","ship_to_destination","ship_mode","pi_issued"]'::jsonb,
   TRUE),
  ('Coach 기본', 'SYSTEM', 'COACH',
   '{"brand":"COACH"}'::jsonb,
   '["status","brand","sp_name","item_name","color_name","po_number","order_qty_m","shipped_qty_m","open_qty_m","selling_price","buying_price","confirmed_xmill","factory_name","ship_to_destination","pi_issued"]'::jsonb,
   FALSE),
  ('출고팀', 'SYSTEM', NULL,
   '{}'::jsonb,
   '["status","brand","sp_name","item_name","color_name","po_number","order_qty_m","shipped_qty_m","open_qty_m","confirmed_xmill","ship_to_destination","ship_mode","pi_issued"]'::jsonb,
   FALSE),
  ('경리팀', 'SYSTEM', NULL,
   '{}'::jsonb,
   '["status","brand","sp_name","item_name","color_name","po_number","order_qty_m","selling_price","buying_price","pi_issued"]'::jsonb,
   FALSE)
ON CONFLICT DO NOTHING;

COMMIT;
