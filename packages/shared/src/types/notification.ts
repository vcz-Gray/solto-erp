// 알림 + 코멘트 타입 정의

export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'KAKAO' | 'SLACK';

export interface Notification {
    id: string;
    user_id: string;
    type: string;
    title: string;
    message: string | null;
    channel: string | null;
    entity_type: string | null;
    entity_id: string | null;
    deep_link: string | null;
    is_read: boolean | null;
    read_at: string | null;
    created_at: string | null;
}

export interface Comment {
    id: string;
    entity_type: string;
    entity_id: string;
    parent_id: string | null;
    user_id: string;
    content: string;
    is_pinned: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}
