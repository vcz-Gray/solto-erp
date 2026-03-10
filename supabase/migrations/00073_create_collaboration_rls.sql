-- SPEC-11 Task 2.4 + SPEC-12 Task 2.3: RLS 정책

-- entity_comments
ALTER TABLE entity_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "entity_comments_select" ON entity_comments FOR SELECT USING (true);
CREATE POLICY "entity_comments_insert" ON entity_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "entity_comments_update" ON entity_comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "entity_comments_delete" ON entity_comments FOR DELETE USING (auth.uid() = user_id);

-- notification_settings
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notification_settings_select" ON notification_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notification_settings_insert" ON notification_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notification_settings_update" ON notification_settings FOR UPDATE USING (auth.uid() = user_id);

-- user_todos
ALTER TABLE user_todos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_todos_select" ON user_todos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_todos_insert" ON user_todos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "user_todos_update" ON user_todos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "user_todos_delete" ON user_todos FOR DELETE USING (auth.uid() = user_id);

-- comment_subscriptions
ALTER TABLE comment_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comment_subscriptions_select" ON comment_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "comment_subscriptions_insert" ON comment_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "comment_subscriptions_delete" ON comment_subscriptions FOR DELETE USING (auth.uid() = user_id);

-- ai_briefings
ALTER TABLE ai_briefings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_briefings_select" ON ai_briefings FOR SELECT USING (true);
CREATE POLICY "ai_briefings_admin_insert" ON ai_briefings FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'executive'))
);

-- email_rules
ALTER TABLE email_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "email_rules_select" ON email_rules FOR SELECT USING (true);
CREATE POLICY "email_rules_admin_all" ON email_rules FOR ALL USING (
    EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'executive'))
);

-- email_attachments
ALTER TABLE email_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "email_attachments_select" ON email_attachments FOR SELECT USING (true);
CREATE POLICY "email_attachments_insert" ON email_attachments FOR INSERT WITH CHECK (true);
