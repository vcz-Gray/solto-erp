-- SPEC-11: notifications 테이블
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    type VARCHAR(30) NOT NULL,
    title VARCHAR(300) NOT NULL,
    message TEXT,
    channel VARCHAR(10) DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP', 'EMAIL', 'KAKAO', 'SLACK')),
    entity_type VARCHAR(50),
    entity_id UUID,
    deep_link VARCHAR(500),
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notif_user ON public.notifications(user_id);
CREATE INDEX idx_notif_read ON public.notifications(user_id, is_read);
CREATE INDEX idx_notif_created ON public.notifications(created_at);

-- notification_settings 테이블
CREATE TABLE IF NOT EXISTS public.notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    event_type VARCHAR(30) NOT NULL,
    channel_in_app BOOLEAN DEFAULT true,
    channel_email BOOLEAN DEFAULT false,
    channel_kakao BOOLEAN DEFAULT false,
    channel_slack BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, event_type)
);

-- comments 테이블
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    parent_id UUID REFERENCES public.comments(id),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    content TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_comment_entity ON public.comments(entity_type, entity_id);
CREATE INDEX idx_comment_user ON public.comments(user_id);
CREATE INDEX idx_comment_parent ON public.comments(parent_id);
