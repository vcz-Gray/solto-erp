'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPurchaseOrder, approveAllLines, rejectAndReparse } from '@/actions/po';
import type { PurchaseOrderDetail, POParseLine } from '@solto/shared';
import {
    Badge,
    Button,
    VirtualDataTable,
    Card,
    CardContent,
    Skeleton,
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
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';

export default function ParseReviewPage() {
    const params = useParams();
    const router = useRouter();
    const poId = params.id as string;
    const [po, setPO] = useState<PurchaseOrderDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [approving, setApproving] = useState(false);

    useEffect(() => {
        getPurchaseOrder(poId).then((data) => {
            setPO(data);
            setLoading(false);
        });
    }, [poId]);

    const handleApproveAll = async () => {
        setApproving(true);
        const result = await approveAllLines(poId);
        setApproving(false);
        if (result.success) {
            toast.success(
                `PO #${po?.po_number}: ${result.data.orderLinesCreated}건의 오더 라인이 생성되었습니다`,
            );
            router.push(`/po/${poId}`);
        } else {
            toast.error(result.message);
        }
    };

    const handleReject = async () => {
        const result = await rejectAndReparse(poId);
        if (result.success) {
            toast.success('PO가 재파싱 대기 상태로 변경되었습니다');
            router.push(`/po/${poId}`);
        } else {
            toast.error(result.message);
        }
    };

    if (loading) {
        return (
            <div className="space-y-4 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                ))}
            </div>
        );
    }

    if (!po) {
        return <div className="p-4 text-center text-gray-500">PO를 찾을 수 없습니다.</div>;
    }

    const lines = po.parse_lines;
    const sortedLines = [...lines].sort(
        (a, b) => (a.product_match_confidence || 0) - (b.product_match_confidence || 0),
    );
    const avgConfidence =
        lines.length > 0
            ? lines.reduce((sum, l) => sum + (l.product_match_confidence || 0), 0) / lines.length
            : 0;
    const lowConfCount = lines.filter((l) => (l.product_match_confidence || 0) < 0.7).length;
    const newProductCount = lines.filter((l) => l.is_new_product).length;

    const reviewColumns: ColumnDef<POParseLine>[] = [
        { accessorKey: 'line_number', header: '#', size: 40 },
        {
            accessorKey: 'raw_description',
            header: '원본 Description',
            cell: ({ row }) => (
                <span className="max-w-[180px] truncate block text-xs">
                    {row.original.raw_description || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'parsed_description',
            header: '매칭 제품',
            cell: ({ row }) => (
                <span className="max-w-[150px] truncate block">
                    {row.original.parsed_description || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'product_match_confidence',
            header: '제품 신뢰도',
            cell: ({ row }) => {
                const pConf = row.original.product_match_confidence || 0;
                return (
                    <Badge
                        className={
                            pConf >= 0.85
                                ? 'bg-green-100 text-green-700'
                                : pConf >= 0.7
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-red-100 text-red-700'
                        }
                    >
                        {Math.round(pConf * 100)}%
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'raw_color',
            header: '원본 칼라',
            cell: ({ row }) => row.original.raw_color || '-',
        },
        {
            accessorKey: 'color_match_confidence',
            header: '칼라 신뢰도',
            cell: ({ row }) => {
                const cConf = row.original.color_match_confidence || 0;
                if (cConf <= 0) return '-';
                return (
                    <Badge
                        className={
                            cConf >= 0.85
                                ? 'bg-green-100 text-green-700'
                                : cConf >= 0.7
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-red-100 text-red-700'
                        }
                    >
                        {Math.round(cConf * 100)}%
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'parsed_quantity',
            header: '수량',
            meta: { className: 'text-right' },
            cell: ({ row }) => row.original.parsed_quantity?.toLocaleString() ?? '-',
        },
        {
            accessorKey: 'parsed_unit_price',
            header: '단가',
            meta: { className: 'text-right' },
            cell: ({ row }) =>
                row.original.parsed_unit_price != null
                    ? `${row.original.parsed_unit_price.toFixed(2)}`
                    : '-',
        },
        {
            accessorKey: 'parsed_delivery_date',
            header: '납기',
            cell: ({ row }) => row.original.parsed_delivery_date || '-',
        },
        {
            accessorKey: 'is_new_product',
            header: '구분',
            cell: ({ row }) => (
                <Badge
                    variant={row.original.is_new_product ? 'default' : 'outline'}
                    className="text-xs"
                >
                    {row.original.is_new_product ? '신규' : '기존'}
                </Badge>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="text-sm text-gray-500 hover:text-gray-700"
                    >
                        ← 뒤로
                    </button>
                    <h1 className="text-lg font-semibold">파싱 결과 확인 — PO #{po.po_number}</h1>
                </div>
                <div className="flex gap-2">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                                전체 거부 (재파싱)
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>전체 거부 확인</AlertDialogTitle>
                                <AlertDialogDescription>
                                    모든 파싱 결과를 삭제하고 재파싱합니다. 계속하시겠습니까?
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>취소</AlertDialogCancel>
                                <AlertDialogAction onClick={handleReject}>확인</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button size="sm" disabled={approving}>
                                {approving ? '처리 중...' : '전체 승인'}
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>전체 승인 확인</AlertDialogTitle>
                                <AlertDialogDescription>
                                    {lines.length}건의 파싱 결과를 승인하고 오더 라인을 생성합니다.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>취소</AlertDialogCancel>
                                <AlertDialogAction onClick={handleApproveAll}>
                                    승인
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>

            {/* 요약 카드 */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <Card>
                    <CardContent className="p-3">
                        <p className="text-xs text-gray-500">총 라인</p>
                        <p className="text-xl font-bold">{lines.length}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3">
                        <p className="text-xs text-gray-500">평균 신뢰도</p>
                        <p className="text-xl font-bold">{Math.round(avgConfidence * 100)}%</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3">
                        <p className="text-xs text-gray-500">낮은 신뢰도</p>
                        <p className="text-xl font-bold text-red-600">{lowConfCount}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3">
                        <p className="text-xs text-gray-500">신규 제품</p>
                        <p className="text-xl font-bold text-blue-600">{newProductCount}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3">
                        <p className="text-xs text-gray-500">파싱 방법</p>
                        <p className="text-xl font-bold">{po.parse_method || '-'}</p>
                    </CardContent>
                </Card>
            </div>

            {/* 파싱 결과 테이블 */}
            <div className="flex-1 min-h-0">
                <VirtualDataTable data={sortedLines} columns={reviewColumns} />
            </div>
        </div>
    );
}
