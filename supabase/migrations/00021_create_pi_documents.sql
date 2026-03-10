-- Migration: 00021_create_pi_documents
-- Description: PI 문서 테이블 생성

CREATE TABLE pi_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pi_number VARCHAR(100) UNIQUE NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  document_format VARCHAR(10) DEFAULT 'PDF' CHECK (document_format IN ('PDF','EXCEL','BOTH')),
  file_path TEXT,
  total_lines INTEGER DEFAULT 0,
  total_quantity DECIMAL(12,2) DEFAULT 0,
  total_amount DECIMAL(15,2) DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'USD',
  payment_terms VARCHAR(200),
  status VARCHAR(20) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','SENT','RESENT')),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_pi_documents_supplier ON pi_documents(supplier_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_pi_documents_season ON pi_documents(season_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_pi_documents_brand ON pi_documents(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_pi_documents_status ON pi_documents(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_pi_documents_created ON pi_documents(created_at);

CREATE TRIGGER trg_pi_documents_updated_at
  BEFORE UPDATE ON pi_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
