-- Migration: 00014_create_indexes
-- Description: 추가 인덱스 및 시즌 마감 트리거 (CLOSED 시즌 오더 수정 방지)

-- 시즌 마감 시 읽기 전용 처리 트리거
CREATE OR REPLACE FUNCTION check_season_not_closed()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM seasons WHERE id = NEW.season_id AND status = 'CLOSED') THEN
    RAISE EXCEPTION 'Cannot modify data in a closed season';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_closed_season_edit
  BEFORE UPDATE ON order_lines
  FOR EACH ROW EXECUTE FUNCTION check_season_not_closed();

CREATE TRIGGER prevent_closed_season_insert
  BEFORE INSERT ON order_lines
  FOR EACH ROW EXECUTE FUNCTION check_season_not_closed();
