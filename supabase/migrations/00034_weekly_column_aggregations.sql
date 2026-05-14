-- ============================================================
-- 00034 — weekly_view_state / weekly_view_presets: column_aggregations
-- ============================================================
-- 컬럼별 집계 (sum/avg/count/...) 저장.
-- Notion DB 스타일.
-- ============================================================

BEGIN;

ALTER TABLE weekly_user_view_state
  ADD COLUMN IF NOT EXISTS column_aggregations JSONB DEFAULT '{}'::jsonb;

ALTER TABLE weekly_view_presets
  ADD COLUMN IF NOT EXISTS column_aggregations JSONB DEFAULT '{}'::jsonb;

-- 시스템 기본 프리셋에 기본 집계 주입
UPDATE weekly_view_presets
SET column_aggregations = '{
  "order_qty_m": "sum",
  "shipped_qty_m": "sum",
  "open_qty_m": "sum",
  "selling_price": "average",
  "buying_price": "average",
  "sp_name": "count_unique",
  "item_name": "count_unique",
  "color_name": "count_unique",
  "status": "count_all"
}'::jsonb
WHERE scope = 'SYSTEM' AND column_aggregations = '{}'::jsonb;

COMMIT;
