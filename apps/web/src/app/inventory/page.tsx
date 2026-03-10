'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { Input } from '@solto/ui/components/ui/input';
import { Button } from '@solto/ui/components/ui/button';
import { Badge } from '@solto/ui/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@solto/ui/components/ui/dialog';
import { Label } from '@solto/ui/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui/components/ui/select';
import { DataTable } from '@/components/data-table';
import { createClient } from '@solto/supabase/client';
import { toast } from 'sonner';
import { Package, Plus, Search, AlertTriangle } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import type { ColumnDef } from '@tanstack/react-table';

interface SampleInventory {
    id: string;
    product_id: string;
    color_id: string;
    factory_id: string | null;
    season_id: string;
    remaining_meters: number;
    min_threshold: number;
    product_name?: string;
    color_name?: string;
    factory_name?: string;
    season_code?: string;
}

export default function InventoryPage() {
    const [items, setItems] = useState<SampleInventory[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [form, setForm] = useState({
        product_id: '',
        color_id: '',
        factory_id: '',
        season_id: '',
        meters: '',
        min_threshold: '10',
    });
    const supabase = createClient();

    const load = useCallback(async () => {
        setLoading(true);
        const { data } = await supabase
            .from('sample_inventory')
            .select(
                '*, products(canonical_name), colors(canonical_name), factories(name), seasons(code)',
            )
            .order('remaining_meters', { ascending: true });
        const rows = (data || []).map((r: Record<string, unknown>) => ({
            ...r,
            product_name: (r.products as { canonical_name: string } | null)?.canonical_name || '-',
            color_name: (r.colors as { canonical_name: string } | null)?.canonical_name || '-',
            factory_name: (r.factories as { name: string } | null)?.name || '-',
            season_code: (r.seasons as { code: string } | null)?.code || '-',
        })) as unknown as SampleInventory[];
        setItems(
            search
                ? rows.filter(
                      (r) => r.product_name?.includes(search) || r.color_name?.includes(search),
                  )
                : rows,
        );
        setLoading(false);
    }, [supabase, search]);

    useEffect(() => {
        load();
    }, [load]);

    const handleAdd = async () => {
        const { error } = await supabase.from('sample_inventory').insert({
            product_id: form.product_id || null,
            color_id: form.color_id || null,
            factory_id: form.factory_id || null,
            season_id: form.season_id || null,
            remaining_meters: Number(form.meters) || 0,
            min_threshold: Number(form.min_threshold) || 10,
        });
        if (error) {
            toast.error('등록 실패');
            return;
        }
        toast('재고 등록 완료');
        setShowAdd(false);
        load();
    };

    const lowStockCount = items.filter((i) => i.remaining_meters <= i.min_threshold).length;

    const columns: ColumnDef<SampleInventory>[] = [
        { accessorKey: 'product_name', header: '제품' },
        { accessorKey: 'color_name', header: '칼라' },
        { accessorKey: 'factory_name', header: '공장' },
        { accessorKey: 'season_code', header: '시즌' },
        {
            accessorKey: 'remaining_meters',
            header: '잔여(m)',
            cell: ({ row }) => {
                const v = row.original.remaining_meters;
                const low = v <= row.original.min_threshold;
                return (
                    <span className={low ? 'text-red-600 font-medium' : ''}>{formatNumber(v)}</span>
                );
            },
        },
        { accessorKey: 'min_threshold', header: '최소 임계값' },
        {
            id: 'status',
            header: '상태',
            cell: ({ row }) => {
                const low = row.original.remaining_meters <= row.original.min_threshold;
                return low ? (
                    <Badge variant="destructive">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        부족
                    </Badge>
                ) : (
                    <Badge variant="secondary">정상</Badge>
                );
            },
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    샘플 재고 현황
                </h1>
                <Button size="sm" onClick={() => setShowAdd(true)}>
                    <Plus className="h-4 w-4 mr-1" />
                    입고 등록
                </Button>
            </div>
            {lowStockCount > 0 && (
                <Card className="border-red-200 bg-red-50">
                    <CardContent className="py-3 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                        <span className="text-sm text-red-700">
                            재고 부족 항목: {lowStockCount}건
                        </span>
                    </CardContent>
                </Card>
            )}
            <Card>
                <CardHeader>
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="제품/칼라 검색..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={items}
                        emptyMessage={loading ? '로딩 중...' : '재고 데이터가 없습니다'}
                    />
                </CardContent>
            </Card>
            <Dialog open={showAdd} onOpenChange={setShowAdd}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>샘플 재고 입고</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <Label>수량 (m)</Label>
                            <Input
                                type="number"
                                value={form.meters}
                                onChange={(e) => setForm((f) => ({ ...f, meters: e.target.value }))}
                            />
                        </div>
                        <div>
                            <Label>최소 임계값</Label>
                            <Input
                                type="number"
                                value={form.min_threshold}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, min_threshold: e.target.value }))
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleAdd}>등록</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
