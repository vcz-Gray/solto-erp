-- Rollback: 00014_create_indexes
-- 시즌 마감 트리거 및 추가 인덱스 제거

DROP TRIGGER IF EXISTS check_season_before_order_modify ON order_lines;
DROP FUNCTION IF EXISTS check_season_not_closed();
