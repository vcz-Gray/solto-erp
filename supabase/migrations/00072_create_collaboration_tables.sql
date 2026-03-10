-- SPEC-11 Task 2.1: entity_comments 테이블
CREATE TABLE IF NOT EXISTS entity_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES user_profiles(id),
    content TEXT NOT NULL,
    parent_id UUID REFERENCES entity_comments(id),
    mentions JSONB DEFAULT '[]'::jsonb,
    pinned BOOLEAN DEFAULT false,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_entity_comments_entity ON entity_comments(entity_type, entity_id);
CREATE INDEX idx_entity_comments_user ON entity_comments(user_id);
CREATE INDEX idx_entity_comments_parent ON entity_comments(parent_id);

-- SPEC-11 Task 2.2: notification_settings 테이블
CREATE TABLE IF NOT EXISTS notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id),
    event_type TEXT NOT NULL,
    channels JSONB DEFAULT '{"in_app": true, "email": false}'::jsonb,
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, event_type)
);

CREATE INDEX idx_notification_settings_user ON notification_settings(user_id);

-- SPEC-11 Task 2.3: user_todos 테이블
CREATE TABLE IF NOT EXISTS user_todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id),
    title TEXT NOT NULL,
    description TEXT,
    entity_type TEXT,
    entity_id UUID,
    due_date DATE,
    priority TEXT DEFAULT 'MEDIUM',
    auto_generated BOOLEAN DEFAULT false,
    rule_type TEXT,
    status TEXT DEFAULT 'PENDING',
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_user_todos_user ON user_todos(user_id);
CREATE INDEX idx_user_todos_status ON user_todos(status);

-- SPEC-11 Task 9.5: comment_subscriptions 테이블
CREATE TABLE IF NOT EXISTS comment_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES user_profiles(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(entity_type, entity_id, user_id)
);

CREATE INDEX idx_comment_subscriptions_entity ON comment_subscriptions(entity_type, entity_id);

-- SPEC-10 Task 9.1: ai_briefings 테이블
CREATE TABLE IF NOT EXISTS ai_briefings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message TEXT NOT NULL,
    type TEXT DEFAULT 'INFO',
    data JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- SPEC-12 Task 2.1: email_rules 테이블
CREATE TABLE IF NOT EXISTS email_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_name TEXT NOT NULL,
    sender_pattern TEXT,
    subject_pattern TEXT,
    category TEXT NOT NULL,
    auto_action TEXT,
    priority INTEGER DEFAULT 0,
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- SPEC-12 Task 2.2: email_attachments 테이블
CREATE TABLE IF NOT EXISTS email_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email_log_id UUID NOT NULL REFERENCES email_logs(id),
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT DEFAULT 0,
    content_type TEXT,
    parsed BOOLEAN DEFAULT false,
    parsed_result JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_email_attachments_email ON email_attachments(email_log_id);
