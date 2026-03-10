'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Progress,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import { Factory, Loader2 } from 'lucide-react';

interface UnallocatedLine {
    id: string;
    po_number: string | null;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    brand: string;
}

interface FactoryLoad {
    id: string;
    name: string;
    monthly_capacity: number;
    current_allocated: number;
    load_pct: number;
}

export default function ManualAllocationPage() {
    const [lines, setLines] = useState<UnallocatedLine[]>([]);
    const [factories, setFactories] = useState<FactoryLoad[]>([]);
    const [assignments, setAssignments] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const supabase = createClient();
        Promise.all([
            supabase
                .from('order_lines')
                .select(
                    'id, po_number, quantity, brand, products(canonical_name), colors(canonical_name)',
                )
                .is('factory_id', null)
                .is('deleted_at', null)
                .in('status', ['PENDING', 'PRODUCING'])
                .limit(50),
            supabase.from('factories').select('id, name, monthly_capacity').eq('is_active', true),
        ]).then(([linesRes, factoriesRes]) => {
            setLines(
                (linesRes.data || []).map((r) => {
                    const row = r as Record<string, unknown>;
                    return {
                        id: row.id as string,
                        po_number: row.po_number as string | null,
                        product_name:
                            (row.products as { canonical_name: string } | null)?.canonical_name ||
                            null,
                        color_name:
                            (row.colors as { canonical_name: string } | null)?.canonical_name ||
                            null,
                        quantity: row.quantity as number,
                        brand: row.brand as string,
                    };
                }),
            );
            setFactories(
                (factoriesRes.data || []).map((f) => ({
                    id: f.id,
                    name: f.name,
                    monthly_capacity: f.monthly_capacity || 50000,
                    current_allocated: 0,
                    load_pct: 0,
                })),
            );
            setLoading(false);
        });
    }, []);

    const handleSave = async () => {
        const entries = Object.entries(assignments).filter(([, v]) => v);
        if (entries.length === 0) {
            toast.error('배분할 라인을 선택하세요');
            return;
        }
        setSaving(true);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        for (const [lineId, factoryId] of entries) {
            await supabase
                .from('order_lines')
                .update({ factory_id: factoryId, updated_by: user?.id })
                .eq('id', lineId);
            await supabase
                .from('factory_allocations')
                .insert({
                    order_line_id: lineId,
                    factory_id: factoryId,
                    allocated_by: user?.id,
                    allocation_method: 'MANUAL',
                });
        }
        toast.success(`${entries.length}건 배분 완료`);
        setSaving(false);
        setAssignments({});
        setLines((prev) => prev.filter((l) => !assignments[l.id]));
    };

    const columns: ColumnDef<UnallocatedLine, unknown>[] = [
        {
            accessorKey: 'po_number',
            header: 'PO',
            cell: ({ row }) => row.original.po_number || '-',
        },
        {
            accessorKey: 'product_name',
            header: '제품',
            cell: ({ row }) => (
                <span className="font-medium">{row.original.product_name || '-'}</span>
            ),
        },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'quantity',
            header: '수량',
            cell: ({ row }) => (
                <span className="text-right block">{row.original.quantity.toLocaleString()}</span>
            ),
        },
        {
            accessorKey: 'brand',
            header: '브랜드',
            cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
        },
        {
            id: 'factory',
            header: '공장 배분',
            cell: ({ row }) => (
                <Select
                    value={assignments[row.original.id] || ''}
                    onValueChange={(v) => setAssignments((p) => ({ ...p, [row.original.id]: v }))}
                >
                    <SelectTrigger className="h-8 text-xs w-32">
                        <SelectValue placeholder="공장 선택" />
                    </SelectTrigger>
                    <SelectContent>
                        {factories.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                                {f.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            ),
        },
    ];

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">수동 배분</h1>
                <Button
                    onClick={handleSave}
                    disabled={saving || Object.keys(assignments).length === 0}
                >
                    {saving ? (
                        <>
                            <Loader2 className="size-4 mr-2 animate-spin" />
                            저장 중...
                        </>
                    ) : (
                        `${Object.values(assignments).filter(Boolean).length}건 배분 확정`
                    )}
                </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {factories.map((f) => (
                    <Card key={f.id}>
                        <CardContent className="pt-4 space-y-2">
                            <div className="flex items-center gap-2">
                                <Factory className="size-4 text-primary" />
                                <span className="text-sm font-medium">{f.name}</span>
                            </div>
                            <Progress value={f.load_pct} className="h-2" />
                            <p className="text-xs text-muted-foreground">
                                {f.current_allocated.toLocaleString()} /{' '}
                                {f.monthly_capacity.toLocaleString()} ({f.load_pct}%)
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">
                        미배분 오더 라인 <Badge className="ml-2">{lines.length}건</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={lines}
                        loading={loading}
                        emptyMessage="미배분 오더가 없습니다"
                    />
                </CardContent>
            </Card>
        </div>
    );
}
