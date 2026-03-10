-- SPEC-09: 월말 마감 (monthly_closings) 테이블
CREATE TABLE IF NOT EXISTS public.monthly_closings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    closing_year INTEGER NOT NULL,
    closing_month INTEGER NOT NULL CHECK (closing_month BETWEEN 1 AND 12),
    supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
    entity_type VARCHAR(15) CHECK (entity_type IN ('PERSONAL', 'CORPORATE')),
    receivable_balance DECIMAL(15,2) DEFAULT 0,
    payable_balance DECIMAL(15,2) DEFAULT 0,
    receivable_balance_krw DECIMAL(15,0) DEFAULT 0,
    payable_balance_krw DECIMAL(15,0) DEFAULT 0,
    is_confirmed BOOLEAN DEFAULT false,
    confirmed_by UUID REFERENCES auth.users(id),
    confirmed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    UNIQUE (closing_year, closing_month, supplier_id, entity_type)
);

-- 인덱스
CREATE INDEX idx_closing_year ON public.monthly_closings(closing_year);
CREATE INDEX idx_closing_month ON public.monthly_closings(closing_month);
CREATE INDEX idx_closing_supplier ON public.monthly_closings(supplier_id);
