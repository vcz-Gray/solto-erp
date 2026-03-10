-- SPEC-15: ai_query_logs 테이블
CREATE TABLE IF NOT EXISTS public.ai_query_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    query_text TEXT NOT NULL,
    generated_sql TEXT,
    result_summary TEXT,
    result_data JSONB,
    visualization_type VARCHAR(20) CHECK (visualization_type IN ('TABLE', 'BAR_CHART', 'LINE_CHART', 'PIE_CHART', 'NUMBER_CARD')),
    row_count INTEGER,
    execution_time_ms INTEGER,
    is_favorite BOOLEAN DEFAULT false,
    shared_with JSONB DEFAULT '[]',
    is_error BOOLEAN DEFAULT false,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_ai_log_user ON public.ai_query_logs(user_id);
CREATE INDEX idx_ai_log_fav ON public.ai_query_logs(is_favorite);
CREATE INDEX idx_ai_log_date ON public.ai_query_logs(created_at);

-- ai_query_templates 테이블
CREATE TABLE IF NOT EXISTS public.ai_query_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_name VARCHAR(200) NOT NULL,
    description TEXT,
    query_text TEXT NOT NULL,
    target_roles JSONB NOT NULL DEFAULT '[]',
    category VARCHAR(50) NOT NULL,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    UNIQUE(template_name, category)
);

CREATE INDEX idx_ai_tmpl_cat ON public.ai_query_templates(category);
CREATE INDEX idx_ai_tmpl_active ON public.ai_query_templates(is_active);
