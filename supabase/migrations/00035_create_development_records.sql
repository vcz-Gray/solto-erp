-- SPEC-06: development_records 테이블
CREATE TABLE IF NOT EXISTS development_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  item_name VARCHAR(200),
  t_code VARCHAR(50),
  p_code VARCHAR(50),
  design_code VARCHAR(100),
  dev_status VARCHAR(20) DEFAULT 'DEVELOPING' CHECK (dev_status IN ('DEVELOPING','SAMPLE','CONFIRM_PENDING','CONFIRMED','PRODUCTION')),
  assigned_to UUID REFERENCES auth.users(id),
  fds_data JSONB,
  test_physical VARCHAR(10) CHECK (test_physical IN ('PASS','FAIL','PENDING')),
  test_chemical VARCHAR(10) CHECK (test_chemical IN ('PASS','FAIL','PENDING')),
  test_report_ids UUID[],
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_dev_brand ON development_records(brand);
CREATE INDEX idx_dev_season ON development_records(season_id);
CREATE INDEX idx_dev_status ON development_records(dev_status);
CREATE INDEX idx_dev_assigned ON development_records(assigned_to);
CREATE INDEX idx_dev_product ON development_records(product_id);
CREATE INDEX idx_dev_color ON development_records(color_id);
CREATE INDEX idx_dev_deleted ON development_records(deleted_at) WHERE deleted_at IS NULL;

CREATE TRIGGER set_dev_records_updated_at
  BEFORE UPDATE ON development_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
