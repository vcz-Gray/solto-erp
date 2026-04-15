-- SPEC-06: RLS 정책

ALTER TABLE development_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dev_select" ON development_records FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY "dev_insert" ON development_records FOR INSERT WITH CHECK (true);
CREATE POLICY "dev_update" ON development_records FOR UPDATE USING (deleted_at IS NULL);

ALTER TABLE color_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cc_select" ON color_comments FOR SELECT USING (true);
CREATE POLICY "cc_insert" ON color_comments FOR INSERT WITH CHECK (true);
CREATE POLICY "cc_update" ON color_comments FOR UPDATE USING (true);

ALTER TABLE process_stage_masters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "psm_select" ON process_stage_masters FOR SELECT USING (true);
CREATE POLICY "psm_insert" ON process_stage_masters FOR INSERT WITH CHECK (true);
CREATE POLICY "psm_update" ON process_stage_masters FOR UPDATE USING (true);

ALTER TABLE production_tracking ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pt_select" ON production_tracking FOR SELECT USING (true);
CREATE POLICY "pt_insert" ON production_tracking FOR INSERT WITH CHECK (true);
CREATE POLICY "pt_update" ON production_tracking FOR UPDATE USING (true);

ALTER TABLE production_stage_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "psl_select" ON production_stage_logs FOR SELECT USING (true);
CREATE POLICY "psl_insert" ON production_stage_logs FOR INSERT WITH CHECK (true);

ALTER TABLE order_qty_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "oqc_select" ON order_qty_changes FOR SELECT USING (true);
CREATE POLICY "oqc_insert" ON order_qty_changes FOR INSERT WITH CHECK (true);

ALTER TABLE sample_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "si_select" ON sample_inventory FOR SELECT USING (true);
CREATE POLICY "si_insert" ON sample_inventory FOR INSERT WITH CHECK (true);
CREATE POLICY "si_update" ON sample_inventory FOR UPDATE USING (true);

ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "it_select" ON inventory_transactions FOR SELECT USING (true);
CREATE POLICY "it_insert" ON inventory_transactions FOR INSERT WITH CHECK (true);
