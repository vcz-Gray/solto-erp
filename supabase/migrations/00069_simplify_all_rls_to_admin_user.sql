-- Migration: 00069_simplify_all_rls_to_admin_user
-- Description: 팀별 세분화된 RLS 정책을 admin/user 2단계로 단순화

-- order_lines: 팀별 정책 제거 → admin 전체 관리, 활성 유저 전체 접근
DROP POLICY IF EXISTS "admin_exec_all_orders" ON order_lines;
DROP POLICY IF EXISTS "mk_order_brand_filter" ON order_lines;
DROP POLICY IF EXISTS "coach_order_brand_filter" ON order_lines;
DROP POLICY IF EXISTS "shipping_accounting_read_orders" ON order_lines;
DROP POLICY IF EXISTS "dev_read_orders" ON order_lines;
DROP POLICY IF EXISTS "factory_vn_read_orders" ON order_lines;
DROP POLICY IF EXISTS "viewer_read_orders" ON order_lines;

CREATE POLICY "admin_manage_order_lines" ON order_lines
  FOR ALL USING (get_user_role() = 'admin');
CREATE POLICY "active_users_all_order_lines" ON order_lines
  FOR ALL USING (is_active_user() AND deleted_at IS NULL);

-- product_aliases: 팀별 정책 제거
DROP POLICY IF EXISTS "order_dev_manage_aliases" ON product_aliases;
CREATE POLICY "active_users_manage_aliases" ON product_aliases
  FOR ALL USING (is_active_user());

-- color_aliases: 팀별 정책 제거
DROP POLICY IF EXISTS "admin_order_dev_manage_color_aliases" ON color_aliases;
CREATE POLICY "active_users_manage_color_aliases" ON color_aliases
  FOR ALL USING (is_active_user());

-- purchase_orders: 팀별 정책 제거
DROP POLICY IF EXISTS "mk_order_po" ON purchase_orders;
DROP POLICY IF EXISTS "coach_order_po" ON purchase_orders;
CREATE POLICY "active_users_all_po" ON purchase_orders
  FOR ALL TO authenticated
  USING (is_active_user())
  WITH CHECK (is_active_user());
