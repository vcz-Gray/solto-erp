-- SPEC-08: RLS 정책
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_report_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_send_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE projections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "daily_reports_read" ON daily_reports FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "daily_reports_write" ON daily_reports FOR ALL USING (get_user_role(auth.uid()) IN ('admin','mk_order','coach_order'));
CREATE POLICY "drs_read" ON daily_report_snapshots FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "rsl_read" ON report_send_logs FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "rs_read" ON report_settings FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "rs_write" ON report_settings FOR ALL USING (get_user_role(auth.uid()) = 'admin');
CREATE POLICY "proj_read" ON projections FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "proj_write" ON projections FOR ALL USING (get_user_role(auth.uid()) IN ('admin','mk_order','coach_order'));
