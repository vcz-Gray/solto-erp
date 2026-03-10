'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { Button } from '@solto/ui/components/ui/button';
import { Badge } from '@solto/ui/components/ui/badge';

function Switch({
    checked,
    onCheckedChange,
}: {
    checked: boolean;
    onCheckedChange: (v: boolean) => void;
}) {
    return (
        <button
            role="switch"
            aria-checked={checked}
            onClick={() => onCheckedChange(!checked)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${checked ? 'bg-primary' : 'bg-muted'}`}
        >
            <span
                className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`}
            />
        </button>
    );
}
import { DataTable } from '@/components/data-table';
import { toast } from 'sonner';
import { Clock, Play, RefreshCw } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface SchedulerJob {
    id: string;
    name: string;
    description: string;
    cron: string;
    edge_function: string;
    is_active: boolean;
    last_run: string | null;
    last_status: 'SUCCESS' | 'FAILED' | null;
    next_run: string | null;
}

const SCHEDULER_JOBS: SchedulerJob[] = [
    {
        id: '1',
        name: 'PO 이메일 수집',
        description: 'Gmail에서 PO 이메일 자동 수집',
        cron: '*/5 * * * *',
        edge_function: 'po-email-collector',
        is_active: true,
        last_run: null,
        last_status: null,
        next_run: null,
    },
    {
        id: '2',
        name: '데일리 리포트',
        description: '매일 오전 9시 리포트 자동 생성/발송',
        cron: '0 0 * * *',
        edge_function: 'daily-report-scheduler',
        is_active: true,
        last_run: null,
        last_status: null,
        next_run: null,
    },
    {
        id: '3',
        name: '이상 데이터 감지',
        description: '매시간 이상 데이터 스캔',
        cron: '0 * * * *',
        edge_function: 'anomaly-detector',
        is_active: true,
        last_run: null,
        last_status: null,
        next_run: null,
    },
    {
        id: '4',
        name: '이메일 수집',
        description: 'Gmail 이메일 자동 수집/분류',
        cron: '*/5 * * * *',
        edge_function: 'email-collector',
        is_active: false,
        last_run: null,
        last_status: null,
        next_run: null,
    },
    {
        id: '5',
        name: '캘린더 동기화',
        description: 'Google Calendar 양방향 동기화',
        cron: '*/15 * * * *',
        edge_function: 'calendar-sync',
        is_active: false,
        last_run: null,
        last_status: null,
        next_run: null,
    },
    {
        id: '6',
        name: '연체 감지',
        description: '물품대 연체 자동 감지 및 알림',
        cron: '0 9 * * *',
        edge_function: 'overdue-detector',
        is_active: true,
        last_run: null,
        last_status: null,
        next_run: null,
    },
];

export default function SchedulersPage() {
    const [jobs, setJobs] = useState(SCHEDULER_JOBS);
    const [running, setRunning] = useState<string | null>(null);

    const toggleJob = (id: string) => {
        setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, is_active: !j.is_active } : j)));
        toast('스케줄러 상태 변경됨');
    };

    const runManually = async (job: SchedulerJob) => {
        setRunning(job.id);
        try {
            const resp = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/${job.edge_function}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
                    },
                    body: JSON.stringify({}),
                },
            );
            const result = await resp.json();
            setJobs((prev) =>
                prev.map((j) =>
                    j.id === job.id
                        ? {
                              ...j,
                              last_run: new Date().toISOString(),
                              last_status: result.success ? 'SUCCESS' : 'FAILED',
                          }
                        : j,
                ),
            );
            result.success ? toast('실행 완료') : toast.error('실행 실패');
        } catch {
            toast.error('실행 오류');
        }
        setRunning(null);
    };

    const columns: ColumnDef<SchedulerJob>[] = [
        { accessorKey: 'name', header: '작업명' },
        {
            accessorKey: 'description',
            header: '설명',
            cell: ({ row }) => (
                <span className="text-sm text-muted-foreground">{row.original.description}</span>
            ),
        },
        {
            accessorKey: 'cron',
            header: 'Cron',
            cell: ({ row }) => (
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{row.original.cron}</code>
            ),
        },
        {
            accessorKey: 'is_active',
            header: '활성',
            cell: ({ row }) => (
                <Switch
                    checked={row.original.is_active}
                    onCheckedChange={() => toggleJob(row.original.id)}
                />
            ),
        },
        {
            accessorKey: 'last_status',
            header: '마지막 실행',
            cell: ({ row }) => {
                const s = row.original.last_status;
                if (!s) return <span className="text-xs text-muted-foreground">-</span>;
                return <Badge variant={s === 'SUCCESS' ? 'secondary' : 'destructive'}>{s}</Badge>;
            },
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <Button
                    variant="outline"
                    size="sm"
                    disabled={running === row.original.id}
                    onClick={() => runManually(row.original)}
                >
                    {running === row.original.id ? (
                        <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                        <Play className="h-3 w-3" />
                    )}
                    <span className="ml-1">실행</span>
                </Button>
            ),
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        스케줄러 관리
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable columns={columns} data={jobs} />
                </CardContent>
            </Card>
        </div>
    );
}
