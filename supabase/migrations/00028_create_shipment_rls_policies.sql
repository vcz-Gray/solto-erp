-- Migration: 00028_create_shipment_rls_policies
-- Description: 출고 관련 RLS 정책

ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE hs_codes ENABLE ROW LEVEL SECURITY;

-- shipments: shipping/admin은 전체 CRUD, 나머지는 읽기
CREATE POLICY shipments_select ON shipments FOR SELECT TO authenticated USING (true);

CREATE POLICY shipments_insert ON shipments FOR INSERT TO authenticated
  WITH CHECK (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','shipping','factory_vn')
  );

CREATE POLICY shipments_update ON shipments FOR UPDATE TO authenticated
  USING (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','shipping','factory_vn')
  );

-- shipment_lines
CREATE POLICY shipment_lines_select ON shipment_lines FOR SELECT TO authenticated USING (true);

CREATE POLICY shipment_lines_insert ON shipment_lines FOR INSERT TO authenticated
  WITH CHECK (
    (current_setting('request.jwt.claims', true)::json->>'user_role') IN ('admin','shipping','factory_vn')
  );

-- hs_codes: 전체 읽기, admin만 수정
CREATE POLICY hs_codes_select ON hs_codes FOR SELECT TO authenticated USING (true);

CREATE POLICY hs_codes_insert ON hs_codes FOR INSERT TO authenticated
  WITH CHECK (
    (current_setting('request.jwt.claims', true)::json->>'user_role') = 'admin'
  );
