-- Migration: 00001_create_user_profiles
-- Description: user_profiles 테이블 생성 및 JWT role claim 트리거

CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('admin','executive','mk_order','coach_order','mk_dev','coach_dev','shipping','accounting','factory_vn','viewer')),
  team VARCHAR(30),
  position VARCHAR(30),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT false,
  requested_role VARCHAR(30),
  rejection_reason TEXT,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 역할을 JWT claim에 포함시키는 함수
CREATE OR REPLACE FUNCTION public.handle_user_role_claim()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_meta_data = raw_app_meta_data || jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_profile_role_change
  AFTER INSERT OR UPDATE OF role ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION handle_user_role_claim();
