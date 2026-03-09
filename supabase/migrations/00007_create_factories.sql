-- Migration: 00007_create_factories
-- Description: factories 테이블 생성

CREATE TABLE factories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  location VARCHAR(200),
  country VARCHAR(50),
  factory_type VARCHAR(20) CHECK (factory_type IN ('원단','전사지','가공')),
  capacity_monthly INTEGER,
  specialties TEXT[],
  status VARCHAR(15) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
