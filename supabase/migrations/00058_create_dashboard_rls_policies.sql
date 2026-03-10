-- SPEC-10: RLS 정책
ALTER TABLE public.dashboard_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anomaly_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_stats ENABLE ROW LEVEL SECURITY;

-- dashboard_layouts: 본인만 CRUD
CREATE POLICY layout_own ON public.dashboard_layouts FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- anomaly_logs: 모든 인증 사용자 읽기, assigned_to/admin 수정
CREATE POLICY anomaly_select ON public.anomaly_logs FOR SELECT
    USING (auth.uid() IS NOT NULL);

CREATE POLICY anomaly_insert ON public.anomaly_logs FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY anomaly_update ON public.anomaly_logs FOR UPDATE
    USING (
        assigned_to = auth.uid() OR
        EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- todos: 본인만 CRUD
CREATE POLICY todo_own ON public.todos FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ai_insights: 역할별 읽기
CREATE POLICY insight_select ON public.ai_insights FOR SELECT
    USING (auth.uid() IS NOT NULL);

-- usage_stats: admin만 읽기
CREATE POLICY usage_select ON public.usage_stats FOR SELECT
    USING (
        EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY usage_insert ON public.usage_stats FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);
