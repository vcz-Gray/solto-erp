-- Migration: 00003_create_suppliers
-- Description: suppliers 테이블 생성 (product_aliases/color_aliases보다 먼저 생성하여 FK 의존성 충족)

CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  country VARCHAR(50),
  region VARCHAR(100),
  brand_domain TEXT[] DEFAULT '{}',
  po_format VARCHAR(10) CHECK (po_format IN ('PDF','XLS','XLSX','EMAIL','IMG')),
  payment_terms VARCHAR(200),
  contact_email VARCHAR(255),
  contact_name VARCHAR(100),
  sap_vendor_no VARCHAR(50),
  group_id UUID REFERENCES suppliers(id),
  status VARCHAR(15) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_suppliers_brand_domain ON suppliers USING GIN(brand_domain) WHERE deleted_at IS NULL;
CREATE INDEX idx_suppliers_group ON suppliers(group_id) WHERE group_id IS NOT NULL;
