-- ============================================================
-- 00036 — invoice_lines.order_id (sales_orders 역추적)
-- ============================================================
-- createPi에서 각 invoice_line ← 어느 sales_order에서 생성됐는지 추적용.
-- X-MILL Date / brand 등 sales_orders 정보를 PDF에 표시하기 위함.
-- 기존 row는 NULL.
-- ============================================================

BEGIN;

ALTER TABLE invoice_lines
  ADD COLUMN IF NOT EXISTS order_id VARCHAR(30) REFERENCES sales_orders(order_id);

CREATE INDEX IF NOT EXISTS idx_invoice_lines_order_id
  ON invoice_lines(order_id) WHERE order_id IS NOT NULL;

COMMENT ON COLUMN invoice_lines.order_id IS
  'sales_orders.order_id 역참조 — PI 생성 시 원천 오더 추적용 (X-MILL/brand 조인).';

COMMIT;
