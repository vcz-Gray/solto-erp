'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getPurchaseOrder } from '@/actions/po';
import type { PurchaseOrderDetail, POStatus } from '@solto/shared';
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Skeleton,
    Separator,
} from '@solto/ui';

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

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Link href="/po" className="text-sm text-gray-500 hover:text-gray-700">
                        ← PO 목록
                    </Link>
                    <h1 className="text-lg font-semibold">PO #{po.po_number}</h1>
                    <Badge className={STATUS_COLORS[po.status]}>{STATUS_LABELS[po.status]}</Badge>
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
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12">#</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead>칼라</TableHead>
                                        <TableHead className="text-right">수량</TableHead>
                                        <TableHead className="text-right">단가</TableHead>
                                        <TableHead>납기</TableHead>
                                        <TableHead>매칭 신뢰도</TableHead>
                                        <TableHead>상태</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {po.parse_lines.map((line) => (
                                        <TableRow key={line.id}>
                                            <TableCell className="text-gray-500">
                                                {line.line_number}
                                            </TableCell>
                                            <TableCell className="max-w-[200px] truncate">
                                                {line.parsed_description ||
                                                    line.raw_description ||
                                                    '-'}
                                            </TableCell>
                                            <TableCell>
                                                {line.parsed_color || line.raw_color || '-'}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {line.parsed_quantity?.toLocaleString() ?? '-'}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {line.parsed_unit_price != null
                                                    ? `$${line.parsed_unit_price.toFixed(2)}`
                                                    : '-'}
                                            </TableCell>
                                            <TableCell>
                                                {line.parsed_delivery_date || '-'}
                                            </TableCell>
                                            <TableCell>
                                                {line.product_match_confidence != null ? (
                                                    <Badge
                                                        className={
                                                            line.product_match_confidence >= 0.85
                                                                ? 'bg-green-100 text-green-700'
                                                                : line.product_match_confidence >=
                                                                    0.7
                                                                  ? 'bg-yellow-100 text-yellow-700'
                                                                  : 'bg-red-100 text-red-700'
                                                        }
                                                    >
                                                        {Math.round(
                                                            line.product_match_confidence * 100,
                                                        )}
                                                        %
                                                    </Badge>
                                                ) : (
                                                    '-'
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        line.is_new_product ? 'default' : 'outline'
                                                    }
                                                >
                                                    {line.is_new_product ? '신규' : '기존'}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="history">
                    {po.parse_history.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            파싱 이력이 없습니다.
                        </p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>액션</TableHead>
                                    <TableHead>파싱 방법</TableHead>
                                    <TableHead>소요 시간</TableHead>
                                    <TableHead>라인 수</TableHead>
                                    <TableHead>평균 신뢰도</TableHead>
                                    <TableHead>수행 시각</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {po.parse_history.map((h) => (
                                    <TableRow key={h.id}>
                                        <TableCell>
                                            <Badge variant="outline">{h.action}</Badge>
                                        </TableCell>
                                        <TableCell>{h.parse_method || '-'}</TableCell>
                                        <TableCell>
                                            {h.parse_duration_ms ? `${h.parse_duration_ms}ms` : '-'}
                                        </TableCell>
                                        <TableCell>{h.total_lines ?? '-'}</TableCell>
                                        <TableCell>
                                            {h.confidence_avg
                                                ? `${Math.round(h.confidence_avg * 100)}%`
                                                : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {new Date(h.performed_at).toLocaleString('ko-KR')}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </TabsContent>

                <TabsContent value="files">
                    {po.files.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            첨부파일이 없습니다.
                        </p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>파일명</TableHead>
                                    <TableHead>크기</TableHead>
                                    <TableHead>유형</TableHead>
                                    <TableHead>업로드일</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {po.files.map((f) => (
                                    <TableRow key={f.id}>
                                        <TableCell className="font-medium">{f.file_name}</TableCell>
                                        <TableCell>{(f.file_size / 1024).toFixed(1)} KB</TableCell>
                                        <TableCell>{f.mime_type}</TableCell>
                                        <TableCell>
                                            {new Date(f.uploaded_at).toLocaleString('ko-KR')}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
