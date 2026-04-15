'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getBSRecord, submitBS, approveBS, rejectBS } from '@/actions/bs';
import type { BSDetail } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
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

const STATUS_BADGE: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    DRAFT: { label: '초안', variant: 'secondary' },
    SUBMITTED: { label: '제출', variant: 'outline' },
    MANAGER_APPROVED: { label: '차장승인', variant: 'default' },
    APPROVED: { label: '승인완료', variant: 'default' },
    REJECTED: { label: '반려', variant: 'destructive' },
};

export default function BSDetailPage() {
    const params = useParams();
    const router = useRouter();
    const bsId = params.id as string;
    const [detail, setDetail] = useState<BSDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [rejectComment, setRejectComment] = useState('');

    const fetchDetail = useCallback(async () => {
        setLoading(true);
        const data = await getBSRecord(bsId);
        if (data) {
            setDetail({
                ...data,
                lines: [],
                approval_histories: [],
                shipment: undefined,
            } as BSDetail);
        } else {
            setDetail(null);
        }
        setLoading(false);
    }, [bsId]);

    useEffect(() => {
        fetchDetail();
    }, [fetchDetail]);

    async function handleSubmit() {
        setProcessing(true);
        const result = await submitBS(bsId);
        setProcessing(false);
        if (result.success) {
            toast.success('제출되었습니다');
            fetchDetail();
        } else toast.error(result.message);
    }

    async function handleApprove() {
        setProcessing(true);
        const result = await approveBS(bsId);
        setProcessing(false);
        if (result.success) {
            toast.success('승인되었습니다');
            fetchDetail();
        } else toast.error(result.message);
    }

    async function handleReject() {
        if (!rejectComment.trim()) {
            toast.error('반려 사유를 입력하세요');
            return;
        }
        setProcessing(true);
        const result = await rejectBS(bsId);
        setProcessing(false);
        if (result.success) {
            toast.success('반려되었습니다');
            setRejectComment('');
            fetchDetail();
        } else toast.error(result.message);
    }

    const fmt = (n: number | null | undefined, currency?: string) => {
        if (n == null) return '-';
        const prefix = currency === 'KRW' ? '₩' : '$';
        return (
            prefix +
            n.toLocaleString('en-US', {
                minimumFractionDigits: currency === 'KRW' ? 0 : 2,
                maximumFractionDigits: currency === 'KRW' ? 0 : 2,
            })
        );
    };

    if (loading) return <div className="p-4 text-sm text-gray-500">로딩 중...</div>;
    if (!detail) return <div className="p-4 text-sm text-gray-500">B&S를 찾을 수 없습니다</div>;

    const badge = STATUS_BADGE[detail.approval_status] ?? {
        label: detail.approval_status,
        variant: 'secondary' as const,
    };

    type BSLine = BSDetail['lines'][number];
    type ApprovalHistory = BSDetail['approval_histories'][number];

    const lineColumns: ColumnDef<BSLine>[] = [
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
            accessorKey: 'quantity',
            header: () => <div className="text-right">수량</div>,
            cell: ({ row }) => <div className="text-right text-xs">{row.original.quantity}</div>,
        },
        {
            accessorKey: 'buying_unit_price',
            header: () => <div className="text-right">매입단가</div>,
            cell: ({ row }) => (
                <div className="text-right text-xs">{fmt(row.original.buying_unit_price)}</div>
            ),
        },
        {
            accessorKey: 'selling_unit_price',
            header: () => <div className="text-right">매출단가</div>,
            cell: ({ row }) => (
                <div className="text-right text-xs">{fmt(row.original.selling_unit_price)}</div>
            ),
        },
        {
            accessorKey: 'buying_amount',
            header: () => <div className="text-right">매입액</div>,
            cell: ({ row }) => (
                <div className="text-right text-xs">{fmt(row.original.buying_amount)}</div>
            ),
        },
        {
            accessorKey: 'selling_amount',
            header: () => <div className="text-right">매출액</div>,
            cell: ({ row }) => (
                <div className="text-right text-xs">{fmt(row.original.selling_amount)}</div>
            ),
        },
        {
            accessorKey: 'margin',
            header: () => <div className="text-right">마진</div>,
            cell: ({ row }) => <div className="text-right text-xs">{fmt(row.original.margin)}</div>,
        },
    ];

    const approvalColumns: ColumnDef<ApprovalHistory>[] = [
        {
            accessorKey: 'step',
            header: '단계',
            cell: ({ row }) => <span className="text-xs">{row.original.step}</span>,
        },
        {
            accessorKey: 'action',
            header: '결과',
            cell: ({ row }) => (
                <Badge variant={row.original.action === 'APPROVE' ? 'default' : 'destructive'}>
                    {row.original.action === 'APPROVE' ? '승인' : '반려'}
                </Badge>
            ),
        },
        {
            id: 'delegate',
            header: '대리',
            cell: ({ row }) => (
                <span className="text-xs">{row.original.is_delegate ? '대리결재' : '-'}</span>
            ),
        },
        {
            accessorKey: 'comment',
            header: '코멘트',
            cell: ({ row }) => <span className="text-xs">{row.original.comment || '-'}</span>,
        },
        {
            accessorKey: 'acted_at',
            header: '일시',
            cell: ({ row }) => (
                <span className="text-xs">
                    {row.original.acted_at
                        ? new Date(row.original.acted_at).toLocaleString('ko-KR')
                        : '-'}
                </span>
            ),
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        ← 뒤로
                    </Button>
                    <h1 className="text-lg font-semibold">B&S 상세</h1>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <div className="flex gap-2">
                    {(detail.approval_status === 'DRAFT' ||
                        detail.approval_status === 'REJECTED') && (
                        <Button size="sm" onClick={handleSubmit} disabled={processing}>
                            {detail.approval_status === 'REJECTED' ? '재제출' : '제출'}
                        </Button>
                    )}
                    {(detail.approval_status === 'SUBMITTED' ||
                        detail.approval_status === 'MANAGER_APPROVED') && (
                        <>
                            <Button size="sm" onClick={handleApprove} disabled={processing}>
                                승인
                            </Button>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" size="sm">
                                        반려
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>B&S 반려</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            반려 사유를 입력하세요.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <div className="py-2">
                                        <Label>반려 사유</Label>
                                        <Input
                                            value={rejectComment}
                                            onChange={(e) => setRejectComment(e.target.value)}
                                        />
                                    </div>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>취소</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleReject}
                                            disabled={processing}
                                        >
                                            반려 확정
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">기본 정보</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                            <dt className="text-gray-500">처리일</dt>
                            <dd>{detail.processed_date || '-'}</dd>
                            <dt className="text-gray-500">업체</dt>
                            <dd>{detail.supplier_name || '-'}</dd>
                            <dt className="text-gray-500">브랜드</dt>
                            <dd>{detail.brand}</dd>
                            <dt className="text-gray-500">지역</dt>
                            <dd>{detail.region === 'KOREA' ? '한국' : '베트남'}</dd>
                            <dt className="text-gray-500">유형</dt>
                            <dd>{detail.record_type}</dd>
                            <dt className="text-gray-500">구분</dt>
                            <dd>{detail.category === 'BULK' ? '일반' : '샘플'}</dd>
                            <dt className="text-gray-500">인보이스</dt>
                            <dd>{detail.shipment?.invoice_number || '-'}</dd>
                            <dt className="text-gray-500">통화</dt>
                            <dd>{detail.currency}</dd>
                        </dl>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">금액 합계</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                            <dt className="text-gray-500">매입</dt>
                            <dd>{fmt(detail.buying_amount, detail.currency)}</dd>
                            <dt className="text-gray-500">매출</dt>
                            <dd>{fmt(detail.selling_amount, detail.currency)}</dd>
                            <dt className="text-gray-500">마진</dt>
                            <dd>{fmt(detail.margin, detail.currency)}</dd>
                            {detail.region === 'VIETNAM' && (
                                <>
                                    <dt className="text-gray-500">원화 매입</dt>
                                    <dd>{fmt(detail.krw_buying_amount, 'KRW')}</dd>
                                    <dt className="text-gray-500">원화 매출</dt>
                                    <dd>{fmt(detail.krw_selling_amount, 'KRW')}</dd>
                                    <dt className="text-gray-500">원화 마진</dt>
                                    <dd>{fmt(detail.krw_margin, 'KRW')}</dd>
                                </>
                            )}
                        </dl>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">B&S 라인</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <VirtualDataTable data={detail.lines} columns={lineColumns} />
                </CardContent>
            </Card>

            {detail.approval_histories.length > 0 && (
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">결재 이력</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <VirtualDataTable
                            data={detail.approval_histories}
                            columns={approvalColumns}
                        />
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
