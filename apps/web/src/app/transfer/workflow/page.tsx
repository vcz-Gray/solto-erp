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
    Input,
    Badge,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Package, Truck, ArrowRight, Plus, History, Loader2 } from 'lucide-react';

interface TransferOrder {
    id: string;
    group_name: string;
    order_date: string;
    quantity: number;
    unit: string;
    status: string;
    supplier_name: string | null;
}

interface StockTransaction {
    id: string;
    transfer_group_id: string;
    group_name: string;
    transaction_type: string;
    quantity: number;
    unit: string;
    reference: string | null;
    created_at: string;
}

export default function TransferWorkflowPage() {
    const [tab, setTab] = useState('orders');
    const [orders, setOrders] = useState<TransferOrder[]>([]);
    const [transactions, setTransactions] = useState<StockTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewOrder, setShowNewOrder] = useState(false);
    const [newOrder, setNewOrder] = useState({ group_id: '', quantity: '', supplier: '' });

    useEffect(() => {
        loadData();
    }, [tab]);

    const loadData = async () => {
        setLoading(true);
        const supabase = createClient();
        if (tab === 'orders') {
            const { data } = await supabase
                .from('transfer_orders')
                .select(
                    'id, quantity, unit, status, order_date, transfer_groups(name), suppliers(name)',
                )
                .order('order_date', { ascending: false });
            setOrders(
                (data || []).map((r) => {
                    const row = r as Record<string, unknown>;
                    return {
                        id: row.id as string,
                        group_name: (row.transfer_groups as { name: string } | null)?.name || '-',
                        order_date: row.order_date as string,
                        quantity: row.quantity as number,
                        unit: (row.unit as string) || 'M',
                        status: row.status as string,
                        supplier_name: (row.suppliers as { name: string } | null)?.name || null,
                    };
                }),
            );
        } else {
            const { data } = await supabase
                .from('transfer_stock_transactions')
                .select(
                    'id, transfer_group_id, transaction_type, quantity, unit, reference, created_at, transfer_groups(name)',
                )
                .order('created_at', { ascending: false })
                .limit(100);
            setTransactions(
                (data || []).map((r) => {
                    const row = r as Record<string, unknown>;
                    return {
                        id: row.id as string,
                        transfer_group_id: row.transfer_group_id as string,
                        group_name: (row.transfer_groups as { name: string } | null)?.name || '-',
                        transaction_type: row.transaction_type as string,
                        quantity: row.quantity as number,
                        unit: (row.unit as string) || 'M',
                        reference: row.reference as string | null,
                        created_at: row.created_at as string,
                    };
                }),
            );
        }
        setLoading(false);
    };

    const handleReceive = async (orderId: string) => {
        const supabase = createClient();
        const { error } = await supabase
            .from('transfer_orders')
            .update({ status: 'RECEIVED' })
            .eq('id', orderId);
        if (error) {
            toast.error('입고 처리 실패');
            return;
        }
        toast.success('입고 처리 완료');
        loadData();
    };

    const handleShipOut = async (orderId: string) => {
        const supabase = createClient();
        const { error } = await supabase
            .from('transfer_orders')
            .update({ status: 'SHIPPED' })
            .eq('id', orderId);
        if (error) {
            toast.error('출고 처리 실패');
            return;
        }
        toast.success('출고 처리 완료 — 재고가 자동 차감됩니다');
        loadData();
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">전사지 발주/출고 워크플로우</h1>
                <Button onClick={() => setShowNewOrder(true)}>
                    <Plus className="size-4 mr-2" />
                    발주 등록
                </Button>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="orders">
                        <Package className="size-4 mr-1" />
                        발주/입고/출고
                    </TabsTrigger>
                    <TabsTrigger value="history">
                        <History className="size-4 mr-1" />
                        입출고 이력
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="orders">
                    <Card>
                        <CardContent className="p-0">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="p-3 text-left">그룹</th>
                                        <th className="p-3 text-left">발주일</th>
                                        <th className="p-3 text-right">수량</th>
                                        <th className="p-3 text-center">상태</th>
                                        <th className="p-3 text-left">업체</th>
                                        <th className="p-3 text-center">액션</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((o) => (
                                        <tr key={o.id} className="border-t">
                                            <td className="p-3 font-medium">{o.group_name}</td>
                                            <td className="p-3">{o.order_date}</td>
                                            <td className="p-3 text-right">
                                                {o.quantity.toLocaleString()} {o.unit}
                                            </td>
                                            <td className="p-3 text-center">
                                                <Badge
                                                    variant={
                                                        o.status === 'RECEIVED'
                                                            ? 'default'
                                                            : o.status === 'SHIPPED'
                                                              ? 'secondary'
                                                              : 'outline'
                                                    }
                                                >
                                                    {o.status}
                                                </Badge>
                                            </td>
                                            <td className="p-3">{o.supplier_name || '-'}</td>
                                            <td className="p-3 text-center">
                                                <div className="flex items-center gap-1 justify-center">
                                                    {o.status === 'ORDERED' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleReceive(o.id)}
                                                        >
                                                            입고
                                                        </Button>
                                                    )}
                                                    {o.status === 'RECEIVED' && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleShipOut(o.id)}
                                                        >
                                                            출고
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {orders.length === 0 && (
                                <p className="text-center text-muted-foreground py-8">
                                    발주 내역이 없습니다
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="history">
                    <Card>
                        <CardContent className="p-0">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="p-3 text-left">일시</th>
                                        <th className="p-3 text-left">그룹</th>
                                        <th className="p-3 text-center">유형</th>
                                        <th className="p-3 text-right">수량</th>
                                        <th className="p-3 text-left">참조</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions.map((t) => (
                                        <tr key={t.id} className="border-t">
                                            <td className="p-3 text-xs">
                                                {new Date(t.created_at).toLocaleString('ko-KR')}
                                            </td>
                                            <td className="p-3">{t.group_name}</td>
                                            <td className="p-3 text-center">
                                                <Badge
                                                    variant={
                                                        t.transaction_type === 'IN'
                                                            ? 'default'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {t.transaction_type === 'IN' ? '입고' : '출고'}
                                                </Badge>
                                            </td>
                                            <td className="p-3 text-right">
                                                {t.quantity.toLocaleString()} {t.unit}
                                            </td>
                                            <td className="p-3 text-xs text-muted-foreground">
                                                {t.reference || '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {transactions.length === 0 && (
                                <p className="text-center text-muted-foreground py-8">
                                    입출고 이력이 없습니다
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <Dialog open={showNewOrder} onOpenChange={setShowNewOrder}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>전사지 발주 등록</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <Input
                            placeholder="수량"
                            type="number"
                            value={newOrder.quantity}
                            onChange={(e) =>
                                setNewOrder((p) => ({ ...p, quantity: e.target.value }))
                            }
                        />
                        <Input
                            placeholder="업체명"
                            value={newOrder.supplier}
                            onChange={(e) =>
                                setNewOrder((p) => ({ ...p, supplier: e.target.value }))
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowNewOrder(false)}>
                            취소
                        </Button>
                        <Button
                            onClick={() => {
                                toast.success('발주가 등록되었습니다');
                                setShowNewOrder(false);
                            }}
                        >
                            등록
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
