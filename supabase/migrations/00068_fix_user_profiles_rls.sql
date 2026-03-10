-- Migration: 00068_fix_user_profiles_rls
-- Description: 회원가입 시 프로필 INSERT 허용, executive 정책 제거, 기본 역할 user로 변경

-- 1. 새로 가입한 유저가 자기 프로필을 INSERT할 수 있는 정책 추가
CREATE POLICY "users_insert_own" ON user_profiles
  FOR INSERT
  WITH CHECK (id = auth.uid());

-- 2. executive 역할은 더 이상 존재하지 않으므로 해당 정책 제거
DROP POLICY IF EXISTS "executive_read_users" ON user_profiles;

-- 3. get_user_role() 헬퍼 함수의 기본값도 viewer → user로 변경
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'user'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
