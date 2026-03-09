'use client';

import { useEffect, useState, useCallback } from 'react';
import { approveUser, rejectUser } from '@/actions/auth';
import { ROLE_LABELS } from '@solto/shared';
import type { UserRole } from '@solto/shared';
import { createClient } from '@solto/supabase/client';

interface PendingUser {
    id: string;
    full_name: string;
    email: string;
    requested_role: string | null;
    created_at: string;
}

const ASSIGNABLE_ROLES: UserRole[] = [
    'mk_order',
    'coach_order',
    'mk_dev',
    'coach_dev',
    'shipping',
    'accounting',
    'factory_vn',
    'viewer',
    'executive',
];

export default function AdminUsersPage() {
    const [users, setUsers] = useState<PendingUser[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchPending = useCallback(async () => {
        const supabase = createClient();
        const { data } = await supabase
            .from('user_profiles')
            .select('id, full_name, email, requested_role, created_at')
            .eq('is_active', false)
            .order('created_at', { ascending: true });
        setUsers(data || []);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchPending();
    }, [fetchPending]);

    async function handleApprove(userId: string, role: UserRole) {
        const result = await approveUser(userId, role);
        if (result.success) {
            await fetchPending();
        }
    }

    async function handleReject(userId: string) {
        const reason = prompt('거부 사유를 입력하세요:');
        if (!reason) return;
        const result = await rejectUser(userId, reason);
        if (result.success) {
            await fetchPending();
        }
    }

    if (loading) {
        return <div className="p-6 text-sm text-gray-500">로딩 중...</div>;
    }

    return (
        <div className="p-6">
            <h1 className="mb-4 text-lg font-semibold text-gray-900">사용자 승인 관리</h1>

            {users.length === 0 ? (
                <p className="text-sm text-gray-500">승인 대기 중인 사용자가 없습니다.</p>
            ) : (
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b text-left text-gray-600">
                            <th className="pb-2">이름</th>
                            <th className="pb-2">이메일</th>
                            <th className="pb-2">요청 역할</th>
                            <th className="pb-2">등록일</th>
                            <th className="pb-2">역할 배정</th>
                            <th className="pb-2">액션</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <UserRow
                                key={user.id}
                                user={user}
                                onApprove={handleApprove}
                                onReject={handleReject}
                            />
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

function UserRow({
    user,
    onApprove,
    onReject,
}: {
    user: PendingUser;
    onApprove: (id: string, role: UserRole) => void;
    onReject: (id: string) => void;
}) {
    const [selectedRole, setSelectedRole] = useState<UserRole>(
        (user.requested_role as UserRole) || 'viewer',
    );

    return (
        <tr className="border-b">
            <td className="py-2">{user.full_name}</td>
            <td className="py-2">{user.email}</td>
            <td className="py-2">{user.requested_role ? ROLE_LABELS[user.requested_role] : '-'}</td>
            <td className="py-2">{new Date(user.created_at).toLocaleDateString('ko-KR')}</td>
            <td className="py-2">
                <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                    className="rounded border px-2 py-1 text-xs"
                >
                    {ASSIGNABLE_ROLES.map((r) => (
                        <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                        </option>
                    ))}
                </select>
            </td>
            <td className="space-x-2 py-2">
                <button
                    onClick={() => onApprove(user.id, selectedRole)}
                    className="rounded bg-green-600 px-3 py-1 text-xs text-white hover:bg-green-700"
                >
                    승인
                </button>
                <button
                    onClick={() => onReject(user.id)}
                    className="rounded bg-red-600 px-3 py-1 text-xs text-white hover:bg-red-700"
                >
                    거부
                </button>
            </td>
        </tr>
    );
}
