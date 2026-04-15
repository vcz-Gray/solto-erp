-- SPEC-05: buying_selling 테이블
CREATE TABLE IF NOT EXISTS buying_selling (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID REFERENCES shipments(id),
  record_type VARCHAR(10) NOT NULL CHECK (record_type IN ('OFFICIAL','INTERNAL')),
  region VARCHAR(10) NOT NULL CHECK (region IN ('KOREA','VIETNAM')),
  category VARCHAR(10) NOT NULL CHECK (category IN ('BULK','SAMPLE')),
  entity_type VARCHAR(15) CHECK (entity_type IN ('PERSONAL','CORPORATE')),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  supplier_name VARCHAR(200),
  total_lines INTEGER DEFAULT 0,
  buying_amount DECIMAL(15,2) DEFAULT 0,
  selling_amount DECIMAL(15,2) DEFAULT 0,
  margin DECIMAL(15,2) GENERATED ALWAYS AS (selling_amount - buying_amount) STORED,
  currency VARCHAR(3) DEFAULT 'USD',
  exchange_rate_id UUID REFERENCES exchange_rates(id),
  krw_buying_amount DECIMAL(15,0),
  krw_selling_amount DECIMAL(15,0),
  krw_margin DECIMAL(15,0) GENERATED ALWAYS AS (krw_selling_amount - krw_buying_amount) STORED,
  approval_status VARCHAR(20) DEFAULT 'DRAFT' CHECK (approval_status IN ('DRAFT','SUBMITTED','MANAGER_APPROVED','APPROVED','REJECTED')),
  submitted_by UUID REFERENCES auth.users(id),
  submitted_at TIMESTAMPTZ,
  processed_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

-- 인덱스
CREATE INDEX idx_bs_shipment ON buying_selling(shipment_id);
CREATE INDEX idx_bs_record_type ON buying_selling(record_type);
CREATE INDEX idx_bs_region ON buying_selling(region);
CREATE INDEX idx_bs_category ON buying_selling(category);
CREATE INDEX idx_bs_brand ON buying_selling(brand);
CREATE INDEX idx_bs_approval ON buying_selling(approval_status);
CREATE INDEX idx_bs_processed ON buying_selling(processed_date);
CREATE INDEX idx_bs_deleted ON buying_selling(deleted_at) WHERE deleted_at IS NULL;

-- updated_at 트리거
CREATE TRIGGER set_buying_selling_updated_at
  BEFORE UPDATE ON buying_selling
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
