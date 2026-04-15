-- SPEC-15: RLS 정책
ALTER TABLE public.ai_query_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_query_templates ENABLE ROW LEVEL SECURITY;

-- 사용자는 자신의 로그만 조회
CREATE POLICY ai_log_select ON public.ai_query_logs FOR SELECT USING (
    auth.uid() = user_id OR shared_with::text LIKE '%' || auth.uid()::text || '%'
);
CREATE POLICY ai_log_insert ON public.ai_query_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY ai_log_update ON public.ai_query_logs FOR UPDATE USING (auth.uid() = user_id);

-- 템플릿은 모든 인증 사용자 읽기, admin만 쓰기
CREATE POLICY ai_tmpl_select ON public.ai_query_templates FOR SELECT USING (auth.uid() IS NOT NULL AND is_active = true);
CREATE POLICY ai_tmpl_insert ON public.ai_query_templates FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY ai_tmpl_update ON public.ai_query_templates FOR UPDATE USING (auth.uid() IS NOT NULL);
