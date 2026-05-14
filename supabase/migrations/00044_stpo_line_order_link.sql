-- ============================================================
-- 00044 — production_order_lines.order_id FK + 백필
-- ============================================================
-- STPO 라인을 sales_orders 와 연결해야 워크플로 상태 전이 (IN_PRODUCTION) 가능.
-- 기존 데이터: item_id+color_id 로 추정 백필 (1:1 매칭 안되면 NULL 유지).
-- ============================================================

ALTER TABLE production_order_lines
  ADD COLUMN IF NOT EXISTS order_id VARCHAR(30) REFERENCES sales_orders(order_id);

CREATE INDEX IF NOT EXISTS idx_pol_order ON production_order_lines(order_id);

-- Backfill: item_id+color_id 가 정확히 1건 매칭되는 sales_orders 만 연결
WITH candidates AS (
  SELECT pol.line_id, MIN(so.order_id) AS so_id, COUNT(*) AS cnt
    FROM production_order_lines pol
    JOIN sales_orders so
      ON so.item_id = pol.item_id
     AND so.color_id = pol.color_id
     AND so.deleted_at IS NULL
   WHERE pol.order_id IS NULL
   GROUP BY pol.line_id
)
UPDATE production_order_lines pol
   SET order_id = c.so_id
  FROM candidates c
 WHERE c.cnt = 1
   AND pol.line_id = c.line_id;

COMMENT ON COLUMN production_order_lines.order_id IS
  'STPO 라인이 발주한 sales_order. NULL 가능 (legacy/그룹 발주).';
