'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@solto/supabase/client';
import { LoaderCircle, LogIn } from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        const supabase = createClient();
        const { error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (authError) {
            setError(
                authError.message === 'Invalid login credentials'
                    ? '이메일 또는 비밀번호가 올바르지 않습니다.'
                    : authError.message,
            );
            setLoading(false);
            return;
        }

        router.push('/');
        router.refresh();
    };

    return (
        <main className="flex min-h-screen items-center flex-col justify-center bg-[hsl(var(--sidebar-background))] text-white">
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
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@solto.biz"
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="password" className="text-sm font-medium">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                    </div>

                    {error && <p className="text-sm text-destructive">{error}</p>}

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
                                <span>LOGIN</span>
                            </div>
                        )}
                    </button>
                </form>

                <p className="text-center text-sm text-white/80">
                    New to Solto Industry?{' '}
                    <a href="/register" className="font-bold text-blue-500 hover:underline">
                        Register
                    </a>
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
            </div>
        </main>
    );
}
