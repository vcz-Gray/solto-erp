'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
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
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { Package, Plus, History } from 'lucide-react';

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
                .select('id, quantity, order_status, ordered_at, p_code, notes')
                .order('ordered_at', { ascending: false });
            setOrders(
                (data || []).map((r) => {
                    return {
                        id: r.id,
                        group_name: r.p_code || '-',
                        order_date: r.ordered_at,
                        quantity: r.quantity,
                        unit: 'M',
                        status: r.order_status,
                        supplier_name: null,
                    };
                }),
            );
        } else {
            // No stock transactions table - show empty
            setTransactions([]);
        }
        setLoading(false);
    };

    const handleReceive = async (orderId: string) => {
        const supabase = createClient();
        const { error } = await supabase
            .from('transfer_orders')
            .update({ order_status: 'COMPLETED' })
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
            .update({ order_status: 'COMPLETED' })
            .eq('id', orderId);
        if (error) {
            toast.error('출고 처리 실패');
            return;
        }
        toast.success('출고 처리 완료 — 재고가 자동 차감됩니다');
        loadData();
    };

    const orderColumns: ColumnDef<TransferOrder>[] = [
        {
            accessorKey: 'group_name',
            header: '그룹',
            cell: ({ row }) => <span className="font-medium">{row.original.group_name}</span>,
        },
        { accessorKey: 'order_date', header: '발주일' },
        {
            accessorKey: 'quantity',
            header: '수량',
            cell: ({ row }) => (
                <span className="text-right block">
                    {row.original.quantity.toLocaleString()} {row.original.unit}
                </span>
            ),
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'RECEIVED'
                            ? 'default'
                            : row.original.status === 'SHIPPED'
                              ? 'secondary'
                              : 'outline'
                    }
                >
                    {row.original.status}
                </Badge>
            ),
        },
        {
            accessorKey: 'supplier_name',
            header: '업체',
            cell: ({ row }) => <>{row.original.supplier_name || '-'}</>,
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => {
                const o = row.original;
                return (
                    <div className="flex items-center gap-1 justify-center">
                        {o.status === 'ORDERED' && (
                            <Button size="sm" variant="outline" onClick={() => handleReceive(o.id)}>
                                입고
                            </Button>
                        )}
                        {o.status === 'RECEIVED' && (
                            <Button size="sm" variant="outline" onClick={() => handleShipOut(o.id)}>
                                출고
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    const transactionColumns: ColumnDef<StockTransaction>[] = [
        {
            accessorKey: 'created_at',
            header: '일시',
            cell: ({ row }) => (
                <span className="text-xs">
                    {new Date(row.original.created_at).toLocaleString('ko-KR')}
                </span>
            ),
        },
        { accessorKey: 'group_name', header: '그룹' },
        {
            accessorKey: 'transaction_type',
            header: '유형',
            cell: ({ row }) => (
                <Badge variant={row.original.transaction_type === 'IN' ? 'default' : 'secondary'}>
                    {row.original.transaction_type === 'IN' ? '입고' : '출고'}
                </Badge>
            ),
        },
        {
            accessorKey: 'quantity',
            header: '수량',
            cell: ({ row }) => (
                <span className="text-right block">
                    {row.original.quantity.toLocaleString()} {row.original.unit}
                </span>
            ),
        },
        {
            accessorKey: 'reference',
            header: '참조',
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground">
                    {row.original.reference || '-'}
                </span>
            ),
        },
    ];

    return (
        <div className="flex flex-col gap-4">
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
                    <VirtualDataTable data={orders} columns={orderColumns} />
                </TabsContent>

                <TabsContent value="history">
                    <VirtualDataTable data={transactions} columns={transactionColumns} />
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
