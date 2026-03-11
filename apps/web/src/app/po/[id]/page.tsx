'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getPurchaseOrder } from '@/actions/po';
import type {
    PurchaseOrderDetail,
    POStatus,
    POParseLine,
    POParseHistory,
    FileAttachment,
} from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Button,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    VirtualDataTable,
    Skeleton,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const STATUS_COLORS: Record<POStatus, string> = {
    RECEIVED: 'bg-gray-100 text-gray-700',
    PARSING: 'bg-blue-100 text-blue-700',
    PARSED: 'bg-yellow-100 text-yellow-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<POStatus, string> = {
    RECEIVED: '수신',
    PARSING: '파싱 중',
    PARSED: '파싱 완료',
    CONFIRMED: '확인 완료',
    REJECTED: '거부',
};

export default function PODetailPage() {
    const params = useParams();
    const poId = params.id as string;
    const [po, setPO] = useState<PurchaseOrderDetail | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getPurchaseOrder(poId).then((data) => {
            setPO(data);
            setLoading(false);
        });
    }, [poId]);

    if (loading) {
        return (
            <div className="space-y-4 p-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }

    if (!po) {
        return <div className="p-4 text-center text-gray-500">PO를 찾을 수 없습니다.</div>;
    }

    const parseLineColumns: ColumnDef<POParseLine>[] = [
        { accessorKey: 'line_number', header: '#', size: 48 },
        {
            accessorKey: 'parsed_description',
            header: 'Description',
            cell: ({ row }) => (
                <span className="max-w-[200px] truncate block">
                    {row.original.parsed_description || row.original.raw_description || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'parsed_color',
            header: '칼라',
            cell: ({ row }) => row.original.parsed_color || row.original.raw_color || '-',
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
            accessorKey: 'product_match_confidence',
            header: '매칭 신뢰도',
            cell: ({ row }) => {
                const conf = row.original.product_match_confidence;
                if (conf == null) return '-';
                return (
                    <Badge
                        className={
                            conf >= 0.85
                                ? 'bg-green-100 text-green-700'
                                : conf >= 0.7
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-red-100 text-red-700'
                        }
                    >
                        {Math.round(conf * 100)}%
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'is_new_product',
            header: '상태',
            cell: ({ row }) => (
                <Badge variant={row.original.is_new_product ? 'default' : 'outline'}>
                    {row.original.is_new_product ? '신규' : '기존'}
                </Badge>
            ),
        },
    ];

    const historyColumns: ColumnDef<POParseHistory>[] = [
        {
            accessorKey: 'action',
            header: '액션',
            cell: ({ row }) => <Badge variant="outline">{row.original.action}</Badge>,
        },
        {
            accessorKey: 'parse_method',
            header: '파싱 방법',
            cell: ({ row }) => row.original.parse_method || '-',
        },
        {
            accessorKey: 'parse_duration_ms',
            header: '소요 시간',
            cell: ({ row }) =>
                row.original.parse_duration_ms ? `${row.original.parse_duration_ms}ms` : '-',
        },
        {
            accessorKey: 'total_lines',
            header: '라인 수',
            cell: ({ row }) => row.original.total_lines ?? '-',
        },
        {
            accessorKey: 'confidence_avg',
            header: '평균 신뢰도',
            cell: ({ row }) =>
                row.original.confidence_avg
                    ? `${Math.round(row.original.confidence_avg * 100)}%`
                    : '-',
        },
        {
            accessorKey: 'performed_at',
            header: '수행 시각',
            cell: ({ row }) => new Date(row.original.performed_at).toLocaleString('ko-KR'),
        },
    ];

    const fileColumns: ColumnDef<FileAttachment>[] = [
        { accessorKey: 'file_name', header: '파일명' },
        {
            accessorKey: 'file_size',
            header: '크기',
            cell: ({ row }) => `${(row.original.file_size / 1024).toFixed(1)} KB`,
        },
        { accessorKey: 'mime_type', header: '유형' },
        {
            accessorKey: 'uploaded_at',
            header: '업로드일',
            cell: ({ row }) => new Date(row.original.uploaded_at).toLocaleString('ko-KR'),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Link href="/po" className="text-sm text-gray-500 hover:text-gray-700">
                        ← PO 목록
                    </Link>
                    <h1 className="text-lg font-semibold">PO #{po.po_number}</h1>
                    <Badge className={STATUS_COLORS[po.status as POStatus]}>
                        {STATUS_LABELS[po.status as POStatus]}
                    </Badge>
                </div>
                {po.status === 'PARSED' && (
                    <Link href={`/po/${poId}/review`}>
                        <Button size="sm">파싱 결과 확인</Button>
                    </Link>
                )}
            </div>

            {/* PO 헤더 정보 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">PO 정보</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4">
                        <div>
                            <span className="text-gray-500">업체</span>
                            <p className="font-medium">{po.supplier?.name || '-'}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">브랜드</span>
                            <p className="font-medium">{po.brand}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">시즌</span>
                            <p className="font-medium">{po.season?.code || '-'}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">수신일</span>
                            <p className="font-medium">{po.received_date}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">소스</span>
                            <p className="font-medium">{po.source_type}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">파싱 방법</span>
                            <p className="font-medium">{po.parse_method || '-'}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">신뢰도</span>
                            <p className="font-medium">
                                {po.parse_confidence
                                    ? `${Math.round(po.parse_confidence * 100)}%`
                                    : '-'}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-500">총 라인</span>
                            <p className="font-medium">{po.total_lines ?? '-'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Tabs defaultValue="lines">
                <TabsList>
                    <TabsTrigger value="lines">파싱 라인 ({po.parse_lines.length})</TabsTrigger>
                    <TabsTrigger value="history">파싱 이력 ({po.parse_history.length})</TabsTrigger>
                    <TabsTrigger value="files">첨부파일 ({po.files.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="lines">
                    {po.parse_lines.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            파싱된 라인이 없습니다.
                        </p>
                    ) : (
                        <div className="flex-1 min-h-0">
                            <VirtualDataTable data={po.parse_lines} columns={parseLineColumns} />
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="history">
                    {po.parse_history.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            파싱 이력이 없습니다.
                        </p>
                    ) : (
                        <VirtualDataTable data={po.parse_history} columns={historyColumns} />
                    )}
                </TabsContent>

                <TabsContent value="files">
                    {po.files.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            첨부파일이 없습니다.
                        </p>
                    ) : (
                        <VirtualDataTable data={po.files} columns={fileColumns} />
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
