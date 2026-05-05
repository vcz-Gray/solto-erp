'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useT } from '@/i18n/use-t';
import { createClient } from '@solto/supabase/client';
import { LoaderCircle, LogIn } from 'lucide-react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { isDevAuthBypassEnabled } from '@/lib/dev-auth';

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tAuth = useT('auth');
    const tCommon = useT('common');

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const devAuthBypass = isDevAuthBypassEnabled();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        const supabase = createClient();
        const { data, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (authError || !data.user) {
            const msg = authError?.message ?? '';
            setError(msg.includes('Invalid login') ? tAuth('invalid_credentials', 'Invalid email or password') : msg);
            setLoading(false);
            return;
        }

        // 프로필 상태 + MFA 정책 확인
        const { data: profile } = await supabase
            .from('user_profiles')
            .select('approval_status, is_active, rejection_reason, mfa_enabled, mfa_required, role')
            .eq('id', data.user.id)
            .single();

        if (profile && !devAuthBypass) {
            if (profile.approval_status === 'REJECTED') {
                await supabase.auth.signOut();
                setError(
                    profile.rejection_reason
                        ? tAuth('rejected_with_reason', 'Rejected: {reason}').replace(
                              '{reason}',
                              profile.rejection_reason,
                          )
                        : tAuth('rejected', 'Your registration was rejected'),
                );
                setLoading(false);
                return;
            }
            if (profile.approval_status === 'PENDING' || !profile.is_active) {
                await supabase.auth.signOut();
                router.push('/pending');
                return;
            }

            // MFA 코드 검증 (이미 등록된 경우)
            if (profile.mfa_enabled) {
                router.push('/mfa/verify');
                return;
            }

            // MFA 강제 정책 확인
            const { data: settings } = await supabase
                .from('system_settings')
                .select('key, value')
                .in('key', ['mfa.required_for_all', 'mfa.required_for_roles']);
            const requiredForAll = (
                settings?.find((s) => s.key === 'mfa.required_for_all')?.value as {
                    enabled?: boolean;
                }
            )?.enabled;
            const requiredRoles =
                (
                    settings?.find((s) => s.key === 'mfa.required_for_roles')?.value as {
                        roles?: string[];
                    }
                )?.roles ?? [];
            const mfaRequired =
                profile.mfa_required ||
                requiredForAll ||
                requiredRoles.includes(profile.role ?? '');
            if (mfaRequired) {
                router.push('/mfa/setup');
                return;
            }
        }

        const redirect = searchParams.get('redirect') ?? '/';
        router.push(redirect);
        router.refresh();
    };

    return (
        <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
            <div className="absolute top-4 right-4">
                <LanguageSwitcher />
            </div>
            <div className="w-full max-w-sm space-y-6 p-6 flex-1 flex flex-col justify-center">
                <div className="flex flex-col items-center justify-center space-y-6">
                    <img
                        src="/images/logo.png"
                        alt="Solto ERP Logo"
                        className="mx-auto h-24 w-auto"
                    />
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                        <label htmlFor="email" className="text-sm font-medium">
                            {tAuth('email', 'Email')}
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={tAuth('email_placeholder', 'name@solto.biz')}
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label htmlFor="password" className="text-sm font-medium">
                                {tAuth('password', 'Password')}
                            </label>
                            <Link
                                href="/forgot-password"
                                className="text-xs text-blue-400 hover:text-blue-300 hover:underline"
                            >
                                {tAuth('forgot_password', 'Forgot password?')}
                            </Link>
                        </div>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>

                    {error && <p className="text-sm text-red-400">{error}</p>}

                    <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                        {loading ? (
                            <LoaderCircle className="text-white/80 animate-spin" />
                        ) : (
                            <div className="flex items-center justify-center gap-2">
                                <LogIn className="size-4" />
                                <span>{tAuth('sign_in', 'Sign In').toUpperCase()}</span>
                            </div>
                        )}
                    </button>
                </form>

                <p className="text-center text-sm text-white/80">
                    {tAuth('no_account', 'Don\'t have an account?')}{' '}
                    <Link href="/register" className="font-bold text-blue-500 hover:underline">
                        {tAuth('sign_up', 'Sign Up')}
                    </Link>
                </p>
            </div>
            <div className="text-xs flex flex-col items-center justify-center space-y-1 px-4 py-4 max-w-2xl text-center">
                <span>
                    본 시스템은 (주)솔토인더스트리 임직원에게만 사용 권한이 있으며, 무단 사용 시
                    관련 법령에 따라 민·형사상의 책임을 질 수 있습니다.
                </span>
                <span>
                    Access to this system is restricted to authorized employees of Solto Industry
                    Co., Ltd. Unauthorized access or use may result in civil and criminal penalties
                    under applicable laws.
                </span>
                <span>
                    Hệ thống này chỉ dành cho nhân viên được ủy quyền của Công ty TNHH Solto
                    Industry. Việc truy cập hoặc sử dụng trái phép có thể dẫn đến trách nhiệm dân sự
                    và hình sự theo quy định của pháp luật hiện hành.
                </span>
                <span>
                    本系统仅限 Solto Industry
                    株式会社授权员工使用,未经授权擅自使用者,将依据相关法律承担民事及刑事责任。
                </span>
            </div>
        </main>
    );
}
