// 인증 및 역할 관련 타입 정의

export const USER_ROLES = ['admin', 'user'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface UserProfile {
    id: string;
    full_name: string;
    role: UserRole;
    team: string | null;
    position: string | null;
    email: string;
    phone: string | null;
    is_active: boolean;
    requested_role: string | null;
    rejection_reason: string | null;
    last_login_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface RegisterInput {
    full_name: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}
