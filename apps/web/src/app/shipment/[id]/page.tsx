'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getShipment, cancelShipment } from '@/actions/shipment';
import type { ShipmentDetail, ShipmentLine } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Input,
    Label,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@solto/ui';
import { toast } from 'sonner';
import { ShipmentPdfButtons } from '@/components/pdf/shipment-pdf-buttons';

const STATUS_BADGE: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    CONFIRMED: { label: '확정', variant: 'default' },
    CANCELLED: { label: '취소', variant: 'destructive' },
    DRAFT: { label: '임시', variant: 'secondary' },
};

export default function ShipmentDetailPage() {
    const params = useParams();
    const router = useRouter();
    const shipmentId = params.id as string;

    const [detail, setDetail] = useState<ShipmentDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelling, setCancelling] = useState(false);

    const fetchDetail = useCallback(async () => {
        setLoading(true);
        const data = await getShipment(shipmentId);
        setDetail(data);
        setLoading(false);
    }, [shipmentId]);

    useEffect(() => {
        fetchDetail();
    }, [fetchDetail]);

    async function handleCancel() {
        if (!cancelReason.trim()) {
            toast.error('취소 사유를 입력하세요');
            return;
        }
        setCancelling(true);
        const result = await cancelShipment(shipmentId, cancelReason);
        setCancelling(false);
        if (result.success) {
            toast.success('출고가 취소되었습니다');
            fetchDetail();
        } else {
            toast.error(result.message);
        }
    }

    const fmt = (n: number | null | undefined) =>
        n != null
            ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : '-';

    const lineColumns: ColumnDef<ShipmentLine>[] = [
        {
            accessorKey: 'line_number',
            header: '#',
            cell: ({ row }) => <span className="text-xs">{row.original.line_number}</span>,
        },
        {
            accessorKey: 'po_number',
            header: 'PO번호',
            cell: ({ row }) => <span className="text-xs">{row.original.po_number || '-'}</span>,
        },
        {
            accessorKey: 'product_name',
            header: '제품',
            cell: ({ row }) => <span className="text-xs">{row.original.product_name || '-'}</span>,
        },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => <span className="text-xs">{row.original.color_name || '-'}</span>,
        },
        {
            accessorKey: 'shipped_quantity',
            header: '수량',
            cell: ({ row }) => (
                <span className="text-right text-xs block">
                    {fmt(row.original.shipped_quantity)}
                </span>
            ),
        },
        {
            accessorKey: 'unit',
            header: '단위',
            cell: ({ row }) => <span className="text-xs">{row.original.unit}</span>,
        },
        {
            accessorKey: 'roll_count',
            header: '롤',
            cell: ({ row }) => (
                <span className="text-right text-xs block">{row.original.roll_count}</span>
            ),
        },
        {
            accessorKey: 'weight_kg',
            header: '무게(kg)',
            cell: ({ row }) => (
                <span className="text-right text-xs block">{fmt(row.original.weight_kg)}</span>
            ),
        },
        {
            accessorKey: 'buying_unit_price',
            header: '매입단가',
            cell: ({ row }) => (
                <span className="text-right text-xs block">
                    {fmt(row.original.buying_unit_price)}
                </span>
            ),
        },
        {
            accessorKey: 'selling_unit_price',
            header: '매출단가',
            cell: ({ row }) => (
                <span className="text-right text-xs block">
                    {fmt(row.original.selling_unit_price)}
                </span>
            ),
        },
    ];

    if (loading) return <div className="p-4 text-sm text-gray-500">로딩 중...</div>;
    if (!detail)
        return <div className="p-4 text-sm text-gray-500">출고 정보를 찾을 수 없습니다</div>;

    const badge = STATUS_BADGE[detail.status ?? ''] ?? {
        label: detail.status ?? '',
        variant: 'secondary' as const,
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        ← 뒤로
                    </Button>
                    <h1 className="text-lg font-semibold">
                        {detail.invoice_number || '출고 상세'}
                    </h1>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <ShipmentPdfButtons shipment={detail} />
                {detail.status === 'CONFIRMED' && (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                                출고 취소
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>출고 취소</AlertDialogTitle>
                                <AlertDialogDescription>
                                    이 출고를 취소하면 오더 라인의 출고 수량이 복원됩니다. 취소
                                    사유를 입력하세요.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="py-2">
                                <Label>취소 사유</Label>
                                <Input
                                    value={cancelReason}
                                    onChange={(e) => setCancelReason(e.target.value)}
                                    placeholder="취소 사유를 입력하세요"
                                />
                            </div>
                            <AlertDialogFooter>
                                <AlertDialogCancel>닫기</AlertDialogCancel>
                                <AlertDialogAction onClick={handleCancel} disabled={cancelling}>
                                    {cancelling ? '처리 중...' : '취소 확정'}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>

            <div className="grid grid-cols-2 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">출고 정보</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                            <dt className="text-gray-500">인보이스 번호</dt>
                            <dd>{detail.invoice_number || '-'}</dd>
                            <dt className="text-gray-500">출고일</dt>
                            <dd>{detail.shipment_date || '-'}</dd>
                            <dt className="text-gray-500">공장</dt>
                            <dd>{detail.factory?.name || '-'}</dd>
                            <dt className="text-gray-500">업체</dt>
                            <dd>{detail.supplier?.name || '-'}</dd>
                            <dt className="text-gray-500">시즌</dt>
                            <dd>{detail.season?.code || '-'}</dd>
                            <dt className="text-gray-500">브랜드</dt>
                            <dd>{detail.brand}</dd>
                            <dt className="text-gray-500">배송 방법</dt>
                            <dd>{detail.ship_method || '-'}</dd>
                            <dt className="text-gray-500">출고 유형</dt>
                            <dd>{detail.shipment_type}</dd>
                            <dt className="text-gray-500">출발지</dt>
                            <dd>{detail.origin || '-'}</dd>
                            <dt className="text-gray-500">도착지</dt>
                            <dd>{detail.destination || '-'}</dd>
                        </dl>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">합계</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                            <dt className="text-gray-500">총 라인</dt>
                            <dd>{detail.total_lines}건</dd>
                            <dt className="text-gray-500">총 수량</dt>
                            <dd>{fmt(detail.total_quantity)}</dd>
                            <dt className="text-gray-500">총 롤</dt>
                            <dd>{detail.total_rolls}</dd>
                            <dt className="text-gray-500">총 무게</dt>
                            <dd>{fmt(detail.total_weight_kg)} kg</dd>
                            <dt className="text-gray-500">매입 합계</dt>
                            <dd>{fmt(detail.total_buying_amount)}</dd>
                            <dt className="text-gray-500">매출 합계</dt>
                            <dd>{fmt(detail.total_selling_amount)}</dd>
                        </dl>
                        {detail.notes && (
                            <div className="mt-2 border-t pt-2">
                                <p className="text-xs text-gray-500">비고</p>
                                <p className="text-xs">{detail.notes}</p>
                            </div>
                        )}
                        {detail.cancel_reason && (
                            <div className="mt-2 border-t pt-2">
                                <p className="text-xs text-red-500">취소 사유</p>
                                <p className="text-xs">{detail.cancel_reason}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">출고 라인</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <VirtualDataTable data={detail.lines} columns={lineColumns} />
                </CardContent>
            </Card>
        </div>
    );
}
