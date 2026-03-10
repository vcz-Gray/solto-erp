'use client';

import { useState, useEffect } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Button,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@solto/ui';
import { toast } from 'sonner';
import { getPendingFactoryShipments } from '@/actions/shipment';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { CheckCircle, XCircle, Truck } from 'lucide-react';
import { createClient } from '@solto/supabase/client';

interface PendingShipment {
    id: string;
    factory_id: string;
    factory_name: string;
    po_number: string;
    product_name: string;
    color_name: string;
    quantity: number;
    roll_count: number;
    shipment_date: string;
    status: string;
}

/** SPEC-04 Task 6.2: 공장 출고 데이터 확인 UI */
export default function FactoryDataPage() {
    const [data, setData] = useState<PendingShipment[]>([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState<'approve' | 'reject'>('approve');
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        const result = await getPendingFactoryShipments();
        setData(result);
        setLoading(false);
    }

    function toggleSelect(id: string) {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function toggleAll() {
        if (selected.size === data.length) setSelected(new Set());
        else setSelected(new Set(data.map((d) => d.id)));
    }

    async function handleConfirmAction() {
        setActionLoading(true);
        const supabase = createClient();
        const ids = Array.from(selected);
        const status = confirmAction === 'approve' ? 'APPROVED' : 'REJECTED';

        const { error } = await supabase
            .from('pending_factory_shipments')
            .update({ status })
            .in('id', ids);

        if (error) {
            toast.error('처리 실패');
        } else {
            toast.success(`${ids.length}건 ${confirmAction === 'approve' ? '승인' : '거부'} 완료`);
            setSelected(new Set());
            loadData();
        }
        setActionLoading(false);
        setConfirmOpen(false);
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <Truck className="h-6 w-6" />
                    공장 출고 데이터 확인
                </h1>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        disabled={selected.size === 0}
                        onClick={() => {
                            setConfirmAction('reject');
                            setConfirmOpen(true);
                        }}
                    >
                        <XCircle className="mr-2 h-4 w-4" />
                        거부 ({selected.size})
                    </Button>
                    <Button
                        disabled={selected.size === 0}
                        onClick={() => {
                            setConfirmAction('approve');
                            setConfirmOpen(true);
                        }}
                    >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        승인 ({selected.size})
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>대기 중인 공장 출고 데이터</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">로딩 중...</div>
                    ) : data.length === 0 ? (
                        <EmptyState
                            title="대기 데이터 없음"
                            description="공장에서 수신된 출고 데이터가 없습니다"
                        />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-10">
                                        <input
                                            type="checkbox"
                                            checked={selected.size === data.length}
                                            onChange={toggleAll}
                                        />
                                    </TableHead>
                                    <TableHead>공장</TableHead>
                                    <TableHead>PO 번호</TableHead>
                                    <TableHead>제품</TableHead>
                                    <TableHead>칼라</TableHead>
                                    <TableHead className="text-right">수량</TableHead>
                                    <TableHead className="text-right">롤 수</TableHead>
                                    <TableHead>출고일</TableHead>
                                    <TableHead>상태</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.map((row) => (
                                    <TableRow key={row.id}>
                                        <TableCell>
                                            <input
                                                type="checkbox"
                                                checked={selected.has(row.id)}
                                                onChange={() => toggleSelect(row.id)}
                                            />
                                        </TableCell>
                                        <TableCell>{row.factory_name}</TableCell>
                                        <TableCell className="font-mono">{row.po_number}</TableCell>
                                        <TableCell>{row.product_name}</TableCell>
                                        <TableCell>{row.color_name}</TableCell>
                                        <TableCell className="text-right">
                                            {row.quantity.toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {row.roll_count}
                                        </TableCell>
                                        <TableCell>{row.shipment_date}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{row.status}</Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title={confirmAction === 'approve' ? '출고 데이터 승인' : '출고 데이터 거부'}
                description={`선택한 ${selected.size}건을 ${confirmAction === 'approve' ? '승인' : '거부'}하시겠습니까?`}
                confirmText={confirmAction === 'approve' ? '승인' : '거부'}
                variant={confirmAction === 'reject' ? 'destructive' : 'default'}
                onConfirm={handleConfirmAction}
                loading={actionLoading}
            />
        </div>
    );
}
