-- Migration: 00012_create_i18n_terms
-- Description: i18n_terms 테이블 생성 — 다국어 용어 관리 (ko 기본, en/vi 향후 지원)

CREATE TABLE i18n_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_key VARCHAR(200) NOT NULL UNIQUE,
  ko VARCHAR(500),
  en VARCHAR(500),
  vi VARCHAR(500),
  context TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_i18n_term_key ON i18n_terms(term_key);
