-- Migration: 00004_create_product_aliases
-- Description: product_aliases 테이블 생성 (products, suppliers FK 참조)

CREATE TABLE product_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id),
  alias_name VARCHAR(500) NOT NULL,
  confidence DECIMAL(3,2) DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_product_aliases_product ON product_aliases(product_id);
CREATE INDEX idx_product_aliases_alias ON product_aliases(alias_name);
CREATE INDEX idx_product_aliases_supplier ON product_aliases(supplier_id);
CREATE INDEX idx_product_aliases_unverified ON product_aliases(verified) WHERE verified = false;
