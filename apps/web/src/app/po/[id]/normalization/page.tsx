'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    VirtualDataTable,
    Skeleton,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { normalizePoDescriptions, classifyPoProducts } from '@/actions/po';
import { LoadingButton } from '@/components/loading-button';
import { CheckCircle, AlertTriangle, HelpCircle, RefreshCw } from 'lucide-react';

interface ExistingProduct {
    lineId: string;
    productName: string;
    productId: string;
}

interface NewProduct {
    lineId: string;
    rawDescription: string;
}

/** SPEC-02 Task 8.1-8.2: PO Description 정규화 자동 연동 + 결과 통합 표시 */
export default function PONormalizationPage() {
    const params = useParams();
    const poId = params.id as string;
    const [loading, setLoading] = useState(false);
    const [normalizeResult, setNormalizeResult] = useState<{
        normalized: number;
        matched: number;
        unmatched: number;
    } | null>(null);
    const [classifyResult, setClassifyResult] = useState<{
        existing: ExistingProduct[];
        newProducts: NewProduct[];
    } | null>(null);
    const [classifyLoading, setClassifyLoading] = useState(true);

    const loadClassification = useCallback(async () => {
        setClassifyLoading(true);
        const res = await classifyPoProducts(poId);
        if (res.success && res.data) setClassifyResult(res.data);
        setClassifyLoading(false);
    }, [poId]);

    useEffect(() => {
        loadClassification();
    }, [loadClassification]);

    async function handleNormalize() {
        setLoading(true);
        const res = await normalizePoDescriptions(poId);
        if (res.success && res.data) {
            setNormalizeResult(res.data);
            toast.success(
                `정규화 완료: ${res.data.matched}건 매칭, ${res.data.unmatched}건 미매칭`,
            );
            loadClassification();
        } else if (!res.success) {
            toast.error(res.message || '정규화 실패');
        }
        setLoading(false);
    }

    const existingColumns: ColumnDef<ExistingProduct>[] = [
        {
            accessorKey: 'lineId',
            header: '라인 ID',
            cell: ({ row }) => (
                <span className="font-mono text-xs">{row.original.lineId.slice(0, 8)}</span>
            ),
        },
        { accessorKey: 'productName', header: '제품명' },
        { id: 'status', header: '상태', cell: () => <Badge variant="secondary">기존</Badge> },
    ];

    const newProductColumns: ColumnDef<NewProduct>[] = [
        {
            accessorKey: 'lineId',
            header: '라인 ID',
            cell: ({ row }) => (
                <span className="font-mono text-xs">{row.original.lineId.slice(0, 8)}</span>
            ),
        },
        { accessorKey: 'rawDescription', header: 'Raw Description' },
        { id: 'status', header: '상태', cell: () => <Badge variant="destructive">신규</Badge> },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">PO Description 정규화</h1>
                <LoadingButton onClick={handleNormalize} loading={loading}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    정규화 실행
                </LoadingButton>
            </div>

            {normalizeResult && (
                <div className="grid grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold">{normalizeResult.normalized}</p>
                            <p className="text-sm text-muted-foreground">처리 건수</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold text-green-600">
                                {normalizeResult.matched}
                            </p>
                            <p className="text-sm text-muted-foreground">매칭 성공</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-2xl font-bold text-orange-600">
                                {normalizeResult.unmatched}
                            </p>
                            <p className="text-sm text-muted-foreground">미매칭</p>
                        </CardContent>
                    </Card>
                </div>
            )}

            <Tabs defaultValue="classify">
                <TabsList>
                    <TabsTrigger value="classify">신규/기존 분류</TabsTrigger>
                </TabsList>
                <TabsContent value="classify">
                    {classifyLoading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-10 w-full" />
                            ))}
                        </div>
                    ) : classifyResult ? (
                        <div className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <CheckCircle className="h-5 w-5 text-green-600" />
                                        기존 제품 ({classifyResult.existing.length}건)
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <VirtualDataTable
                                        data={classifyResult.existing}
                                        columns={existingColumns}
                                    />
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <AlertTriangle className="h-5 w-5 text-orange-600" />
                                        신규 제품 ({classifyResult.newProducts.length}건)
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <VirtualDataTable
                                        data={classifyResult.newProducts}
                                        columns={newProductColumns}
                                    />
                                </CardContent>
                            </Card>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center py-12 text-muted-foreground">
                            <HelpCircle className="mr-2 h-5 w-5" />
                            분류 데이터를 불러올 수 없습니다
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
