-- Migration: 00027_create_hs_codes
-- Description: HS Code 마스터 테이블 + 시드 데이터

CREATE TABLE hs_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  description_ko VARCHAR(200),
  description_en VARCHAR(200),
  product_type VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_hs_codes_product_type ON hs_codes(product_type);

-- 인조가죽 원단 관련 기본 HS Code
INSERT INTO hs_codes (code, description_ko, description_en, product_type) VALUES
  ('5903.10', '폴리염화비닐로 처리한 직물', 'Textile fabrics impregnated with polyvinyl chloride', 'PVC'),
  ('5903.20', '폴리우레탄으로 처리한 직물', 'Textile fabrics impregnated with polyurethane', 'PU'),
  ('3921.13', '폴리우레탄 셀룰러 플라스틱 판', 'Plates of cellular polyurethane', 'PU_SHEET'),
  ('5907.00', '기타 처리한 직물', 'Other textile fabrics otherwise impregnated', 'OTHER');
