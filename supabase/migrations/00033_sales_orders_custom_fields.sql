-- ============================================================
-- 00033 — sales_orders.custom_fields (jsonb sparse)
-- ============================================================
-- 사용자 정의 컬럼 값 저장 — 행별 sparse jsonb.
-- 기본값 빈 객체. 값 없는 행은 '{}' 그대로.
-- ============================================================

ALTER TABLE sales_orders
  ADD COLUMN IF NOT EXISTS custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb;
