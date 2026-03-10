'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import { Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@solto/ui';
import { Activity } from 'lucide-react';
import { DataTable } from '@/components/data-table';

interface ActivityLog {
    id: string;
    user_id: string;
    user_name: string;
    action: string;
    resource: string;
    details: string | null;
    ip_address: string | null;
    created_at: string;
}

const ACTION_TYPES = ['LOGIN', 'LOGOUT', 'PAGE_VIEW', 'CREATE', 'UPDATE', 'DELETE'] as const;

const actionBadgeVariant: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
    LOGIN: 'default',
    LOGOUT: 'secondary',
    PAGE_VIEW: 'outline',
    CREATE: 'default',
    UPDATE: 'secondary',
    DELETE: 'destructive',
};

export default function ActivityLogsPage() {
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionFilter, setActionFilter] = useState<string>('ALL');

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('user_activity_logs')
            .select(
                'id, user_id, action, resource, details, ip_address, created_at, user_profiles(full_name)',
            )
            .order('created_at', { ascending: false })
            .limit(500);

        if (actionFilter !== 'ALL') {
            query = query.eq('action', actionFilter);
        }

        const { data } = await query;
        const mapped: ActivityLog[] = (data ?? []).map((row: Record<string, unknown>) => {
            const profile = row.user_profiles as Record<string, unknown> | null;
            return {
                id: row.id as string,
                user_id: row.user_id as string,
                user_name: (profile?.full_name as string) ?? '알 수 없음',
                action: row.action as string,
                resource: row.resource as string,
                details: row.details as string | null,
                ip_address: row.ip_address as string | null,
                created_at: row.created_at as string,
            };
        });
        setLogs(mapped);
        setLoading(false);
    }, [actionFilter]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const columns: ColumnDef<ActivityLog, unknown>[] = [
        {
            accessorKey: 'created_at',
            header: '시간',
            cell: ({ row }) => new Date(row.original.created_at).toLocaleString('ko-KR'),
        },
        { accessorKey: 'user_name', header: '사용자' },
        {
            accessorKey: 'action',
            header: '액션',
            cell: ({ row }) => (
                <Badge variant={actionBadgeVariant[row.original.action] ?? 'outline'}>
                    {row.original.action}
                </Badge>
            ),
        },
        { accessorKey: 'resource', header: '리소스' },
        {
            accessorKey: 'details',
            header: '상세',
            cell: ({ row }) => (
                <span className="max-w-[200px] truncate block text-xs text-muted-foreground">
                    {row.original.details ?? '-'}
                </span>
            ),
        },
        {
            accessorKey: 'ip_address',
            header: 'IP',
            cell: ({ row }) => (
                <span className="font-mono text-xs">{row.original.ip_address ?? '-'}</span>
            ),
        },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Activity className="size-5 text-muted-foreground" />
                <h1 className="text-lg font-semibold">사용자 활동 로그</h1>
            </div>
            <div className="flex items-center gap-2">
                <Select value={actionFilter} onValueChange={setActionFilter}>
                    <SelectTrigger className="w-[150px] h-8">
                        <SelectValue placeholder="액션 필터" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 액션</SelectItem>
                        {ACTION_TYPES.map((a) => (
                            <SelectItem key={a} value={a}>
                                {a}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <DataTable
                columns={columns}
                data={logs}
                searchKey="user_name"
                searchPlaceholder="사용자 검색..."
                loading={loading}
                pageSize={50}
                emptyMessage="활동 로그가 없습니다"
            />
        </div>
    );
}
