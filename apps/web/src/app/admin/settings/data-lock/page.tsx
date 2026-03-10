'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import { Badge, Button } from '@solto/ui';
import { Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import type { Season } from '@solto/shared';

export default function DataLockPage() {
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [loading, setLoading] = useState(true);
    const [lockTarget, setLockTarget] = useState<Season | null>(null);
    const [unlockTarget, setUnlockTarget] = useState<Season | null>(null);

    const fetchSeasons = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('seasons')
            .select('*')
            .order('year', { ascending: false })
            .order('code', { ascending: true });
        setSeasons((data ?? []) as unknown as Season[]);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchSeasons();
    }, [fetchSeasons]);

    async function handleLock() {
        if (!lockTarget) return;
        const supabase = createClient();
        const { error } = await supabase
            .from('seasons')
            .update({ status: 'CLOSED' })
            .eq('id', lockTarget.id);
        if (error) {
            toast.error('잠금 처리 실패: ' + error.message);
        } else {
            toast.success(`${lockTarget.code} 시즌이 잠금 처리되었습니다`);
            fetchSeasons();
        }
        setLockTarget(null);
    }

    async function handleUnlock() {
        if (!unlockTarget) return;
        const supabase = createClient();
        const { error } = await supabase
            .from('seasons')
            .update({ status: 'ACTIVE' })
            .eq('id', unlockTarget.id);
        if (error) {
            toast.error('잠금 해제 실패: ' + error.message);
        } else {
            toast.success(`${unlockTarget.code} 시즌이 잠금 해제되었습니다`);
            fetchSeasons();
        }
        setUnlockTarget(null);
    }

    const columns: ColumnDef<Season, unknown>[] = [
        { accessorKey: 'code', header: '시즌 코드' },
        {
            accessorKey: 'brand',
            header: '브랜드',
            cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
        },
        { accessorKey: 'year', header: '연도' },
        { accessorKey: 'season_type', header: '시즌 유형' },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => {
                const locked = row.original.status === 'CLOSED';
                return (
                    <Badge variant={locked ? 'destructive' : 'default'}>
                        {locked ? '잠금' : '활성'}
                    </Badge>
                );
            },
        },
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => {
                const s = row.original;
                const locked = s.status === 'CLOSED';
                return locked ? (
                    <Button variant="ghost" size="sm" onClick={() => setUnlockTarget(s)}>
                        <Unlock className="mr-1 size-3.5" /> 잠금 해제
                    </Button>
                ) : (
                    <Button variant="ghost" size="sm" onClick={() => setLockTarget(s)}>
                        <Lock className="mr-1 size-3.5" /> 잠금
                    </Button>
                );
            },
        },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Lock className="size-5 text-muted-foreground" />
                <h1 className="text-lg font-semibold">데이터 잠금/해제</h1>
            </div>
            <p className="text-sm text-muted-foreground">
                시즌별 데이터를 잠금 처리하여 월말 마감 등의 상황에서 수정을 방지합니다.
            </p>
            <DataTable
                columns={columns}
                data={seasons}
                searchKey="code"
                searchPlaceholder="시즌 코드 검색..."
                loading={loading}
                pageSize={20}
                emptyMessage="시즌이 없습니다"
            />
            <ConfirmDialog
                open={!!lockTarget}
                onOpenChange={(v) => {
                    if (!v) setLockTarget(null);
                }}
                title="데이터 잠금"
                description={`"${lockTarget?.code}" 시즌을 잠금 처리하시겠습니까? 잠금 후 해당 시즌의 오더 데이터를 수정할 수 없습니다.`}
                variant="destructive"
                confirmText="잠금"
                onConfirm={handleLock}
            />
            <ConfirmDialog
                open={!!unlockTarget}
                onOpenChange={(v) => {
                    if (!v) setUnlockTarget(null);
                }}
                title="데이터 잠금 해제"
                description={`"${unlockTarget?.code}" 시즌의 잠금을 해제하시겠습니까?`}
                confirmText="잠금 해제"
                onConfirm={handleUnlock}
            />
        </div>
    );
}
