-- SPEC-10: todos 테이블
CREATE TABLE IF NOT EXISTS public.todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    title VARCHAR(300) NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ,
    priority VARCHAR(10) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    status VARCHAR(15) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SNOOZED', 'COMPLETED', 'DELETED')),
    source VARCHAR(15) DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'SYSTEM')),
    source_rule VARCHAR(50),
    source_id UUID,
    deep_link VARCHAR(500),
    snoozed_until TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_todo_user_status ON public.todos(user_id, status);
CREATE INDEX idx_todo_due ON public.todos(due_date);
CREATE INDEX idx_todo_source ON public.todos(source);

-- ai_insights 테이블
CREATE TABLE IF NOT EXISTS public.ai_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    insight_date DATE NOT NULL,
    target_role VARCHAR(20) NOT NULL,
    title VARCHAR(300) NOT NULL,
    summary TEXT NOT NULL,
    details JSONB,
    sent_via VARCHAR(20) CHECK (sent_via IN ('EMAIL', 'IN_APP', 'BOTH')),
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_insight_date_role ON public.ai_insights(insight_date, target_role);

-- usage_stats 테이블
CREATE TABLE IF NOT EXISTS public.usage_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    event_type VARCHAR(30) NOT NULL CHECK (event_type IN ('PAGE_VIEW', 'FEATURE_USE', 'LOGIN')),
    page_path VARCHAR(300),
    feature_name VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_usage_user ON public.usage_stats(user_id);
CREATE INDEX idx_usage_event ON public.usage_stats(event_type);
CREATE INDEX idx_usage_page ON public.usage_stats(page_path);
CREATE INDEX idx_usage_created ON public.usage_stats(created_at);
