-- SPEC-07: transfer_shipments + transfer_shipment_lines 테이블
CREATE TABLE IF NOT EXISTS transfer_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_number VARCHAR(50) NOT NULL,
  destination_factory_id UUID REFERENCES factories(id),
  destination_type VARCHAR(10) NOT NULL CHECK (destination_type IN ('EXPORT','DOMESTIC')),
  shipment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ship_method VARCHAR(10) CHECK (ship_method IN ('AIR','SEA','TRUCK')),
  total_rolls INTEGER,
  total_quantity DECIMAL(12,2),
  document_type VARCHAR(30) CHECK (document_type IN ('INVOICE_PL_CONTRACT','TRANSACTION_STATEMENT')),
  invoice_number VARCHAR(50),
  document_file_paths JSONB DEFAULT '[]',
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','CANCELLED')),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_ts_number ON transfer_shipments(shipment_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_ts_factory ON transfer_shipments(destination_factory_id);
CREATE INDEX idx_ts_status ON transfer_shipments(status);
CREATE INDEX idx_ts_date ON transfer_shipments(shipment_date);

CREATE TRIGGER set_ts_updated_at
  BEFORE UPDATE ON transfer_shipments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- transfer_shipment_lines
CREATE TABLE IF NOT EXISTS transfer_shipment_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_shipment_id UUID NOT NULL REFERENCES transfer_shipments(id) ON DELETE CASCADE,
  transfer_paper_id UUID REFERENCES transfer_papers(id),
  quantity DECIMAL(10,2) NOT NULL,
  stock_type VARCHAR(10) NOT NULL CHECK (stock_type IN ('FG','FILM')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_tsl_shipment ON transfer_shipment_lines(transfer_shipment_id);
CREATE INDEX idx_tsl_paper ON transfer_shipment_lines(transfer_paper_id);
