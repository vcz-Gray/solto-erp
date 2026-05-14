-- ============================================================
-- 00032 — weekly_view_state / weekly_view_presets: pinned_columns 추가
-- ============================================================
-- 사용자가 컬럼 고정(좌측 sticky)을 자유롭게 토글 + 프리셋에 저장.
-- 강제 alwaysVisible 5컬럼 sticky 제거 → 사용자가 풀 수 있음.
-- ============================================================

BEGIN;

ALTER TABLE weekly_user_view_state
  ADD COLUMN IF NOT EXISTS pinned_columns JSONB DEFAULT '[]'::jsonb;

ALTER TABLE weekly_view_presets
  ADD COLUMN IF NOT EXISTS pinned_columns JSONB DEFAULT '[]'::jsonb;

-- 시스템 기본 프리셋: 식별 컬럼 5개를 기본 핀으로 설정 (호환)
UPDATE weekly_view_presets
SET pinned_columns = '["status","brand","sp_name","item_name","color_name"]'::jsonb
WHERE scope = 'SYSTEM' AND pinned_columns = '[]'::jsonb;

COMMIT;
