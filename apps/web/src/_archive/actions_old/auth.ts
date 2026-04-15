'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import { createServiceRoleClient } from '@solto/supabase/admin';
import { registerSchema, loginSchema } from '@solto/shared';
import type { ActionResult, UserRole } from '@solto/shared';

export async function registerUser(formData: FormData): Promise<ActionResult> {
    const raw = {
        full_name: formData.get('full_name') as string,
        email: formData.get('email') as string,
        password: formData.get('password') as string,
    };

    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data: authData, error: authError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
    });

    if (authError || !authData.user) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: authError?.message || '회원가입에 실패했습니다',
        };
    }

    const { error: profileError } = await supabase.from('user_profiles').insert({
        id: authData.user.id,
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        is_active: false,
    });

    if (profileError) {
        return { success: false, error: 'INTERNAL_ERROR', message: '프로필 생성에 실패했습니다' };
    }

    return { success: true, data: undefined };
}

export async function loginUser(formData: FormData): Promise<ActionResult> {
    const raw = {
        email: formData.get('email') as string,
        password: formData.get('password') as string,
    };

    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
    });

    if (error || !data.user) {
        // Supabase Auth 에러 코드별 한국어 메시지 매핑
        const message =
            error?.message === 'Email not confirmed'
                ? '이메일 인증이 완료되지 않았습니다'
                : error?.message === 'Invalid login credentials'
                  ? '이메일 또는 비밀번호가 올바르지 않습니다'
                  : '이메일 또는 비밀번호가 올바르지 않습니다';

        return { success: false, error: 'UNAUTHORIZED', message };
    }

    // Pending_User(is_active=false) 체크
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('is_active')
        .eq('id', data.user.id)
        .single();

    if (!profile?.is_active) {
        // 세션 종료 후 승인 대기 메시지 반환
        await supabase.auth.signOut();
        return { success: false, error: 'FORBIDDEN', message: '관리자 승인 대기 중입니다' };
    }

    // 성공 — 클라이언트에서 대시보드로 리다이렉트
    revalidatePath('/', 'layout');
    return { success: true, data: undefined };
}

export async function approveUser(userId: string, role: UserRole): Promise<ActionResult> {
    const supabase = createServiceRoleClient();

    const { error } = await supabase
        .from('user_profiles')
        .update({ is_active: true, role, updated_at: new Date().toISOString() })
        .eq('id', userId);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: '승인 처리에 실패했습니다' };
    }

    return { success: true, data: undefined };
}

export async function rejectUser(userId: string, reason: string): Promise<ActionResult> {
    const supabase = createServiceRoleClient();

    const { error } = await supabase
        .from('user_profiles')
        .update({
            is_active: false,
            rejection_reason: reason,
            updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: '거부 처리에 실패했습니다' };
    }

    return { success: true, data: undefined };
}

export async function resetPassword(email: string): Promise<ActionResult> {
    const trimmed = email?.trim();
    if (!trimmed) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: '이메일을 입력하세요',
        };
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: '유효한 이메일을 입력하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.resetPasswordForEmail(trimmed);

    if (error) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: '비밀번호 재설정 이메일 발송에 실패했습니다',
        };
    }

    return { success: true, data: undefined };
}

export async function signOut(): Promise<void> {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
}

// ─── Admin: 사용자 목록 조회 (service role — RLS 우회) ─────────────────────

export async function getPendingUsers() {
    const supabase = createServiceRoleClient();

    const { data, error } = await supabase
        .from('user_profiles')
        .select('id, full_name, email, created_at')
        .eq('is_active', false)
        .is('rejection_reason', null)
        .order('created_at', { ascending: true });

    if (error) return [];
    return data ?? [];
}

export async function getActiveUsers() {
    const supabase = createServiceRoleClient();

    const { data, error } = await supabase
        .from('user_profiles')
        .select('id, full_name, email, role, created_at')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

    if (error) return [];
    return data ?? [];
}
