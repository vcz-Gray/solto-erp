-- Migration: 00010_create_token_dictionary
-- Description: token_dictionary 테이블 생성 — Description 정규화 엔진용 토큰 사전

CREATE TABLE token_dictionary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(100) NOT NULL,
  category VARCHAR(30) NOT NULL
    CHECK (category IN ('BRAND_PREFIX','PRODUCT_TYPE','QUALITY','THICKNESS','WIDTH','SIDED','BACKING','PATTERN','MODIFIER','SEPARATOR')),
  canonical_form VARCHAR(100),
  synonyms TEXT[] DEFAULT '{}',
  priority INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_token_dict_category ON token_dictionary(category) WHERE is_active = true;
CREATE INDEX idx_token_dict_token ON token_dictionary(token);
