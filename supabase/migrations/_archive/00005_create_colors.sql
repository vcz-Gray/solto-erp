-- Migration: 00005_create_colors
-- Description: colors 테이블 생성 및 인덱스

CREATE TABLE colors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_name VARCHAR(200) NOT NULL,
  p_code VARCHAR(10),
  hex_code VARCHAR(7),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  status VARCHAR(15) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_colors_brand ON colors(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_colors_p_code ON colors(p_code) WHERE p_code IS NOT NULL;
