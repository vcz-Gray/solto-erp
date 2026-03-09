-- Rollback: 00011_create_audit_logs
-- 감사 트리거 제거
DROP TRIGGER IF EXISTS audit_user_profiles ON user_profiles;
DROP TRIGGER IF EXISTS audit_products ON products;
DROP TRIGGER IF EXISTS audit_product_aliases ON product_aliases;
DROP TRIGGER IF EXISTS audit_colors ON colors;
DROP TRIGGER IF EXISTS audit_suppliers ON suppliers;
DROP TRIGGER IF EXISTS audit_order_lines ON order_lines;
DROP TRIGGER IF EXISTS audit_token_dictionary ON token_dictionary;

DROP FUNCTION IF EXISTS audit_trigger_func();
DROP TABLE IF EXISTS audit_logs CASCADE;
