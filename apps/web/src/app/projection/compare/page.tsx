'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Input,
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
import { BarChart3, Download, TrendingUp, AlertTriangle } from 'lucide-react';

interface ComparisonRow {
    product_name: string;
    season_code: string;
    projected_qty: number;
    actual_qty: number;
    diff: number;
    diff_pct: number;
}

interface AccuracyTrend {
    season: string;
    accuracy: number;
    total_projected: number;
    total_actual: number;
}

export default function ProjectionComparePage() {
    const [comparisons, setComparisons] = useState<ComparisonRow[]>([]);
    const [trends, setTrends] = useState<AccuracyTrend[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('compare');
    const [seasonFilter, setSeasonFilter] = useState('ALL');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const supabase = createClient();

        // Load projections
        const { data: projections } = await supabase
            .from('projections')
            .select('product_name, season_code, projected_quantity, actual_quantity')
            .order('season_code', { ascending: false });

        const rows: ComparisonRow[] = (projections || []).map((p) => {
            const projected = Number(p.projected_quantity) || 0;
            const actual = Number(p.actual_quantity) || 0;
            const diff = actual - projected;
            const diffPct = projected > 0 ? (diff / projected) * 100 : 0;
            return {
                product_name: p.product_name || '-',
                season_code: p.season_code || '-',
                projected_qty: projected,
                actual_qty: actual,
                diff,
                diff_pct: Math.round(diffPct * 10) / 10,
            };
        });
        setComparisons(rows);

        // Calculate accuracy trends by season
        const seasonMap = new Map<string, { projected: number; actual: number }>();
        rows.forEach((r) => {
            const existing = seasonMap.get(r.season_code) || { projected: 0, actual: 0 };
            existing.projected += r.projected_qty;
            existing.actual += r.actual_qty;
            seasonMap.set(r.season_code, existing);
        });
        setTrends(
            Array.from(seasonMap.entries()).map(([season, v]) => ({
                season,
                accuracy:
                    v.projected > 0
                        ? Math.round((1 - Math.abs(v.actual - v.projected) / v.projected) * 100)
                        : 0,
                total_projected: v.projected,
                total_actual: v.actual,
            })),
        );

        setLoading(false);
    };

    const filtered = comparisons.filter(
        (c) => seasonFilter === 'ALL' || c.season_code === seasonFilter,
    );
    const seasons = [...new Set(comparisons.map((c) => c.season_code).filter(Boolean))] as string[];

    const handleExport = () => {
        const csv = ['제품명,시즌,예측수량,실제수량,차이,차이율(%)'];
        filtered.forEach((r) =>
            csv.push(
                `${r.product_name},${r.season_code},${r.projected_qty},${r.actual_qty},${r.diff},${r.diff_pct}`,
            ),
        );
        const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `projection_compare_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        toast.success('Excel 내보내기 완료');
    };

    const alertRows = filtered.filter((r) => Math.abs(r.diff_pct) >= 20);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Projection vs 실제 오더 비교</h1>
                <Button variant="outline" onClick={handleExport}>
                    <Download className="size-4 mr-2" />
                    Excel 내보내기
                </Button>
            </div>

            {alertRows.length > 0 && (
                <Card className="border-orange-200 bg-orange-50">
                    <CardContent className="py-3">
                        <div className="flex items-center gap-2 text-orange-700 text-sm">
                            <AlertTriangle className="size-4" />
                            <span>
                                {alertRows.length}건의 제품이 예측 대비 ±20% 이상 차이를 보이고
                                있습니다.
                            </span>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="compare">
                        <BarChart3 className="size-4 mr-1" />
                        비교표
                    </TabsTrigger>
                    <TabsTrigger value="trends">
                        <TrendingUp className="size-4 mr-1" />
                        정확도 추이
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="compare">
                    <div className="flex gap-3 mb-4">
                        <Select value={seasonFilter} onValueChange={setSeasonFilter}>
                            <SelectTrigger className="w-40">
                                <SelectValue placeholder="시즌 필터" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">전체 시즌</SelectItem>
                                {seasons.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Card>
                        <CardContent className="p-0">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="p-3 text-left">제품명</th>
                                        <th className="p-3 text-center">시즌</th>
                                        <th className="p-3 text-right">예측 수량</th>
                                        <th className="p-3 text-right">실제 수량</th>
                                        <th className="p-3 text-right">차이</th>
                                        <th className="p-3 text-right">차이율</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((r, i) => (
                                        <tr
                                            key={i}
                                            className={`border-t ${Math.abs(r.diff_pct) >= 20 ? 'bg-orange-50' : ''}`}
                                        >
                                            <td className="p-3 font-medium">{r.product_name}</td>
                                            <td className="p-3 text-center">
                                                <Badge variant="outline">{r.season_code}</Badge>
                                            </td>
                                            <td className="p-3 text-right">
                                                {r.projected_qty.toLocaleString()}
                                            </td>
                                            <td className="p-3 text-right">
                                                {r.actual_qty.toLocaleString()}
                                            </td>
                                            <td className="p-3 text-right">
                                                <span
                                                    className={
                                                        r.diff > 0
                                                            ? 'text-green-600'
                                                            : r.diff < 0
                                                              ? 'text-red-600'
                                                              : ''
                                                    }
                                                >
                                                    {r.diff > 0 ? '+' : ''}
                                                    {r.diff.toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="p-3 text-right">
                                                <Badge
                                                    variant={
                                                        Math.abs(r.diff_pct) >= 20
                                                            ? 'destructive'
                                                            : Math.abs(r.diff_pct) >= 10
                                                              ? 'secondary'
                                                              : 'outline'
                                                    }
                                                >
                                                    {r.diff_pct > 0 ? '+' : ''}
                                                    {r.diff_pct}%
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {filtered.length === 0 && (
                                <p className="text-center text-muted-foreground py-8">
                                    비교 데이터가 없습니다
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="trends">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">시즌별 Projection 정확도</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {trends.map((t) => (
                                    <div key={t.season} className="flex items-center gap-4">
                                        <span className="w-20 text-sm font-medium">{t.season}</span>
                                        <div className="flex-1 bg-muted rounded-full h-4 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${t.accuracy >= 80 ? 'bg-green-500' : t.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                                style={{
                                                    width: `${Math.max(0, Math.min(100, t.accuracy))}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="w-16 text-sm text-right font-mono">
                                            {t.accuracy}%
                                        </span>
                                    </div>
                                ))}
                                {trends.length === 0 && (
                                    <p className="text-center text-muted-foreground py-4">
                                        추이 데이터가 없습니다
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
