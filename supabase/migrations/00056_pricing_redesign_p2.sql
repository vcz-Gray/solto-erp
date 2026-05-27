-- INT-011 §4 단가 시스템 재설계 — Phase 2
-- sales_orders: base_price_override 추가 (이미 있는 base_price/surcharge/price_note 활용)
-- po_files: surcharge_remark (PO 헤더 통합 메모)
-- business_partners: pi_surcharge_display + payment_account_type + payment_account_info

ALTER TABLE sales_orders
  ADD COLUMN IF NOT EXISTS base_price_override BOOLEAN DEFAULT FALSE;

ALTER TABLE po_files
  ADD COLUMN IF NOT EXISTS surcharge_remark VARCHAR(1000);

ALTER TABLE business_partners
  ADD COLUMN IF NOT EXISTS pi_surcharge_display BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payment_account_type VARCHAR(20),  -- 'CORPORATE' / 'PERSONAL'
  ADD COLUMN IF NOT EXISTS payment_account_info JSONB;        -- {bank, account_no, account_holder, swift_code, ...}

-- 백필: 기존 sales_orders.base_price 가 NULL 인 row 는 selling_price 그대로
UPDATE sales_orders
SET base_price = selling_price,
    surcharge = 0
WHERE base_price IS NULL AND selling_price IS NOT NULL;
