// 인증 및 역할 관련 타입 정의

export const USER_ROLES = [
    'admin',
    'executive',
    'mk_order',
    'coach_order',
    'mk_dev',
    'coach_dev',
    'shipping',
    'accounting',
    'factory_vn',
    'viewer',
] as const;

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
    requested_role: UserRole | null;
    rejection_reason: string | null;
    last_login_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface RegisterInput {
    full_name: string;
    email: string;
    password: string;
    requested_role: UserRole;
}

export interface LoginInput {
    email: string;
    password: string;
}
