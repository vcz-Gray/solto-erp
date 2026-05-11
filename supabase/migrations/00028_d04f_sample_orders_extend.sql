-- S8: sample_orders 컬럼 보강 (Coach 샘플 PO + 시즌 재고)
-- 출처: COD-006 (RMPO/CM#/Item/Color/Season+Stage/Allocation/ECV) + COD-007 (시즌 사용량/실재고)
-- 범위: ALTER ADD COLUMN IF NOT EXISTS. 기존 데이터 파괴 없음.

BEGIN;

ALTER TABLE sample_orders
  ADD COLUMN IF NOT EXISTS rmpo_number     VARCHAR(40),
  ADD COLUMN IF NOT EXISTS cm_number       VARCHAR(30),
  ADD COLUMN IF NOT EXISTS color_full_name TEXT,
  ADD COLUMN IF NOT EXISTS season_stage    VARCHAR(20),
  ADD COLUMN IF NOT EXISTS season_usage_m  DECIMAL(10,1),
  ADD COLUMN IF NOT EXISTS purpose         VARCHAR(50),
  ADD COLUMN IF NOT EXISTS io_date         DATE,
  ADD COLUMN IF NOT EXISTS remark          TEXT;

COMMENT ON COLUMN sample_orders.rmpo_number    IS 'COD-006 col 3 PO (RMPO#)';
COMMENT ON COLUMN sample_orders.cm_number      IS 'COD-006 col 7 CM# (T-82664-88)';
COMMENT ON COLUMN sample_orders.season_stage   IS 'LO/MW/PROTO/DP2';
COMMENT ON COLUMN sample_orders.season_usage_m IS 'COD-007 시즌 사용 m';
COMMENT ON COLUMN sample_orders.purpose        IS '샘플 용도 (COD __ai-needs #3)';

CREATE INDEX IF NOT EXISTS idx_sample_season_stage ON sample_orders(season, season_stage);
CREATE INDEX IF NOT EXISTS idx_sample_cm ON sample_orders(cm_number);

COMMIT;
