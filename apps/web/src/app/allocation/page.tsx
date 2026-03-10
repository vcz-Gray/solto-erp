'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { Button } from '@solto/ui/components/ui/button';
import { Badge } from '@solto/ui/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui/components/ui/select';
import { DataTable } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { createClient } from '@solto/supabase/client';
import { toast } from 'sonner';
import { Factory, Wand2, Check } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface UnallocatedLine {
    id: string;
    po_number: string;
    product_name: string;
    color_name: string;
    quantity: number;
    brand: string;
    supplier_requested_etd: string | null;
    recommended_factory?: string;
    recommendation_reason?: string;
    confidence?: number;
    selected_factory?: string;
}

export default function AllocationPage() {
    const [lines, setLines] = useState<UnallocatedLine[]>([]);
    const [factories, setFactories] = useState<Array<{ id: string; name: string }>>([]);
    const [loading, setLoading] = useState(true);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const supabase = createClient();

    const load = useCallback(async () => {
        setLoading(true);
        const [{ data: olData }, { data: factoryData }] = await Promise.all([
            supabase
                .from('order_lines')
                .select(
                    'id, po_number, quantity, brand, supplier_requested_etd, products(canonical_name), colors(canonical_name)',
                )
                .is('factory_id', null)
                .is('deleted_at', null)
                .in('status', ['PENDING', 'PRODUCING'])
                .gt('open_quantity', 0)
                .order('supplier_requested_etd', { ascending: true }),
            supabase.from('factories').select('id, name').eq('is_active', true).order('name'),
        ]);
        setFactories((factoryData || []) as Array<{ id: string; name: string }>);
        setLines(
            (olData || []).map((r: Record<string, unknown>) => ({
                id: r.id as string,
                po_number: (r.po_number as string) || '-',
                product_name:
                    (r.products as { canonical_name: string } | null)?.canonical_name || '-',
                color_name: (r.colors as { canonical_name: string } | null)?.canonical_name || '-',
                quantity: Number(r.quantity) || 0,
                brand: (r.brand as string) || '-',
                supplier_requested_etd: r.supplier_requested_etd as string | null,
            })),
        );
        setLoading(false);
    }, [supabase]);

    useEffect(() => {
        load();
    }, [load]);

    const autoAllocate = () => {
        setLines((prev) =>
            prev.map((line) => {
                const qty = line.quantity;
                const days = line.supplier_requested_etd
                    ? Math.max(
                          0,
                          Math.floor(
                              (new Date(line.supplier_requested_etd).getTime() - Date.now()) /
                                  86400000,
                          ),
                      )
                    : 30;
                let factory = 'YUSUNG';
                let reason = '기본 배분';
                let confidence = 60;
                if (qty > 5000) {
                    factory = 'VIETNAM';
                    reason = '대량(>5,000)';
                    confidence = 80;
                } else if (days < 14) {
                    factory = 'YUSUNG';
                    reason = '긴급(납기 <14일)';
                    confidence = 70;
                }
                const match = factories.find((f) => f.name.includes(factory) || f.name === factory);
                return {
                    ...line,
                    recommended_factory: match?.id || '',
                    recommendation_reason: reason,
                    confidence,
                    selected_factory: match?.id || '',
                };
            }),
        );
        toast('자동 배분 제안 완료');
    };

    const setFactory = (lineId: string, factoryId: string) => {
        setLines((prev) =>
            prev.map((l) => (l.id === lineId ? { ...l, selected_factory: factoryId } : l)),
        );
    };

    const confirmAllocations = async () => {
        setConfirming(true);
        const toAllocate = lines.filter((l) => l.selected_factory);
        let success = 0;
        for (const line of toAllocate) {
            const { error } = await supabase
                .from('order_lines')
                .update({ factory_id: line.selected_factory })
                .eq('id', line.id);
            if (!error) success++;
        }
        toast(`${success}건 배분 완료`);
        setConfirming(false);
        setConfirmOpen(false);
        load();
    };

    const allocatedCount = lines.filter((l) => l.selected_factory).length;

    const columns: ColumnDef<UnallocatedLine>[] = [
        { accessorKey: 'po_number', header: 'PO' },
        { accessorKey: 'product_name', header: '제품' },
        { accessorKey: 'color_name', header: '칼라' },
        { accessorKey: 'quantity', header: '수량' },
        { accessorKey: 'brand', header: '브랜드' },
        { accessorKey: 'supplier_requested_etd', header: '납기' },
        {
            accessorKey: 'recommendation_reason',
            header: '추천 사유',
            cell: ({ row }) =>
                row.original.recommendation_reason ? (
                    <div className="flex items-center gap-1">
                        <span className="text-xs">{row.original.recommendation_reason}</span>
                        {row.original.confidence && (
                            <Badge variant="outline" className="text-[10px]">
                                {row.original.confidence}%
                            </Badge>
                        )}
                    </div>
                ) : (
                    '-'
                ),
        },
        {
            id: 'factory',
            header: '배분 공장',
            cell: ({ row }) => (
                <Select
                    value={row.original.selected_factory || ''}
                    onValueChange={(v) => setFactory(row.original.id, v)}
                >
                    <SelectTrigger className="w-[140px] h-8">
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
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold flex items-center gap-2">
                    <Factory className="h-5 w-5" />
                    공장 오더 배분
                </h1>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={autoAllocate}>
                        <Wand2 className="h-4 w-4 mr-1" />
                        자동 배분
                    </Button>
                    <Button onClick={() => setConfirmOpen(true)} disabled={allocatedCount === 0}>
                        <Check className="h-4 w-4 mr-1" />
                        {allocatedCount}건 확정
                    </Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">미배분 오더 ({lines.length}건)</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={lines}
                        emptyMessage={loading ? '로딩 중...' : '미배분 오더가 없습니다'}
                    />
                </CardContent>
            </Card>
            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="배분 확정"
                description={`${allocatedCount}건의 오더를 선택한 공장에 배분하시겠습니까?`}
                confirmText="확정"
                loading={confirming}
                onConfirm={confirmAllocations}
            />
        </div>
    );
}
