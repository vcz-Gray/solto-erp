-- Migration: 00002_create_products
-- Description: products 테이블 생성 및 인덱스

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internal_code VARCHAR(30) NOT NULL UNIQUE,
  canonical_name VARCHAR(300) NOT NULL,
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  product_type VARCHAR(20) NOT NULL
    CHECK (product_type IN ('SIGNATURE','PRINT','SOLID','METALLIC','FLOATER','SAFFIANO')),
  thickness_mm DECIMAL(4,2),
  width_cm DECIMAL(5,1),
  backing_type VARCHAR(100),
  is_double_sided BOOLEAN DEFAULT false,
  coach_t_code VARCHAR(30),
  moq INTEGER,
  unit VARCHAR(5) DEFAULT 'M' CHECK (unit IN ('M','YD','KG')),
  status VARCHAR(15) DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE','INACTIVE','DEVELOPING')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_products_brand ON products(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_status ON products(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_internal_code ON products(internal_code);
CREATE INDEX idx_products_coach_t_code ON products(coach_t_code) WHERE coach_t_code IS NOT NULL;
