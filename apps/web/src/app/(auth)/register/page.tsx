'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { registerUser } from '@/actions/auth';
import { ROLE_LABELS } from '@solto/shared';

const REQUESTABLE_ROLES = [
    'mk_order',
    'coach_order',
    'mk_dev',
    'coach_dev',
    'shipping',
    'accounting',
    'factory_vn',
    'viewer',
] as const;

export default function RegisterPage() {
    const router = useRouter();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        setLoading(true);

        const formData = new FormData(e.currentTarget);
        const result = await registerUser(formData);

        if (result.success) {
            router.push('/pending');
        } else {
            setError(result.message);
        }
        setLoading(false);
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
            <div className="w-full max-w-md rounded-lg bg-white p-8 shadow">
                <h1 className="mb-6 text-center text-xl font-semibold text-gray-900">
                    솔토 ERP 회원가입
                </h1>

                {error && (
                    <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="full_name"
                            className="block text-sm font-medium text-gray-700"
                        >
                            이름
                        </label>
                        <input
                            id="full_name"
                            name="full_name"
                            type="text"
                            required
                            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            이메일
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-gray-700"
                        >
                            비밀번호
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            required
                            minLength={8}
                            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        />
                        <p className="mt-1 text-xs text-gray-500">8자 이상, 영문+숫자 포함</p>
                    </div>

                    <div>
                        <label
                            htmlFor="requested_role"
                            className="block text-sm font-medium text-gray-700"
                        >
                            요청 역할
                        </label>
                        <select
                            id="requested_role"
                            name="requested_role"
                            required
                            className="mt-1 block w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        >
                            {REQUESTABLE_ROLES.map((role) => (
                                <option key={role} value={role}>
                                    {ROLE_LABELS[role]}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? '처리 중...' : '회원가입'}
                    </button>
                </form>

                <p className="mt-4 text-center text-sm text-gray-500">
                    이미 계정이 있으신가요?{' '}
                    <a href="/login" className="text-blue-600 hover:underline">
                        로그인
                    </a>
                </p>
            </div>
        </div>
    );
}
