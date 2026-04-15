-- Migration: 00008_create_seasons
-- Description: seasons 테이블 생성 및 인덱스

CREATE TABLE seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) NOT NULL UNIQUE,
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  year INTEGER NOT NULL,
  season_type VARCHAR(15) NOT NULL
    CHECK (season_type IN ('Spring','Fall','Trans','Resort','Holiday')),
  fy_code VARCHAR(10),
  status VARCHAR(10) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','CLOSED')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_seasons_brand_status ON seasons(brand, status);
