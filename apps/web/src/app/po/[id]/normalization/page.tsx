'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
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
} from '@solto/ui';
import { toast } from 'sonner';
import { normalizePoDescriptions, classifyPoProducts } from '@/actions/po';
import { LoadingButton } from '@/components/loading-button';
import { CheckCircle, AlertTriangle, HelpCircle, RefreshCw } from 'lucide-react';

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
        existing: Array<{ lineId: string; productName: string; productId: string }>;
        newProducts: Array<{ lineId: string; rawDescription: string }>;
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
        } else {
            toast.error(res.message || '정규화 실패');
        }
        setLoading(false);
    }

    return (
        <div className="space-y-6 p-6">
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
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>라인 ID</TableHead>
                                                <TableHead>제품명</TableHead>
                                                <TableHead>상태</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {classifyResult.existing.map((item) => (
                                                <TableRow key={item.lineId}>
                                                    <TableCell className="font-mono text-xs">
                                                        {item.lineId.slice(0, 8)}
                                                    </TableCell>
                                                    <TableCell>{item.productName}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary">기존</Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {classifyResult.existing.length === 0 && (
                                                <TableRow>
                                                    <TableCell
                                                        colSpan={3}
                                                        className="text-center text-muted-foreground"
                                                    >
                                                        기존 제품 매칭 없음
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <AlertTriangle className="h-5 w-5 text-orange-600" />
                                        신규 제품 ({classifyResult.newProducts.length}건)
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>라인 ID</TableHead>
                                                <TableHead>Raw Description</TableHead>
                                                <TableHead>상태</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {classifyResult.newProducts.map((item) => (
                                                <TableRow key={item.lineId}>
                                                    <TableCell className="font-mono text-xs">
                                                        {item.lineId.slice(0, 8)}
                                                    </TableCell>
                                                    <TableCell>{item.rawDescription}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="destructive">신규</Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {classifyResult.newProducts.length === 0 && (
                                                <TableRow>
                                                    <TableCell
                                                        colSpan={3}
                                                        className="text-center text-muted-foreground"
                                                    >
                                                        신규 제품 없음
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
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
