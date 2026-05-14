-- ============================================================
-- 00040 — Sub-line 모델 (INT-010 §1.3, §4.4, §7.2-7.3)
-- ============================================================
-- 같은 PO 라인을 단가/출하/공장/납기/목적지/재고/컬러 등 사유로 분할.
-- 부모행 = PO 원본 진실의 원천 (수량 보존). 자식 = 운영 분할 N건.
-- 분할은 부모 또는 형제 어느 행이든 source로 카피 가능. depth ≤ 1.
-- ============================================================

-- 00017 누락 보정: parent_order_id / price_source / price_list_item_id 등 선행 추가
ALTER TABLE sales_orders
  ADD COLUMN IF NOT EXISTS parent_order_id   VARCHAR(30) REFERENCES sales_orders(order_id),
  ADD COLUMN IF NOT EXISTS price_source      VARCHAR(20) DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS price_list_item_id BIGINT REFERENCES price_list_items(pli_id),
  ADD COLUMN IF NOT EXISTS price_snapshot_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS price_note        TEXT,
  ADD COLUMN IF NOT EXISTS discount_rate     DECIMAL(6,4);

CREATE INDEX IF NOT EXISTS idx_so_parent_order ON sales_orders(parent_order_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_so_price_source ON sales_orders(price_source)    WHERE deleted_at IS NULL;

ALTER TABLE sales_orders
  ADD COLUMN IF NOT EXISTS sub_line_no       SMALLINT,
  ADD COLUMN IF NOT EXISTS source_order_id   VARCHAR(30) REFERENCES sales_orders(order_id),
  ADD COLUMN IF NOT EXISTS split_reason      VARCHAR(20)
       CHECK (split_reason IS NULL OR split_reason IN
         ('PRICE','SHIPMENT','FACTORY','DELIVERY','DESTINATION','STOCK','COLOR','MANUAL')),
  ADD COLUMN IF NOT EXISTS split_note        TEXT,
  ADD COLUMN IF NOT EXISTS is_split          BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS po_raw_unit_price DECIMAL(10,4),
  ADD COLUMN IF NOT EXISTS po_raw_currency   VARCHAR(3);

COMMENT ON COLUMN sales_orders.parent_order_id    IS 'NULL=부모(PO 원본), 값=자식(운영 분할)';
COMMENT ON COLUMN sales_orders.sub_line_no        IS '같은 부모 내 자식 순번 1,2,3...';
COMMENT ON COLUMN sales_orders.source_order_id    IS '분할 시 카피 원본(부모 또는 형제). 감사용';
COMMENT ON COLUMN sales_orders.split_reason       IS '분할 사유 ENUM';
COMMENT ON COLUMN sales_orders.is_split           IS '부모: 자식이 1+개면 true. 자식: 항상 false';
COMMENT ON COLUMN sales_orders.po_raw_unit_price  IS 'PO 원본 단가(참고). selling_price는 master에서만';
COMMENT ON COLUMN sales_orders.po_raw_currency    IS 'PO 원본 통화';

CREATE INDEX IF NOT EXISTS idx_so_split_reason ON sales_orders(split_reason) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_so_is_split    ON sales_orders(is_split)     WHERE deleted_at IS NULL AND is_split = TRUE;

-- ─── depth ≤ 1 강제 + 부모 is_split 자동 동기화 ───
CREATE OR REPLACE FUNCTION trg_sales_orders_subline_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  parent_row sales_orders%ROWTYPE;
BEGIN
  -- 1. 자식의 자식 금지: parent_order_id 가 또 자식이면 차단
  IF NEW.parent_order_id IS NOT NULL THEN
    SELECT * INTO parent_row FROM sales_orders WHERE order_id = NEW.parent_order_id;
    IF parent_row.parent_order_id IS NOT NULL THEN
      RAISE EXCEPTION 'SUBLINE_DEPTH_EXCEEDED: % is already a child of %, cannot create grandchild',
        NEW.parent_order_id, parent_row.parent_order_id;
    END IF;
  END IF;

  -- 2. is_split 일관성: 자식은 항상 false
  IF NEW.parent_order_id IS NOT NULL THEN
    NEW.is_split := FALSE;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_so_subline_guard ON sales_orders;
CREATE TRIGGER trg_so_subline_guard
  BEFORE INSERT OR UPDATE OF parent_order_id ON sales_orders
  FOR EACH ROW EXECUTE FUNCTION trg_sales_orders_subline_guard();

-- ─── 자식 INSERT/UPDATE/DELETE 시 부모 is_split 갱신 ───
CREATE OR REPLACE FUNCTION trg_sales_orders_sync_parent_split()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  target_parent VARCHAR(30);
  child_count   INT;
BEGIN
  target_parent := COALESCE(NEW.parent_order_id, OLD.parent_order_id);
  IF target_parent IS NULL THEN RETURN NULL; END IF;

  SELECT COUNT(*) INTO child_count
    FROM sales_orders
    WHERE parent_order_id = target_parent
      AND deleted_at IS NULL;

  UPDATE sales_orders
    SET is_split = (child_count > 0),
        updated_at = NOW()
    WHERE order_id = target_parent
      AND is_split <> (child_count > 0);

  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_so_sync_parent_split ON sales_orders;
CREATE TRIGGER trg_so_sync_parent_split
  AFTER INSERT OR UPDATE OF parent_order_id, deleted_at OR DELETE ON sales_orders
  FOR EACH ROW EXECUTE FUNCTION trg_sales_orders_sync_parent_split();

-- ─── 자식 라인 할당 합계 뷰 (위클리에서 부모 행에 칩 표시용) ───
CREATE OR REPLACE VIEW sales_order_allocation AS
SELECT
  p.order_id                          AS parent_order_id,
  p.order_qty_m                       AS parent_qty,
  COALESCE(SUM(c.order_qty_m), 0)     AS allocated_qty,
  p.order_qty_m - COALESCE(SUM(c.order_qty_m), 0) AS remaining_qty,
  COUNT(c.order_id)                   AS child_count,
  CASE
    WHEN COUNT(c.order_id) = 0                                  THEN 'NONE'
    WHEN COALESCE(SUM(c.order_qty_m), 0) = p.order_qty_m        THEN 'COMPLETE'
    WHEN COALESCE(SUM(c.order_qty_m), 0) < p.order_qty_m        THEN 'UNDER'
    ELSE                                                              'OVER'
  END                                 AS allocation_status
FROM sales_orders p
LEFT JOIN sales_orders c
  ON c.parent_order_id = p.order_id AND c.deleted_at IS NULL
WHERE p.parent_order_id IS NULL
  AND p.deleted_at IS NULL
GROUP BY p.order_id, p.order_qty_m;

COMMENT ON VIEW sales_order_allocation IS
  '부모 오더의 자식 할당 합계/잔여/상태 (NONE/UNDER/COMPLETE/OVER). 위클리 부모행 칩 데이터';
