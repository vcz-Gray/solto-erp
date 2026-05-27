-- INT-011 §4 단가 시스템 재설계 — Phase 1
-- 인터뷰 화자 1 35:57 정확 정정:
--   - "유효기간은 의미가 없는 거고" → price_lists.valid_from/valid_to 사용 안 함
--   - "가격표는 시스템용" → price_list_id 자동 (PL-SELLING-{currency})
--   - "거래소는 필요 없는 걸로" → price_list_items.bp_id 사용 안 함 (NULL)
--   - "수량은 이 칸에서는 별로 필요 없을 것 같아요" → min_qty 사용 안 함 (NULL)
--   - "변경된 날짜" → effective_date 는 변경 시점 stamp (사용자 입력 X, history 추적용)
-- 신규 컬럼은 history 추적용. 사용자 노출은 변경일/메모만.
-- 옛 컬럼들 (bp_id/min_qty/valid_from/valid_to) 은 호환 위해 drop 안 함 (deprecated).

ALTER TABLE price_list_items
  ADD COLUMN IF NOT EXISTS currency      VARCHAR(3),
  ADD COLUMN IF NOT EXISTS effective_date DATE,
  ADD COLUMN IF NOT EXISTS note          TEXT,
  ADD COLUMN IF NOT EXISTS created_by    UUID REFERENCES user_profiles(id),
  ADD COLUMN IF NOT EXISTS superseded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS superseded_by BIGINT REFERENCES price_list_items(pli_id);

-- 백필: 기존 row 의 effective_date 는 price_lists.valid_from 사용
UPDATE price_list_items pli
SET effective_date = COALESCE(pli.effective_date, pl.valid_from, CURRENT_DATE),
    currency = COALESCE(pli.currency, pl.currency)
FROM price_lists pl
WHERE pli.price_list_id = pl.price_list_id
  AND (pli.effective_date IS NULL OR pli.currency IS NULL);

-- 활성 가격 unique 보장 — 같은 (price_list_id, item_id, destination_country, incoterm) 의 active(superseded_at IS NULL) 는 1개만
CREATE UNIQUE INDEX IF NOT EXISTS idx_pli_active_unique
  ON price_list_items (price_list_id, item_id,
                       COALESCE(destination_country, ''),
                       COALESCE(incoterm, ''))
  WHERE superseded_at IS NULL;

-- history 조회 인덱스
CREATE INDEX IF NOT EXISTS idx_pli_item_effective
  ON price_list_items (item_id, effective_date DESC);
