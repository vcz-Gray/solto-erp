'use client';

import { useState, useMemo } from 'react';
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
    cn,
} from '@solto/ui';
import { registerSchema } from '@solto/shared';
import { LoadingButton } from '@/components/loading-button';
import { showSuccess, showError } from '@/lib/toast-helpers';
import { registerUser } from '@/actions/auth';

type PasswordStrength = 'weak' | 'medium' | 'strong';

function getPasswordStrength(password: string): PasswordStrength | null {
    if (!password) return null;
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^a-zA-Z0-9]/.test(password);
    const isLong = password.length >= 12;

    if (password.length >= 8 && hasLetter && hasNumber && (hasSpecial || isLong)) return 'strong';
    if (password.length >= 8 && hasLetter && hasNumber) return 'medium';
    return 'weak';
}

const STRENGTH_CONFIG: Record<PasswordStrength, { label: string; color: string; width: string }> = {
    weak: { label: '약함', color: 'bg-red-500', width: 'w-1/3' },
    medium: { label: '보통', color: 'bg-yellow-500', width: 'w-2/3' },
    strong: { label: '강함', color: 'bg-green-500', width: 'w-full' },
};

export default function RegisterPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const strength = useMemo(() => getPasswordStrength(password), [password]);

    function clearFieldError(field: string) {
        if (fieldErrors[field]) {
            setFieldErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setFieldErrors({});

        const formData = new FormData(e.currentTarget);

        const raw = {
            full_name: formData.get('full_name') as string,
            email: formData.get('email') as string,
            password: formData.get('password') as string,
        };

        if (raw.password !== confirmPassword) {
            setFieldErrors({ confirm_password: '비밀번호가 일치하지 않습니다' });
            return;
        }

        const parsed = registerSchema.safeParse(raw);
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
            const result = await registerUser(formData);
            if (result.success) {
                showSuccess('회원가입이 완료되었습니다');
                router.push('/pending');
            } else {
                showError(result.message ?? '회원가입에 실패했습니다');
            }
        } catch {
            showError('서버 연결에 실패했습니다. 다시 시도해주세요');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
            <Card className="w-full max-w-sm">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold tracking-tight">회원가입</CardTitle>
                    <CardDescription>솔토 ERP 계정을 생성하세요</CardDescription>
                </CardHeader>

                <CardContent>
                    <form id="register-form" onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="full_name">이름</Label>
                            <Input
                                id="full_name"
                                name="full_name"
                                type="text"
                                placeholder="홍길동"
                                autoComplete="name"
                                onChange={() => clearFieldError('full_name')}
                                aria-invalid={!!fieldErrors.full_name}
                                aria-describedby={fieldErrors.full_name ? 'full_name-error' : undefined}
                            />
                            {fieldErrors.full_name && (
                                <p id="full_name-error" className="text-sm text-destructive">
                                    {fieldErrors.full_name}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">이메일</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="name@example.com"
                                autoComplete="email"
                                onChange={() => clearFieldError('email')}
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
                                placeholder="8자 이상, 영문+숫자 포함"
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    clearFieldError('password');
                                }}
                                aria-invalid={!!fieldErrors.password}
                                aria-describedby={fieldErrors.password ? 'password-error' : 'password-strength'}
                            />
                            {fieldErrors.password && (
                                <p id="password-error" className="text-sm text-destructive">
                                    {fieldErrors.password}
                                </p>
                            )}
                            {strength && (
                                <div id="password-strength" className="space-y-1">
                                    <div className="h-1.5 w-full rounded-full bg-muted">
                                        <div
                                            className={cn(
                                                'h-full rounded-full transition-all',
                                                STRENGTH_CONFIG[strength].color,
                                                STRENGTH_CONFIG[strength].width,
                                            )}
                                        />
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        비밀번호 강도: {STRENGTH_CONFIG[strength].label}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirm_password">비밀번호 확인</Label>
                            <Input
                                id="confirm_password"
                                type="password"
                                placeholder="비밀번호를 다시 입력하세요"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    clearFieldError('confirm_password');
                                }}
                                aria-invalid={!!fieldErrors.confirm_password}
                                aria-describedby={fieldErrors.confirm_password ? 'confirm-error' : undefined}
                            />
                            {fieldErrors.confirm_password && (
                                <p id="confirm-error" className="text-sm text-destructive">
                                    {fieldErrors.confirm_password}
                                </p>
                            )}
                        </div>

                        <LoadingButton type="submit" className="w-full" loading={loading}>
                            회원가입
                        </LoadingButton>
                    </form>
                </CardContent>

                <CardFooter className="justify-center text-sm">
                    <div className="text-muted-foreground">
                        이미 계정이 있으신가요?{' '}
                        <Link
                            href="/login"
                            className="text-primary underline-offset-4 hover:underline"
                        >
                            로그인
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}
