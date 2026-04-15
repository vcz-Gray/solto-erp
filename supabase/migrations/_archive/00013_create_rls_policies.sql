-- Migration: 00013_create_rls_policies
-- Description: 모든 테이블 RLS 활성화, 헬퍼 함수, 역할 기반 접근 정책

-- 공통 헬퍼 함수
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'viewer'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(
    (SELECT is_active FROM user_profiles WHERE id = auth.uid()),
    false
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- user_profiles RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_read_own" ON user_profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "admin_manage_users" ON user_profiles FOR ALL USING (get_user_role() = 'admin');
CREATE POLICY "executive_read_users" ON user_profiles FOR SELECT USING (get_user_role() = 'executive');

-- products RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_products" ON products FOR SELECT USING (is_active_user() AND deleted_at IS NULL);
CREATE POLICY "admin_manage_products" ON products FOR ALL USING (get_user_role() = 'admin');

-- product_aliases RLS
ALTER TABLE product_aliases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_aliases" ON product_aliases FOR SELECT USING (is_active_user());
CREATE POLICY "admin_manage_aliases" ON product_aliases FOR ALL USING (get_user_role() = 'admin');
CREATE POLICY "order_dev_manage_aliases" ON product_aliases FOR ALL USING (get_user_role() IN ('mk_order','coach_order','mk_dev','coach_dev'));

-- colors RLS
ALTER TABLE colors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_colors" ON colors FOR SELECT USING (is_active_user() AND deleted_at IS NULL);
CREATE POLICY "admin_manage_colors" ON colors FOR ALL USING (get_user_role() = 'admin');

-- color_aliases RLS
ALTER TABLE color_aliases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_color_aliases" ON color_aliases FOR SELECT USING (is_active_user());
CREATE POLICY "admin_order_dev_manage_color_aliases" ON color_aliases FOR ALL USING (get_user_role() IN ('admin','mk_order','coach_order','mk_dev','coach_dev'));

-- suppliers RLS
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_suppliers" ON suppliers FOR SELECT USING (is_active_user() AND deleted_at IS NULL);
CREATE POLICY "admin_manage_suppliers" ON suppliers FOR ALL USING (get_user_role() = 'admin');

-- factories RLS
ALTER TABLE factories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_factories" ON factories FOR SELECT USING (is_active_user());
CREATE POLICY "admin_manage_factories" ON factories FOR ALL USING (get_user_role() = 'admin');

-- seasons RLS
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_seasons" ON seasons FOR SELECT USING (is_active_user());
CREATE POLICY "admin_manage_seasons" ON seasons FOR ALL USING (get_user_role() = 'admin');

-- order_lines RLS (핵심: 브랜드별 접근 제어)
ALTER TABLE order_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_exec_all_orders" ON order_lines FOR ALL USING (get_user_role() IN ('admin','executive'));
CREATE POLICY "mk_order_brand_filter" ON order_lines FOR ALL USING (get_user_role() = 'mk_order' AND brand = 'MK' AND deleted_at IS NULL);
CREATE POLICY "coach_order_brand_filter" ON order_lines FOR ALL USING (get_user_role() = 'coach_order' AND brand IN ('COACH','KS') AND deleted_at IS NULL);
CREATE POLICY "shipping_accounting_read_orders" ON order_lines FOR SELECT USING (get_user_role() IN ('shipping','accounting') AND deleted_at IS NULL);
CREATE POLICY "dev_read_orders" ON order_lines FOR SELECT USING (get_user_role() IN ('mk_dev','coach_dev') AND deleted_at IS NULL);
CREATE POLICY "factory_vn_read_orders" ON order_lines FOR SELECT USING (get_user_role() = 'factory_vn' AND deleted_at IS NULL);
CREATE POLICY "viewer_read_orders" ON order_lines FOR SELECT USING (get_user_role() = 'viewer' AND deleted_at IS NULL);

-- token_dictionary RLS
ALTER TABLE token_dictionary ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active_users_read_tokens" ON token_dictionary FOR SELECT USING (is_active_user());
CREATE POLICY "admin_manage_tokens" ON token_dictionary FOR ALL USING (get_user_role() = 'admin');

-- audit_logs RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_read_audit" ON audit_logs FOR SELECT USING (get_user_role() = 'admin');

-- i18n_terms RLS
ALTER TABLE i18n_terms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read_i18n" ON i18n_terms FOR SELECT USING (true);
CREATE POLICY "admin_manage_i18n" ON i18n_terms FOR ALL USING (get_user_role() = 'admin');
