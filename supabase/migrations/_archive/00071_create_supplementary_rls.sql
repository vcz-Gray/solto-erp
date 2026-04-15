-- RLS 정책: 보완 테이블

ALTER TABLE pending_factory_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_stage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transfer_shipment_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_result_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE repeat_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE factory_allocations ENABLE ROW LEVEL SECURITY;

-- 인증된 사용자 전체 접근 (admin/user 공통)
CREATE POLICY "authenticated_access" ON pending_factory_shipments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON production_stage_history FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON transfer_stock_transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON transfer_shipment_lines FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON test_results FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON test_result_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON repeat_patterns FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_access" ON factory_allocations FOR ALL TO authenticated USING (true) WITH CHECK (true);
