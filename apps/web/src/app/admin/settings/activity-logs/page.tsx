'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import { Activity } from 'lucide-react';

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

        const { data } = await supabase
            .from('user_activity_logs' as 'user_profiles')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(500);

        const rows = data as Record<string, unknown>[] | null;
        const mapped: ActivityLog[] = (rows ?? [])
            .map((row) => ({
                id: String(row.id ?? ''),
                user_id: String(row.user_id ?? ''),
                user_name: String(row.user_name ?? '알 수 없음'),
                action: String(row.action ?? ''),
                resource: String(row.resource ?? ''),
                details: (row.details as string | null) ?? null,
                ip_address: (row.ip_address as string | null) ?? null,
                created_at: String(row.created_at ?? ''),
            }))
            .filter((row) => actionFilter === 'ALL' || row.action === actionFilter);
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
        <div className="h-full overflow-hidden flex flex-col gap-4">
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
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={logs}
                    loading={loading}
                    emptyMessage="활동 로그가 없습니다"
                />
            </div>
        </div>
    );
}
