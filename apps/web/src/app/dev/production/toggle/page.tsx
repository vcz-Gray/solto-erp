'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import { Card, CardContent, Badge, Button } from '@solto/ui';
import { LayoutGrid, Table2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';

interface ProductionItem {
    id: string;
    product_name: string;
    color_name: string;
    stage: string;
    batch_number: number;
    quantity: number;
    factory_name: string | null;
    updated_at: string;
}

const STAGES = ['원단생산', '전사', '검사', '포장', '출고'];

const columns: ColumnDef<ProductionItem>[] = [
    {
        accessorKey: 'product_name',
        header: '제품명',
        cell: ({ row }) => <span className="font-medium">{row.original.product_name}</span>,
    },
    {
        accessorKey: 'color_name',
        header: '칼라',
    },
    {
        accessorKey: 'stage',
        header: '공정',
        cell: ({ row }) => <Badge variant="outline">{row.original.stage}</Badge>,
    },
    {
        accessorKey: 'batch_number',
        header: '차수',
        cell: ({ row }) => <>{row.original.batch_number}차</>,
    },
    {
        accessorKey: 'quantity',
        header: '수량',
        cell: ({ row }) => (
            <span className="text-right block">{row.original.quantity?.toLocaleString()}</span>
        ),
    },
    {
        accessorKey: 'factory_name',
        header: '공장',
        cell: ({ row }) => <>{row.original.factory_name || '-'}</>,
    },
    {
        accessorKey: 'updated_at',
        header: '업데이트',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
                {new Date(row.original.updated_at).toLocaleDateString('ko-KR')}
            </span>
        ),
    },
];

export default function ProductionTogglePage() {
    const [items, setItems] = useState<ProductionItem[]>([]);
    const [view, setView] = useState<'kanban' | 'table'>('kanban');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('production_tracking')
            .select(
                'id, product_name, color_name, current_stage, batch_number, quantity, factory_id, updated_at, factories(name)',
            )
            .is('deleted_at', null)
            .order('updated_at', { ascending: false })
            .then(({ data }) => {
                setItems(
                    (data || []).map((r) => {
                        const row = r as Record<string, unknown>;
                        return {
                            id: row.id as string,
                            product_name: row.product_name as string,
                            color_name: row.color_name as string,
                            stage: row.current_stage as string,
                            batch_number: row.batch_number as number,
                            quantity: row.quantity as number,
                            factory_name: (row.factories as { name: string } | null)?.name || null,
                            updated_at: row.updated_at as string,
                        };
                    }),
                );
                setLoading(false);
            });
    }, []);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">공정 현황</h1>
                <div className="flex items-center gap-2">
                    <Button
                        variant={view === 'kanban' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setView('kanban')}
                    >
                        <LayoutGrid className="size-4 mr-1" />
                        칸반
                    </Button>
                    <Button
                        variant={view === 'table' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setView('table')}
                    >
                        <Table2 className="size-4 mr-1" />
                        테이블
                    </Button>
                </div>
            </div>

            {view === 'kanban' ? (
                <div className="grid grid-cols-5 gap-4">
                    {STAGES.map((stage) => {
                        const stageItems = items.filter((i) => i.stage === stage);
                        return (
                            <div key={stage} className="space-y-2">
                                <div className="flex items-center justify-between p-2 bg-muted rounded-lg">
                                    <span className="text-sm font-medium">{stage}</span>
                                    <Badge variant="secondary">{stageItems.length}</Badge>
                                </div>
                                <div className="space-y-2 min-h-[200px]">
                                    {stageItems.map((item) => (
                                        <Card
                                            key={item.id}
                                            className="cursor-pointer hover:shadow-md transition-shadow"
                                        >
                                            <CardContent className="p-3 space-y-1">
                                                <p className="text-sm font-medium">
                                                    {item.product_name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {item.color_name}
                                                </p>
                                                <div className="flex items-center gap-1">
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px]"
                                                    >
                                                        {item.batch_number}차
                                                    </Badge>
                                                    <span className="text-[10px] text-muted-foreground">
                                                        {item.quantity?.toLocaleString()}
                                                    </span>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <DataTable
                    columns={columns}
                    data={items}
                    loading={loading}
                    searchKey="product_name"
                    searchPlaceholder="제품명 검색..."
                    pageSize={20}
                />
            )}
        </div>
    );
}
