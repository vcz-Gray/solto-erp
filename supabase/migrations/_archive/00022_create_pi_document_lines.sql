-- Migration: 00022_create_pi_document_lines
-- Description: PI 문서 라인 테이블 생성

CREATE TABLE pi_document_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pi_document_id UUID NOT NULL REFERENCES pi_documents(id) ON DELETE CASCADE,
  order_line_id UUID NOT NULL REFERENCES order_lines(id),
  line_number INTEGER NOT NULL,
  product_name VARCHAR(200),
  color_name VARCHAR(100),
  quantity DECIMAL(12,2) NOT NULL DEFAULT 0,
  unit VARCHAR(5) DEFAULT 'YD',
  unit_price DECIMAL(10,4),
  line_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  po_number VARCHAR(100),
  delivery_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pi_document_id, order_line_id)
);

CREATE INDEX idx_pi_doc_lines_pi ON pi_document_lines(pi_document_id);
CREATE INDEX idx_pi_doc_lines_order ON pi_document_lines(order_line_id);
