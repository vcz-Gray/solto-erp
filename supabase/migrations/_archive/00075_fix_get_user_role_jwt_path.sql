-- Migration: 00075_fix_get_user_role_jwt_path
-- Description: get_user_role()가 JWT의 app_metadata.role을 올바르게 읽도록 수정
-- 기존: jsonb->>'role' → 'authenticated' 반환 (Supabase 기본 role)
-- 수정: jsonb->'app_metadata'->>'role' → 실제 앱 역할 반환

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->'app_metadata'->>'role',
    'user'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
