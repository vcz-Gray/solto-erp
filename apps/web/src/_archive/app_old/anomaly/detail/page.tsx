'use client';

import { useState, useEffect } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Badge,
    Button,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { formatDate } from '@/lib/format';

interface AnomalyLog {
    id: string;
    rule_type: string;
    severity: string;
    entity_type: string;
    entity_id: string;
    description: string;
    status: string;
    detected_at: string;
    resolved_at: string | null;
    resolved_by: string | null;
}

/** SPEC-10 Task 7.1: 이상 데이터 화면 재구축 */
export default function AnomalyDetailPage() {
    const [tab, setTab] = useState('pending');
    const [data, setData] = useState<AnomalyLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState<'resolve' | 'ignore'>('resolve');
    const [actionLoading, setActionLoading] = useState(false);
    const [ruleFilter, setRuleFilter] = useState('all');

    useEffect(() => {
        loadData();
    }, [tab, ruleFilter]);

    async function loadData() {
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('anomaly_logs')
            .select('*')
            .order('detected_at', { ascending: false })
            .limit(200);

        if (tab === 'pending') query = query.eq('status', 'PENDING');
        else query = query.in('status', ['RESOLVED', 'IGNORED']);

        if (ruleFilter !== 'all') query = query.eq('rule_type', ruleFilter);

        const { data: result } = await query;
        setData(
            (result || []).map((row) => {
                const r = row as Record<string, unknown>;
                return {
                    id: row.id,
                    rule_type: row.rule_type ?? '',
                    severity: row.severity ?? '',
                    entity_type: (r.entity_type as string) ?? '',
                    entity_id: (r.entity_id as string) ?? '',
                    description: (r.description as string) ?? '',
                    status: row.status ?? '',
                    detected_at: (r.detected_at as string) ?? row.created_at ?? '',
                    resolved_at: row.resolved_at ?? null,
                    resolved_by: row.resolved_by ?? null,
                };
            }),
        );
        setLoading(false);
    }

    async function handleAction() {
        if (!selectedId) return;
        setActionLoading(true);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        const status = confirmAction === 'resolve' ? 'RESOLVED' : 'IGNORED';

        await supabase
            .from('anomaly_logs')
            .update({ status, resolved_at: new Date().toISOString(), resolved_by: user?.id })
            .eq('id', selectedId);

        toast.success(confirmAction === 'resolve' ? '정상 확인 완료' : '무시 처리 완료');
        setConfirmOpen(false);
        setSelectedId(null);
        setActionLoading(false);
        loadData();
    }

    const severityColor = (s: string) => {
        if (s === 'HIGH') return 'destructive';
        if (s === 'MEDIUM') return 'default';
        return 'secondary';
    };

    const baseColumns: ColumnDef<AnomalyLog>[] = [
        {
            accessorKey: 'rule_type',
            header: '규칙',
            cell: ({ row }) => <Badge variant="outline">{row.original.rule_type}</Badge>,
        },
        {
            accessorKey: 'severity',
            header: '심각도',
            cell: ({ row }) => (
                <Badge
                    variant={
                        severityColor(row.original.severity) as
                            | 'default'
                            | 'secondary'
                            | 'destructive'
                    }
                >
                    {row.original.severity}
                </Badge>
            ),
        },
        {
            id: 'entity',
            header: '엔티티',
            cell: ({ row }) => (
                <span className="text-xs font-mono">
                    {row.original.entity_type}/{row.original.entity_id?.slice(0, 8)}
                </span>
            ),
        },
        {
            accessorKey: 'description',
            header: '설명',
            cell: ({ row }) => (
                <span className="max-w-xs truncate block">{row.original.description}</span>
            ),
        },
        {
            accessorKey: 'detected_at',
            header: '감지일',
            cell: ({ row }) => formatDate(row.original.detected_at),
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => (
                <Badge variant={row.original.status === 'PENDING' ? 'default' : 'secondary'}>
                    {row.original.status}
                </Badge>
            ),
        },
    ];

    const pendingColumns: ColumnDef<AnomalyLog>[] = [
        ...baseColumns,
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                            setSelectedId(row.original.id);
                            setConfirmAction('resolve');
                            setConfirmOpen(true);
                        }}
                    >
                        <CheckCircle className="h-4 w-4 text-green-600" />
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                            setSelectedId(row.original.id);
                            setConfirmAction('ignore');
                            setConfirmOpen(true);
                        }}
                    >
                        <XCircle className="h-4 w-4 text-muted-foreground" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <AlertTriangle className="h-6 w-6" />
                    이상 데이터 관리
                </h1>
                <Select value={ruleFilter} onValueChange={setRuleFilter}>
                    <SelectTrigger className="w-48">
                        <SelectValue placeholder="규칙 유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="QUANTITY_ANOMALY">수량 이상</SelectItem>
                        <SelectItem value="PRICE_ANOMALY">단가 이상</SelectItem>
                        <SelectItem value="DELIVERY_ANOMALY">납기 이상</SelectItem>
                        <SelectItem value="DUPLICATE_PO">중복 PO</SelectItem>
                        <SelectItem value="DESCRIPTION_MISMATCH">Description 미매칭</SelectItem>
                        <SelectItem value="STOCK_LOW">재고 부족</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="pending">미처리</TabsTrigger>
                    <TabsTrigger value="resolved">처리완료</TabsTrigger>
                </TabsList>
                <TabsContent value={tab}>
                    <div className="flex-1 min-h-0">
                        <VirtualDataTable
                            columns={tab === 'pending' ? pendingColumns : baseColumns}
                            data={data}
                            loading={loading}
                            emptyMessage="이상 데이터 없음"
                        />
                    </div>
                </TabsContent>
            </Tabs>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title={confirmAction === 'resolve' ? '정상 확인' : '무시 처리'}
                description={
                    confirmAction === 'resolve'
                        ? '이 이상 데이터를 정상으로 확인하시겠습니까?'
                        : '이 이상 데이터를 무시하시겠습니까?'
                }
                confirmText={confirmAction === 'resolve' ? '정상 확인' : '무시'}
                variant={confirmAction === 'ignore' ? 'destructive' : 'default'}
                onConfirm={handleAction}
                loading={actionLoading}
            />
        </div>
    );
}
