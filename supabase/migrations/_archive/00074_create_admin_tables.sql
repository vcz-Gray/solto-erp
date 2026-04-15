-- code_masters: 코드 마스터 관리
CREATE TABLE IF NOT EXISTS code_masters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_code TEXT NOT NULL,
    code TEXT NOT NULL,
    label_ko TEXT NOT NULL,
    label_en TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(group_code, code)
);

-- system_notices: 시스템 공지사항
CREATE TABLE IF NOT EXISTS system_notices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    priority INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- system_settings: 시스템 설정 (key-value)
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT '',
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE code_masters ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_user_code_masters" ON code_masters FOR ALL USING (true);
CREATE POLICY "admin_user_system_notices" ON system_notices FOR ALL USING (true);
CREATE POLICY "admin_user_system_settings" ON system_settings FOR ALL USING (true);
