-- SPEC-07: RLS 정책 — 전사지 + 라벨
ALTER TABLE transfer_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_shipment_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE label_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE labels ENABLE ROW LEVEL SECURITY;

-- 활성 사용자 전체 읽기
CREATE POLICY "transfer_groups_read" ON transfer_groups FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "transfer_papers_read" ON transfer_papers FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "transfer_orders_read" ON transfer_orders FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "transfer_shipments_read" ON transfer_shipments FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "transfer_shipment_lines_read" ON transfer_shipment_lines FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "label_templates_read" ON label_templates FOR SELECT USING (is_active_user(auth.uid()));
CREATE POLICY "labels_read" ON labels FOR SELECT USING (is_active_user(auth.uid()));

-- 쓰기 권한: coach_dev, shipping, admin
CREATE POLICY "transfer_groups_write" ON transfer_groups FOR ALL USING (get_user_role(auth.uid()) IN ('admin','coach_dev'));
CREATE POLICY "transfer_papers_write" ON transfer_papers FOR ALL USING (get_user_role(auth.uid()) IN ('admin','coach_dev','shipping'));
CREATE POLICY "transfer_orders_write" ON transfer_orders FOR ALL USING (get_user_role(auth.uid()) IN ('admin','coach_dev'));
CREATE POLICY "transfer_shipments_write" ON transfer_shipments FOR ALL USING (get_user_role(auth.uid()) IN ('admin','coach_dev','shipping'));
CREATE POLICY "transfer_shipment_lines_write" ON transfer_shipment_lines FOR ALL USING (get_user_role(auth.uid()) IN ('admin','coach_dev','shipping'));
CREATE POLICY "label_templates_write" ON label_templates FOR ALL USING (get_user_role(auth.uid()) IN ('admin','mk_dev','coach_dev'));
CREATE POLICY "labels_write" ON labels FOR ALL USING (get_user_role(auth.uid()) IN ('admin','mk_dev','coach_dev'));
