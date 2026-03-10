-- SPEC-11: RLS 정책
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY notif_own ON public.notifications FOR ALL
    USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY notif_settings_own ON public.notification_settings FOR ALL
    USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY comment_select ON public.comments FOR SELECT
    USING (auth.uid() IS NOT NULL);

CREATE POLICY comment_insert ON public.comments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY comment_update ON public.comments FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY comment_delete ON public.comments FOR DELETE
    USING (auth.uid() = user_id);
