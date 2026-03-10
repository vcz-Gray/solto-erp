'use client';

import { useState, useEffect } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@solto/ui';
import { getCEOBSSummary } from '@/actions/bs';
import { formatNumber } from '@/lib/format';
import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react';

/** SPEC-05 Task 5.1: CEO B&S 요약 뷰 */
export default function CEOBSPage() {
    const [region, setRegion] = useState('ALL');
    const [summary, setSummary] = useState<Awaited<ReturnType<typeof getCEOBSSummary>> | null>(
        null,
    );
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [region]);

    async function loadData() {
        setLoading(true);
        const data = await getCEOBSSummary({ region: region !== 'ALL' ? region : undefined });
        setSummary(data);
        setLoading(false);
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">CEO B&S 요약</h1>
                <Select value={region} onValueChange={setRegion}>
                    <SelectTrigger className="w-40">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="KOREA">한국</SelectItem>
                        <SelectItem value="VIETNAM">베트남</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {loading ? (
                <div className="text-center py-12 text-muted-foreground">로딩 중...</div>
            ) : summary ? (
                <>
                    <div className="grid grid-cols-4 gap-4">
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <DollarSign className="h-4 w-4" />총 매입
                                </div>
                                <p className="text-2xl font-bold mt-1">
                                    ₩{formatNumber(summary.totalBuying)}
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <DollarSign className="h-4 w-4" />총 매출
                                </div>
                                <p className="text-2xl font-bold mt-1">
                                    ₩{formatNumber(summary.totalSelling)}
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    {summary.profit >= 0 ? (
                                        <TrendingUp className="h-4 w-4 text-green-600" />
                                    ) : (
                                        <TrendingDown className="h-4 w-4 text-red-600" />
                                    )}
                                    이익
                                </div>
                                <p
                                    className={`text-2xl font-bold mt-1 ${summary.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}
                                >
                                    ₩{formatNumber(summary.profit)}
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <BarChart3 className="h-4 w-4" />
                                    이익률
                                </div>
                                <p className="text-2xl font-bold mt-1">{summary.profitRate}%</p>
                            </CardContent>
                        </Card>
                    </div>

                    <Tabs defaultValue="brand">
                        <TabsList>
                            <TabsTrigger value="brand">브랜드별</TabsTrigger>
                            <TabsTrigger value="region">지역별</TabsTrigger>
                            <TabsTrigger value="trend">월별 추이</TabsTrigger>
                        </TabsList>
                        <TabsContent value="brand">
                            <Card>
                                <CardContent className="pt-6">
                                    <div className="space-y-3">
                                        {summary.byBrand.map((b) => (
                                            <div
                                                key={b.brand}
                                                className="flex items-center justify-between border-b pb-2"
                                            >
                                                <span className="font-medium">{b.brand}</span>
                                                <div className="flex gap-6 text-sm">
                                                    <span>매입: ₩{formatNumber(b.buying)}</span>
                                                    <span>매출: ₩{formatNumber(b.selling)}</span>
                                                    <span
                                                        className={
                                                            b.profit >= 0
                                                                ? 'text-green-600'
                                                                : 'text-red-600'
                                                        }
                                                    >
                                                        이익: ₩{formatNumber(b.profit)}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="region">
                            <Card>
                                <CardContent className="pt-6">
                                    <div className="space-y-3">
                                        {summary.byRegion.map((r) => (
                                            <div
                                                key={r.region}
                                                className="flex items-center justify-between border-b pb-2"
                                            >
                                                <span className="font-medium">
                                                    {r.region === 'KOREA'
                                                        ? '한국'
                                                        : r.region === 'VIETNAM'
                                                          ? '베트남'
                                                          : r.region}
                                                </span>
                                                <div className="flex gap-6 text-sm">
                                                    <span>매입: ₩{formatNumber(r.buying)}</span>
                                                    <span>매출: ₩{formatNumber(r.selling)}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="trend">
                            <Card>
                                <CardContent className="pt-6">
                                    <div className="space-y-3">
                                        {summary.monthlyTrend.map((m) => (
                                            <div
                                                key={m.month}
                                                className="flex items-center justify-between border-b pb-2"
                                            >
                                                <span className="font-medium">{m.month}</span>
                                                <div className="flex gap-6 text-sm">
                                                    <span>매입: ₩{formatNumber(m.buying)}</span>
                                                    <span>매출: ₩{formatNumber(m.selling)}</span>
                                                    <span
                                                        className={
                                                            m.selling - m.buying >= 0
                                                                ? 'text-green-600'
                                                                : 'text-red-600'
                                                        }
                                                    >
                                                        이익: ₩{formatNumber(m.selling - m.buying)}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </>
            ) : null}
        </div>
    );
}
