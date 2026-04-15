-- SPEC-09: 물품대 (accounts_payable) 테이블
CREATE TABLE IF NOT EXISTS public.accounts_payable (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES public.suppliers(id),
    transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('RECEIVABLE', 'PAYABLE')),
    shipment_id UUID REFERENCES public.shipments(id),
    bs_id UUID NOT NULL REFERENCES public.buying_selling(id),
    brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK', 'COACH', 'KS')),
    entity_type VARCHAR(15) CHECK (entity_type IN ('PERSONAL', 'CORPORATE')),
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    exchange_rate DECIMAL(10,4),
    amount_krw DECIMAL(15,0),
    due_date DATE,
    paid_date DATE,
    paid_amount DECIMAL(15,2) DEFAULT 0,
    status VARCHAR(10) DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'PARTIAL', 'PAID', 'OVERDUE')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    deleted_at TIMESTAMPTZ,
    UNIQUE (bs_id, transaction_type)
);

-- 인덱스
CREATE INDEX idx_ap_supplier_id ON public.accounts_payable(supplier_id);
CREATE INDEX idx_ap_transaction_type ON public.accounts_payable(transaction_type);
CREATE INDEX idx_ap_bs_id ON public.accounts_payable(bs_id);
CREATE INDEX idx_ap_brand ON public.accounts_payable(brand);
CREATE INDEX idx_ap_entity_type ON public.accounts_payable(entity_type);
CREATE INDEX idx_ap_status ON public.accounts_payable(status);
CREATE INDEX idx_ap_due_date ON public.accounts_payable(due_date);

-- updated_at 트리거
CREATE TRIGGER set_ap_updated_at
    BEFORE UPDATE ON public.accounts_payable
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
