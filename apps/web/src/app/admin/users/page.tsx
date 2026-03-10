'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    Badge,
    Button,
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    Label,
    cn,
} from '@solto/ui';
import { DataTable } from '@/components/data-table';
import { LoadingButton } from '@/components/loading-button';
import { showSuccess, showError } from '@/lib/toast-helpers';
import { formatDate } from '@/lib/format';
import { approveUser, rejectUser } from '@/actions/auth';
import { ROLE_LABELS } from '@solto/shared';
import type { UserRole } from '@solto/shared';
import { createClient } from '@solto/supabase/client';
import { Users, ShieldCheck } from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface PendingUser {
    id: string;
    full_name: string;
    email: string;
    created_at: string;
}

interface ActiveUser {
    id: string;
    full_name: string;
    email: string;
    role: string;
    created_at: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ASSIGNABLE_ROLES: UserRole[] = ['admin', 'user'];

// ─── Main Page Component ─────────────────────────────────────────────────────

export default function AdminUsersPage() {
    const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
    const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
    const [loading, setLoading] = useState(true);

    // Approve dialog state
    const [approveTarget, setApproveTarget] = useState<PendingUser | null>(null);
    const [approveRole, setApproveRole] = useState<UserRole>('user');
    const [approveLoading, setApproveLoading] = useState(false);

    // Reject dialog state
    const [rejectTarget, setRejectTarget] = useState<PendingUser | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [rejectLoading, setRejectLoading] = useState(false);

    const fetchUsers = useCallback(async () => {
        const supabase = createClient();

        const [pendingRes, activeRes] = await Promise.all([
            supabase
                .from('user_profiles')
                .select('id, full_name, email, created_at')
                .eq('is_active', false)
                .is('rejection_reason', null)
                .order('created_at', { ascending: true }),
            supabase
                .from('user_profiles')
                .select('id, full_name, email, role, created_at')
                .eq('is_active', true)
                .order('created_at', { ascending: false }),
        ]);

        setPendingUsers(pendingRes.data || []);
        setActiveUsers(activeRes.data || []);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    // ─── Approve Flow ────────────────────────────────────────────────────────

    function openApproveDialog(user: PendingUser) {
        setApproveTarget(user);
        setApproveRole('user');
    }

    async function handleApproveConfirm() {
        if (!approveTarget) return;
        setApproveLoading(true);
        try {
            const result = await approveUser(approveTarget.id, approveRole);
            if (result.success) {
                showSuccess(`${approveTarget.full_name}님이 승인되었습니다`);
                setPendingUsers((prev) => prev.filter((u) => u.id !== approveTarget.id));
                setApproveTarget(null);
                fetchUsers();
            } else {
                showError(!result.success ? result.message : '승인 처리에 실패했습니다');
            }
        } catch {
            showError('승인 처리 중 오류가 발생했습니다');
        } finally {
            setApproveLoading(false);
        }
    }

    // ─── Reject Flow ─────────────────────────────────────────────────────────

    function openRejectDialog(user: PendingUser) {
        setRejectTarget(user);
        setRejectReason('');
    }

    async function handleRejectConfirm() {
        if (!rejectTarget || !rejectReason.trim()) return;
        setRejectLoading(true);
        try {
            const result = await rejectUser(rejectTarget.id, rejectReason.trim());
            if (result.success) {
                showSuccess(`${rejectTarget.full_name}님의 가입이 거부되었습니다`);
                setPendingUsers((prev) => prev.filter((u) => u.id !== rejectTarget.id));
                setRejectTarget(null);
            } else {
                showError(!result.success ? result.message : '거부 처리에 실패했습니다');
            }
        } catch {
            showError('거부 처리 중 오류가 발생했습니다');
        } finally {
            setRejectLoading(false);
        }
    }

    // ─── Column Definitions ──────────────────────────────────────────────────

    const pendingColumns: ColumnDef<PendingUser, unknown>[] = useMemo(
        () => [
            {
                accessorKey: 'full_name',
                header: '이름',
                cell: ({ row }) => <span className="font-medium">{row.original.full_name}</span>,
            },
            {
                accessorKey: 'email',
                header: '이메일',
            },
            {
                accessorKey: 'created_at',
                header: '가입일',
                cell: ({ row }) => formatDate(row.original.created_at),
            },
            {
                id: 'actions',
                header: '액션',
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="default"
                            onClick={() => openApproveDialog(row.original)}
                        >
                            승인
                        </Button>
                        <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => openRejectDialog(row.original)}
                        >
                            거부
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const activeColumns: ColumnDef<ActiveUser, unknown>[] = useMemo(
        () => [
            {
                accessorKey: 'full_name',
                header: '이름',
                cell: ({ row }) => <span className="font-medium">{row.original.full_name}</span>,
            },
            {
                accessorKey: 'email',
                header: '이메일',
            },
            {
                accessorKey: 'role',
                header: '역할',
                cell: ({ row }) => {
                    const role = row.original.role;
                    return <Badge variant="secondary">{ROLE_LABELS[role] || role}</Badge>;
                },
            },
            {
                accessorKey: 'created_at',
                header: '가입일',
                cell: ({ row }) => formatDate(row.original.created_at),
            },
        ],
        [],
    );

    // ─── Render ──────────────────────────────────────────────────────────────

    return (
        <div className="space-y-8">
            {/* Pending Users Section */}
            <section>
                <div className="mb-4 flex items-center gap-2">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-lg font-semibold">승인 대기 사용자</h2>
                    {pendingUsers.length > 0 && (
                        <Badge variant="destructive" className="ml-1">
                            {pendingUsers.length}
                        </Badge>
                    )}
                </div>
                <DataTable
                    columns={pendingColumns}
                    data={pendingUsers}
                    loading={loading}
                    searchKey="full_name"
                    searchPlaceholder="이름으로 검색..."
                    emptyMessage="승인 대기 중인 사용자가 없습니다"
                    emptyDescription="새로운 가입 요청이 들어오면 여기에 표시됩니다"
                    pageSize={20}
                />
            </section>

            {/* Active Users Section */}
            <section>
                <div className="mb-4 flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-lg font-semibold">활성 사용자</h2>
                    {activeUsers.length > 0 && (
                        <Badge variant="secondary" className="ml-1">
                            {activeUsers.length}
                        </Badge>
                    )}
                </div>
                <DataTable
                    columns={activeColumns}
                    data={activeUsers}
                    loading={loading}
                    searchKey="full_name"
                    searchPlaceholder="이름으로 검색..."
                    emptyMessage="활성 사용자가 없습니다"
                    pageSize={20}
                />
            </section>

            {/* ─── Approve Dialog (with role selection) ────────────────────── */}
            <Dialog
                open={!!approveTarget}
                onOpenChange={(open) => {
                    if (!open) setApproveTarget(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>사용자 승인</DialogTitle>
                        <DialogDescription>
                            {approveTarget
                                ? `${approveTarget.full_name}(${approveTarget.email})님을 승인하시겠습니까?`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="approve-role">배정 역할</Label>
                            <Select
                                value={approveRole}
                                onValueChange={(v) => setApproveRole(v as UserRole)}
                            >
                                <SelectTrigger id="approve-role">
                                    <SelectValue placeholder="역할 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {ASSIGNABLE_ROLES.map((r) => (
                                        <SelectItem key={r} value={r}>
                                            {ROLE_LABELS[r]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setApproveTarget(null)}
                            disabled={approveLoading}
                        >
                            취소
                        </Button>
                        <LoadingButton onClick={handleApproveConfirm} loading={approveLoading}>
                            승인
                        </LoadingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ─── Reject Dialog (with reason textarea) ───────────────────── */}
            <Dialog
                open={!!rejectTarget}
                onOpenChange={(open) => {
                    if (!open) setRejectTarget(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>가입 거부</DialogTitle>
                        <DialogDescription>
                            {rejectTarget
                                ? `${rejectTarget.full_name}(${rejectTarget.email})님의 가입을 거부합니다.`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="reject-reason">거부 사유</Label>
                            <textarea
                                id="reject-reason"
                                className={cn(
                                    'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
                                    'ring-offset-background placeholder:text-muted-foreground',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                                    'disabled:cursor-not-allowed disabled:opacity-50',
                                )}
                                placeholder="거부 사유를 입력하세요..."
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                disabled={rejectLoading}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setRejectTarget(null)}
                            disabled={rejectLoading}
                        >
                            취소
                        </Button>
                        <LoadingButton
                            variant="destructive"
                            onClick={handleRejectConfirm}
                            loading={rejectLoading}
                            disabled={!rejectReason.trim()}
                        >
                            거부
                        </LoadingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
