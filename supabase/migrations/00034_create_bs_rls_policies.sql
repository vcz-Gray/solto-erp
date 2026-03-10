-- SPEC-05: RLS 정책

-- exchange_rates
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exchange_rates_select" ON exchange_rates FOR SELECT USING (true);
CREATE POLICY "exchange_rates_insert" ON exchange_rates FOR INSERT WITH CHECK (true);
CREATE POLICY "exchange_rates_update" ON exchange_rates FOR UPDATE USING (true);

-- buying_selling
ALTER TABLE buying_selling ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bs_select" ON buying_selling FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY "bs_insert" ON buying_selling FOR INSERT WITH CHECK (true);
CREATE POLICY "bs_update" ON buying_selling FOR UPDATE USING (deleted_at IS NULL);

-- buying_selling_lines
ALTER TABLE buying_selling_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bsl_select" ON buying_selling_lines FOR SELECT USING (true);
CREATE POLICY "bsl_insert" ON buying_selling_lines FOR INSERT WITH CHECK (true);

-- approval_histories
ALTER TABLE approval_histories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ah_select" ON approval_histories FOR SELECT USING (true);
CREATE POLICY "ah_insert" ON approval_histories FOR INSERT WITH CHECK (true);

-- delegate_approvers
ALTER TABLE delegate_approvers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "da_select" ON delegate_approvers FOR SELECT USING (true);
CREATE POLICY "da_insert" ON delegate_approvers FOR INSERT WITH CHECK (true);
CREATE POLICY "da_update" ON delegate_approvers FOR UPDATE USING (true);
