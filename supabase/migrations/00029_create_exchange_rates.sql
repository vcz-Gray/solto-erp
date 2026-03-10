-- SPEC-05: exchange_rates 테이블
CREATE TABLE IF NOT EXISTS exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_date DATE NOT NULL,
  from_currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  to_currency VARCHAR(3) NOT NULL DEFAULT 'KRW',
  rate DECIMAL(10,4) NOT NULL,
  source VARCHAR(20) CHECK (source IN ('MANUAL','API','DEFAULT')),
  is_default BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- 복합 유니크 제약
ALTER TABLE exchange_rates ADD CONSTRAINT uq_exchange_rates_date_pair
  UNIQUE (rate_date, from_currency, to_currency);

-- 인덱스
CREATE INDEX idx_exchange_rates_date ON exchange_rates(rate_date);
CREATE INDEX idx_exchange_rates_default ON exchange_rates(is_default) WHERE is_default = true;

-- updated_at 트리거
CREATE TRIGGER set_exchange_rates_updated_at
  BEFORE UPDATE ON exchange_rates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
