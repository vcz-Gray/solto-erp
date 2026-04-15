-- Migration: 00006_create_color_aliases
-- Description: color_aliases 테이블 생성 (colors, suppliers FK 참조)

CREATE TABLE color_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  color_id UUID NOT NULL REFERENCES colors(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id),
  alias_name VARCHAR(300) NOT NULL,
  confidence DECIMAL(3,2) DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_color_aliases_color ON color_aliases(color_id);
CREATE INDEX idx_color_aliases_alias ON color_aliases(alias_name);
