-- Migration: 00067_simplify_user_roles
-- Description: Simplify user roles from team-based to admin/user only

-- 1. Update existing users with team roles to 'user'
UPDATE user_profiles
SET role = 'user'
WHERE role NOT IN ('admin', 'user');

-- 2. Drop old CHECK constraint and add new one
ALTER TABLE user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_role_check;

ALTER TABLE user_profiles
  ADD CONSTRAINT user_profiles_role_check CHECK (role IN ('admin', 'user'));

-- 3. Set default role to 'user'
ALTER TABLE user_profiles
  ALTER COLUMN role SET DEFAULT 'user';
