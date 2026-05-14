-- ============================================================
-- 00042 — 위클리 사용자 정렬 상태 저장
-- ============================================================
-- 사용자가 위클리에서 적용한 멀티 정렬 우선순위를 프리셋 / 마지막 뷰에 보존.
-- 다음 로드 시 자동 복원.
-- ============================================================

ALTER TABLE weekly_user_view_state
  ADD COLUMN IF NOT EXISTS sorting JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE weekly_view_presets
  ADD COLUMN IF NOT EXISTS sorting JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN weekly_user_view_state.sorting IS
  '멀티 정렬 우선순위: [{id, desc}] 배열';
COMMENT ON COLUMN weekly_view_presets.sorting IS
  '프리셋 멀티 정렬 우선순위: [{id, desc}] 배열';
