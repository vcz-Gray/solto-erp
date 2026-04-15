-- SPEC-10: dashboard_layouts 테이블
CREATE TABLE IF NOT EXISTS public.dashboard_layouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    layout_name VARCHAR(100) DEFAULT 'default',
    widgets JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, layout_name)
);

CREATE INDEX idx_dashboard_user ON public.dashboard_layouts(user_id);

-- anomaly_logs 테이블
CREATE TABLE IF NOT EXISTS public.anomaly_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_type VARCHAR(30) NOT NULL CHECK (rule_type IN ('QUANTITY', 'PRICE', 'DELIVERY', 'DUPLICATE_PO', 'DESCRIPTION_MISMATCH', 'STOCK_SHORTAGE')),
    severity VARCHAR(10) NOT NULL CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
    source_table VARCHAR(50) NOT NULL,
    source_id UUID NOT NULL,
    field_name VARCHAR(100),
    expected_value TEXT,
    actual_value TEXT,
    deviation_percent DECIMAL(10,2),
    message TEXT NOT NULL,
    status VARCHAR(15) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'FIXED', 'IGNORED')),
    resolved_by UUID REFERENCES auth.users(id),
    resolved_at TIMESTAMPTZ,
    resolution_note TEXT,
    assigned_to UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_anomaly_rule ON public.anomaly_logs(rule_type);
CREATE INDEX idx_anomaly_severity ON public.anomaly_logs(severity);
CREATE INDEX idx_anomaly_status ON public.anomaly_logs(status);
CREATE INDEX idx_anomaly_source ON public.anomaly_logs(source_table, source_id);
CREATE INDEX idx_anomaly_assigned ON public.anomaly_logs(assigned_to);
CREATE INDEX idx_anomaly_created ON public.anomaly_logs(created_at);
