-- SPEC-14: RLS 정책
ALTER TABLE public.design_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_result_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repeat_patterns ENABLE ROW LEVEL SECURITY;

CREATE POLICY design_select ON public.design_images FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY design_insert ON public.design_images FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY design_update ON public.design_images FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY test_select ON public.test_results FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY test_insert ON public.test_results FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY test_update ON public.test_results FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY test_item_select ON public.test_result_items FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY test_item_insert ON public.test_result_items FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY repeat_select ON public.repeat_patterns FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY repeat_insert ON public.repeat_patterns FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY repeat_update ON public.repeat_patterns FOR UPDATE USING (auth.uid() IS NOT NULL);
