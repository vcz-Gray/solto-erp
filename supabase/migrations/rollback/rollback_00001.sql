-- Rollback: 00001_create_user_profiles
DROP TRIGGER IF EXISTS on_user_profile_role_change ON user_profiles;
DROP FUNCTION IF EXISTS handle_user_role_claim();
DROP TABLE IF EXISTS user_profiles CASCADE;
