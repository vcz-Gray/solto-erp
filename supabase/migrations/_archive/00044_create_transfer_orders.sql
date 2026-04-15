-- SPEC-07: transfer_orders 테이블
CREATE TABLE IF NOT EXISTS transfer_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(50) NOT NULL,
  transfer_paper_id UUID REFERENCES transfer_papers(id),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  p_code VARCHAR(50),
  quantity DECIMAL(10,2) NOT NULL,
  plate_count INTEGER,
  separation_count INTEGER,
  psd_file_path TEXT,
  psd_parsed_data JSONB,
  order_status VARCHAR(20) NOT NULL DEFAULT 'ORDERED' CHECK (order_status IN ('ORDERED','PRODUCING','COMPLETED')),
  ordered_at DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_completion_date DATE,
  completed_at DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_to_order_number ON transfer_orders(order_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_to_paper ON transfer_orders(transfer_paper_id);
CREATE INDEX idx_to_status ON transfer_orders(order_status);
CREATE INDEX idx_to_ordered ON transfer_orders(ordered_at);

CREATE TRIGGER set_to_updated_at
  BEFORE UPDATE ON transfer_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
