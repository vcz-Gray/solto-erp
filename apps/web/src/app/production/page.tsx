'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { Badge } from '@solto/ui/components/ui/badge';
import { Button } from '@solto/ui/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@solto/ui/components/ui/tabs';
import { DataTable } from '@/components/data-table';
import {
    getProcessStages,
    getProductionTrackings,
    moveProductionStage,
} from '@/actions/production';
import { toast } from 'sonner';
import { LayoutGrid, Table2, ArrowRight, Factory } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface Stage {
    id: string;
    stage_name: string;
    stage_order: number;
}
interface Tracking {
    id: string;
    order_line_id: string;
    factory_id: string;
    batch_number: number;
    batch_qty: number;
    current_stage_id: string;
    expected_completion_date: string | null;
    stage_started_at: string;
    notes: string | null;
    order_lines?: {
        po_number: string;
        supplier_name: string;
        brand: string;
        products?: { canonical_name: string };
        colors?: { canonical_name: string };
    };
    factories?: { name: string };
    process_stage_masters?: { stage_name: string; stage_order: number };
}

const STAGE_COLORS = [
    'bg-blue-100',
    'bg-yellow-100',
    'bg-orange-100',
    'bg-purple-100',
    'bg-green-100',
];

export default function ProductionPage() {
    const [stages, setStages] = useState<Stage[]>([]);
    const [trackings, setTrackings] = useState<Tracking[]>([]);
    const [view, setView] = useState<'kanban' | 'table'>('kanban');
    const [factoryFilter, setFactoryFilter] = useState('all');

    const load = useCallback(async () => {
        const [s, t] = await Promise.all([getProcessStages(), getProductionTrackings()]);
        setStages(s as unknown as Stage[]);
        setTrackings(t as unknown as Tracking[]);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const filtered =
        factoryFilter === 'all'
            ? trackings
            : trackings.filter((t) => t.factory_id === factoryFilter);
    const factories = [
        ...new Map(
            trackings
                .filter((t) => t.factory_id)
                .map((t) => [t.factory_id, t.factories?.name || '-']),
        ).entries(),
    ];

    const handleMoveStage = async (trackingId: string, newStageId: string) => {
        const result = await moveProductionStage(trackingId, newStageId);
        if (result.success) {
            toast('공정 단계 이동 완료');
            load();
        } else toast.error(result.message || '이동 실패');
    };

    const columns: ColumnDef<Tracking>[] = [
        {
            accessorKey: 'order_lines.po_number',
            header: 'PO',
            cell: ({ row }) => row.original.order_lines?.po_number || '-',
        },
        {
            accessorKey: 'product',
            header: '제품',
            cell: ({ row }) => row.original.order_lines?.products?.canonical_name || '-',
        },
        {
            accessorKey: 'color',
            header: '칼라',
            cell: ({ row }) => row.original.order_lines?.colors?.canonical_name || '-',
        },
        {
            accessorKey: 'batch_number',
            header: '차수',
            cell: ({ row }) => `${row.original.batch_number}차`,
        },
        { accessorKey: 'batch_qty', header: '수량' },
        {
            accessorKey: 'factory',
            header: '공장',
            cell: ({ row }) => row.original.factories?.name || '-',
        },
        {
            accessorKey: 'stage',
            header: '현재 공정',
            cell: ({ row }) => (
                <Badge variant="outline">
                    {row.original.process_stage_masters?.stage_name || '-'}
                </Badge>
            ),
        },
        { accessorKey: 'expected_completion_date', header: '예상 완료일' },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => {
                const t = row.original;
                const currentIdx = stages.findIndex((s) => s.id === t.current_stage_id);
                const nextStage = stages[currentIdx + 1];
                return nextStage ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleMoveStage(t.id, nextStage.id)}
                    >
                        <ArrowRight className="h-3 w-3 mr-1" />
                        {nextStage.stage_name}
                    </Button>
                ) : (
                    <Badge variant="secondary">완료</Badge>
                );
            },
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold flex items-center gap-2">
                    <Factory className="h-5 w-5" />
                    공정 현황
                </h1>
                <div className="flex gap-2">
                    <Select value={factoryFilter} onValueChange={setFactoryFilter}>
                        <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder="공장" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">전체 공장</SelectItem>
                            {factories.map(([id, name]) => (
                                <SelectItem key={id} value={id}>
                                    {name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button
                        variant={view === 'kanban' ? 'default' : 'outline'}
                        size="icon"
                        onClick={() => setView('kanban')}
                    >
                        <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button
                        variant={view === 'table' ? 'default' : 'outline'}
                        size="icon"
                        onClick={() => setView('table')}
                    >
                        <Table2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {view === 'kanban' ? (
                <div className="flex gap-3 overflow-x-auto pb-4">
                    {stages.map((stage, idx) => {
                        const items = filtered.filter((t) => t.current_stage_id === stage.id);
                        return (
                            <div
                                key={stage.id}
                                className={`min-w-[250px] rounded-lg p-3 ${STAGE_COLORS[idx % STAGE_COLORS.length]}`}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="font-medium text-sm">{stage.stage_name}</h3>
                                    <Badge variant="secondary" className="text-xs">
                                        {items.length}
                                    </Badge>
                                </div>
                                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                                    {items.map((t) => (
                                        <Card
                                            key={t.id}
                                            className="cursor-pointer hover:shadow-md transition-shadow"
                                        >
                                            <CardContent className="p-3 space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span className="font-medium">
                                                        {t.order_lines?.po_number || '-'}
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px]"
                                                    >
                                                        {t.batch_number}차
                                                    </Badge>
                                                </div>
                                                <p className="text-xs truncate">
                                                    {t.order_lines?.products?.canonical_name || '-'}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {t.order_lines?.colors?.canonical_name || '-'}
                                                </p>
                                                <div className="flex justify-between text-xs text-muted-foreground">
                                                    <span>{t.batch_qty}야드</span>
                                                    <span>{t.factories?.name || '-'}</span>
                                                </div>
                                                {stages[idx + 1] && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="w-full h-6 text-xs mt-1"
                                                        onClick={() =>
                                                            handleMoveStage(
                                                                t.id,
                                                                stages[idx + 1]!.id,
                                                            )
                                                        }
                                                    >
                                                        → {stages[idx + 1]!.stage_name}
                                                    </Button>
                                                )}
                                            </CardContent>
                                        </Card>
                                    ))}
                                    {items.length === 0 && (
                                        <p className="text-xs text-muted-foreground text-center py-4">
                                            없음
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">공정 추적 목록</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <DataTable columns={columns} data={filtered} />
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
