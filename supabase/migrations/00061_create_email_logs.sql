-- SPEC-12: email_logs 테이블
CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('INBOUND', 'OUTBOUND')),
    gmail_message_id VARCHAR(200),
    from_address VARCHAR(300),
    to_addresses TEXT[],
    cc_addresses TEXT[],
    subject VARCHAR(500),
    body_preview TEXT,
    category VARCHAR(30) CHECK (category IN ('PO', 'COLOR_COMMENT', 'DELIVERY_REQUEST', 'CALLOUT', 'ALLOCATION', 'OTHER', 'UNCLASSIFIED')),
    classification_method VARCHAR(10) CHECK (classification_method IN ('RULE', 'LLM', 'MANUAL')),
    classification_confidence DECIMAL(5,2),
    has_attachments BOOLEAN DEFAULT false,
    attachment_count INTEGER DEFAULT 0,
    linked_entity_type VARCHAR(50),
    linked_entity_id UUID,
    is_processed BOOLEAN DEFAULT false,
    processed_by UUID REFERENCES auth.users(id),
    processed_at TIMESTAMPTZ,
    received_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_email_direction ON public.email_logs(direction);
CREATE INDEX idx_email_category ON public.email_logs(category);
CREATE INDEX idx_email_processed ON public.email_logs(is_processed);
CREATE INDEX idx_email_received ON public.email_logs(received_at);

-- email_rules 테이블
CREATE TABLE IF NOT EXISTS public.email_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_name VARCHAR(200) NOT NULL,
    category VARCHAR(30) NOT NULL,
    sender_pattern VARCHAR(300),
    subject_keywords TEXT[],
    body_keywords TEXT[],
    attachment_types TEXT[],
    priority INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id)
);

-- RLS
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY email_log_select ON public.email_logs FOR SELECT
    USING (auth.uid() IS NOT NULL);

CREATE POLICY email_log_insert ON public.email_logs FOR INSERT
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role IN ('admin', 'mk_order', 'coach_order'))
    );

CREATE POLICY email_rule_all ON public.email_rules FOR ALL
    USING (
        EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role = 'admin')
    );
