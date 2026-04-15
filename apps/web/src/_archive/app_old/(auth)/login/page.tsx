'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    CardFooter,
    Input,
    Label,
} from '@solto/ui';
import { loginSchema } from '@solto/shared';
import { LoadingButton } from '@/components/loading-button';
import { showError, showSuccess } from '@/lib/toast-helpers';
import { loginUser, resetPassword } from '@/actions/auth';

export default function LoginPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [resetEmail, setResetEmail] = useState('');
    const [resetLoading, setResetLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setFieldErrors({});

        const formData = new FormData(e.currentTarget);
        const raw = {
            email: formData.get('email') as string,
            password: formData.get('password') as string,
        };

        // Client-side Zod validation
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) {
            const errors: Record<string, string> = {};
            for (const err of parsed.error.errors) {
                const field = err.path[0] as string;
                if (!errors[field]) errors[field] = err.message;
            }
            setFieldErrors(errors);
            return;
        }

        setLoading(true);
        try {
            const result = await loginUser(formData);
            if (result.success) {
                showSuccess('로그인 성공');
                router.push('/');
                router.refresh();
            } else {
                showError(result.message ?? '로그인에 실패했습니다');
            }
        } catch {
            showError('서버 연결에 실패했습니다. 다시 시도해주세요');
        } finally {
            setLoading(false);
        }
    }

    async function handleResetPassword() {
        if (!resetEmail.trim()) {
            showError('비밀번호 재설정을 위해 이메일을 입력하세요');
            return;
        }
        setResetLoading(true);
        try {
            const result = await resetPassword(resetEmail.trim());
            if (result.success) {
                showSuccess('비밀번호 재설정 이메일을 발송했습니다');
            } else {
                showError(result.message ?? '이메일 발송에 실패했습니다');
            }
        } catch {
            showError('서버 연결에 실패했습니다');
        } finally {
            setResetLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
            <Card className="w-full max-w-sm">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold tracking-tight">솔토 ERP</CardTitle>
                    <CardDescription>이메일과 비밀번호로 로그인하세요</CardDescription>
                </CardHeader>

                <CardContent>
                    <form id="login-form" onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">이메일</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="name@example.com"
                                autoComplete="email"
                                onChange={(e) => {
                                    setResetEmail(e.target.value);
                                    if (fieldErrors.email) {
                                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                                    }
                                }}
                                aria-invalid={!!fieldErrors.email}
                                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                            />
                            {fieldErrors.email && (
                                <p id="email-error" className="text-sm text-destructive">
                                    {fieldErrors.email}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">비밀번호</Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                placeholder="비밀번호 입력"
                                autoComplete="current-password"
                                onChange={() => {
                                    if (fieldErrors.password) {
                                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                                    }
                                }}
                                aria-invalid={!!fieldErrors.password}
                                aria-describedby={
                                    fieldErrors.password ? 'password-error' : undefined
                                }
                            />
                            {fieldErrors.password && (
                                <p id="password-error" className="text-sm text-destructive">
                                    {fieldErrors.password}
                                </p>
                            )}
                        </div>

                        <LoadingButton type="submit" className="w-full" loading={loading}>
                            로그인
                        </LoadingButton>
                    </form>
                </CardContent>

                <CardFooter className="flex flex-col gap-2 text-sm">
                    <button
                        type="button"
                        onClick={handleResetPassword}
                        disabled={resetLoading}
                        className="text-muted-foreground hover:text-primary underline-offset-4 hover:underline"
                    >
                        {resetLoading ? '발송 중...' : '비밀번호 찾기'}
                    </button>
                    <div className="text-muted-foreground">
                        계정이 없으신가요?{' '}
                        <Link
                            href="/register"
                            className="text-primary underline-offset-4 hover:underline"
                        >
                            회원가입
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}
