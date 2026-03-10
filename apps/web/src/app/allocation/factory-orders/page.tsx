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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Download, Send, Factory, FileSpreadsheet } from 'lucide-react';

interface FactoryOrderGroup {
    factory_id: string;
    factory_name: string;
    factory_type: string;
    lines: Array<{
        id: string;
        po_number: string | null;
        product_name: string | null;
        color_name: string | null;
        quantity: number;
        unit: string;
        delivery_date: string | null;
    }>;
    total_quantity: number;
}

export default function FactoryOrdersPage() {
    const [groups, setGroups] = useState<FactoryOrderGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedFactory, setSelectedFactory] = useState('ALL');

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('order_lines')
            .select(
                'id, po_number, quantity, unit, supplier_requested_etd, factory_id, products(canonical_name), colors(canonical_name), factories(name, factory_type)',
            )
            .not('factory_id', 'is', null)
            .is('deleted_at', null)
            .in('status', ['PENDING', 'PRODUCING'])
            .gt('open_quantity', 0)
            .order('factory_id')
            .then(({ data }) => {
                const map = new Map<string, FactoryOrderGroup>();
                (data || []).forEach((r) => {
                    const row = r as Record<string, unknown>;
                    const fid = row.factory_id as string;
                    const factory = row.factories as { name: string; factory_type: string } | null;
                    if (!map.has(fid)) {
                        map.set(fid, {
                            factory_id: fid,
                            factory_name: factory?.name || '-',
                            factory_type: factory?.factory_type || 'GENERAL',
                            lines: [],
                            total_quantity: 0,
                        });
                    }
                    const group = map.get(fid)!;
                    const qty = row.quantity as number;
                    group.lines.push({
                        id: row.id as string,
                        po_number: row.po_number as string | null,
                        product_name:
                            (row.products as { canonical_name: string } | null)?.canonical_name ||
                            null,
                        color_name:
                            (row.colors as { canonical_name: string } | null)?.canonical_name ||
                            null,
                        quantity: qty,
                        unit: (row.unit as string) || 'YD',
                        delivery_date: row.supplier_requested_etd as string | null,
                    });
                    group.total_quantity += qty;
                });
                setGroups(Array.from(map.values()));
                setLoading(false);
            });
    }, []);

    const handleExport = (group: FactoryOrderGroup) => {
        const csv = ['PO번호,제품명,칼라,수량,단위,납기'];
        group.lines.forEach((l) =>
            csv.push(
                `${l.po_number || ''},${l.product_name || ''},${l.color_name || ''},${l.quantity},${l.unit},${l.delivery_date || ''}`,
            ),
        );
        const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `factory_order_${group.factory_name}_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        toast.success(`${group.factory_name} 오더리스트 다운로드 완료`);
    };

    const handleSendEmail = (group: FactoryOrderGroup) => {
        toast.success(`${group.factory_name}에 오더리스트 이메일 발송 (준비 중)`);
    };

    const filtered =
        selectedFactory === 'ALL' ? groups : groups.filter((g) => g.factory_id === selectedFactory);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">공장별 오더리스트</h1>
                <Select value={selectedFactory} onValueChange={setSelectedFactory}>
                    <SelectTrigger className="w-48">
                        <SelectValue placeholder="공장 필터" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 공장</SelectItem>
                        {groups.map((g) => (
                            <SelectItem key={g.factory_id} value={g.factory_id}>
                                {g.factory_name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {filtered.map((group) => (
                <Card key={group.factory_id}>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-sm flex items-center gap-2">
                                <Factory className="size-4" />
                                {group.factory_name}
                                <Badge variant="outline">{group.factory_type}</Badge>
                                <Badge variant="secondary">
                                    {group.lines.length}건 · {group.total_quantity.toLocaleString()}
                                </Badge>
                            </CardTitle>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleExport(group)}
                                >
                                    <FileSpreadsheet className="size-4 mr-1" />
                                    Excel
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleSendEmail(group)}
                                >
                                    <Send className="size-4 mr-1" />
                                    이메일
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50">
                                <tr>
                                    <th className="p-2 text-left">PO</th>
                                    <th className="p-2 text-left">제품</th>
                                    <th className="p-2 text-left">칼라</th>
                                    <th className="p-2 text-right">수량</th>
                                    <th className="p-2 text-left">납기</th>
                                </tr>
                            </thead>
                            <tbody>
                                {group.lines.map((l) => (
                                    <tr key={l.id} className="border-t">
                                        <td className="p-2">{l.po_number || '-'}</td>
                                        <td className="p-2">{l.product_name || '-'}</td>
                                        <td className="p-2">{l.color_name || '-'}</td>
                                        <td className="p-2 text-right">
                                            {l.quantity.toLocaleString()} {l.unit}
                                        </td>
                                        <td className="p-2 text-xs">{l.delivery_date || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            ))}
            {filtered.length === 0 && !loading && (
                <p className="text-center text-muted-foreground py-8">배분된 오더가 없습니다</p>
            )}
        </div>
    );
}
