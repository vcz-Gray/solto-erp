'use server';

/**
 * Profile Server Actions
 * 참조: D09 §23 (Profile), D04 user_profiles
 *
 * 사용자 본인이 수정할 수 있는 필드:
 *   display_name, phone, job_title, locale, timezone, notification_settings, avatar_url
 * 변경 불가:
 *   email (Supabase Auth로만), role/department_id/is_active/approval_status (관리자만)
 */

import { createServerSupabaseClient } from '@solto/supabase/server';
import { createServiceRoleClient } from '@solto/supabase/admin';
import type { ActionResult } from '@solto/shared';
import type { Json } from '@solto/supabase/types';
import { revalidatePath } from 'next/cache';
import { getConnectionStatus, disconnect } from '@/lib/gmail-tokens';

interface UpdateProfileInput {
    displayName?: string;
    phone?: string | null;
    jobTitle?: string | null;
    timezone?: string;
    locale?: 'en' | 'ko' | 'vi' | 'zh_cn';
}

export async function updateProfile(input: UpdateProfileInput): Promise<ActionResult<null>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } };
    }

    const payload: Record<string, unknown> = {};
    if (input.displayName !== undefined) payload.display_name = input.displayName;
    if (input.phone !== undefined) payload.phone = input.phone;
    if (input.jobTitle !== undefined) payload.job_title = input.jobTitle;
    if (input.timezone !== undefined) payload.timezone = input.timezone;
    if (input.locale !== undefined) payload.locale = input.locale;

    const { error } = await supabase.from('user_profiles').update(payload).eq('id', user.id);

    if (error) {
        return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } };
    }

    revalidatePath('/profile');
    return { success: true, data: null };
}

interface NotificationSettings {
    email?: boolean;
    app?: boolean;
    kakao?: boolean;
}

export async function updateNotificationSettings(
    settings: NotificationSettings,
): Promise<ActionResult<null>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } };
    }

    const { error } = await supabase
        .from('user_profiles')
        .update({ notification_settings: settings as unknown as Json })
        .eq('id', user.id);

    if (error) {
        return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } };
    }

    revalidatePath('/profile/notifications');
    return { success: true, data: null };
}

/**
 * 비밀번호 변경 (현재 비밀번호 확인 후 변경)
 */
export async function changePassword(
    currentPassword: string,
    newPassword: string,
): Promise<ActionResult<null>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) {
        return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } };
    }

    // 1. 현재 비밀번호 재확인 — Supabase가 별도 verifyPassword API를 제공하지 않으므로
    //    signInWithPassword로 검증 (세션 갱신됨)
    const { error: pwError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
    });
    if (pwError) {
        return {
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'Invalid current password' },
        };
    }

    // 2. 새 비밀번호 설정
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
        return { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } };
    }

    // 3. 감사
    const admin = createServiceRoleClient();
    await admin.from('user_audit_events').insert({
        user_id: user.id,
        event_type: 'PASSWORD_CHANGED',
        performed_by: user.id,
        metadata: { method: 'self_service' },
    });

    return { success: true, data: null };
}

// ──────────────────────────────────────────────────────────
// Gmail 연동 — D09 §1 (PO 자동 수집을 위해 본인 Gmail OAuth 연결)
// ──────────────────────────────────────────────────────────

export async function getGmailConnectionStatus(): Promise<
    ActionResult<{
        connected: boolean;
        gmail_email?: string;
        last_synced_at?: string | null;
        failed_count?: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } };
    }
    const status = await getConnectionStatus(user.id);
    return { success: true, data: status ?? { connected: false } };
}

export async function disconnectGmail(): Promise<ActionResult<null>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        return { success: false, error: { code: 'UNAUTHENTICATED', message: 'No active session' } };
    }
    await disconnect(user.id);
    revalidatePath('/profile');
    return { success: true, data: null };
}
