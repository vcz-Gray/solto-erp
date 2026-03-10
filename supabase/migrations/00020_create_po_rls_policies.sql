-- Migration: 00020_create_po_rls_policies
-- Description: PO 관련 테이블 RLS 정책

-- purchase_orders RLS
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "mk_order_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (get_user_role() = 'mk_order' AND brand = 'MK')
  WITH CHECK (get_user_role() = 'mk_order' AND brand = 'MK');

CREATE POLICY "coach_order_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (get_user_role() = 'coach_order' AND brand = 'COACH')
  WITH CHECK (get_user_role() = 'coach_order' AND brand = 'COACH');

CREATE POLICY "authenticated_read_po" ON purchase_orders
  FOR SELECT TO authenticated
  USING (is_active_user());

-- po_parse_templates RLS
ALTER TABLE po_parse_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_all_templates" ON po_parse_templates
  FOR ALL TO authenticated
  USING (is_active_user())
  WITH CHECK (is_active_user());

-- po_parse_lines RLS
ALTER TABLE po_parse_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_all_parse_lines" ON po_parse_lines
  FOR ALL TO authenticated
  USING (is_active_user())
  WITH CHECK (is_active_user());

-- po_parse_history RLS
ALTER TABLE po_parse_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read_history" ON po_parse_history
  FOR SELECT TO authenticated
  USING (is_active_user());

CREATE POLICY "authenticated_insert_history" ON po_parse_history
  FOR INSERT TO authenticated
  WITH CHECK (is_active_user());

-- file_attachments RLS
ALTER TABLE file_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read_files" ON file_attachments
  FOR SELECT TO authenticated
  USING (is_active_user() AND deleted_at IS NULL);

CREATE POLICY "authenticated_insert_files" ON file_attachments
  FOR INSERT TO authenticated
  WITH CHECK (is_active_user());

CREATE POLICY "admin_update_files" ON file_attachments
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'admin' OR uploaded_by = auth.uid())
  WITH CHECK (get_user_role() = 'admin' OR uploaded_by = auth.uid());
