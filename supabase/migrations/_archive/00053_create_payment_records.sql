-- SPEC-09: 입출금 이력 (payment_records) 테이블
CREATE TABLE IF NOT EXISTS public.payment_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ap_id UUID NOT NULL REFERENCES public.accounts_payable(id) ON DELETE CASCADE,
    payment_type VARCHAR(10) NOT NULL CHECK (payment_type IN ('DEPOSIT', 'WITHDRAWAL')),
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    exchange_rate DECIMAL(10,4),
    amount_krw DECIMAL(15,0),
    payment_date DATE NOT NULL,
    payment_method VARCHAR(20) CHECK (payment_method IN ('BANK_TRANSFER', 'CASH', 'OTHER')),
    reference_number VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id)
);

-- 인덱스
CREATE INDEX idx_payment_ap_id ON public.payment_records(ap_id);
CREATE INDEX idx_payment_date ON public.payment_records(payment_date);
