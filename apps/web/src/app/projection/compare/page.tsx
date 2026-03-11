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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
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
    const [_loading, setLoading] = useState(true);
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
            .select(
                'projected_quantity, brand, plan_month, products(canonical_name), seasons(code)',
            )
            .order('plan_month', { ascending: false });

        const rows: ComparisonRow[] = (projections || []).map((p) => {
            const row = p as Record<string, unknown>;
            const projected = Number(row.projected_quantity) || 0;
            const actual = 0;
            const diff = actual - projected;
            const diffPct = projected > 0 ? (diff / projected) * 100 : 0;
            return {
                product_name:
                    (row.products as Record<string, string> | null)?.canonical_name || '-',
                season_code: (row.seasons as Record<string, string> | null)?.code || '-',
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

    const comparisonColumns: ColumnDef<ComparisonRow>[] = [
        {
            accessorKey: 'product_name',
            header: '제품명',
            cell: ({ row }) => <span className="font-medium">{row.original.product_name}</span>,
        },
        {
            accessorKey: 'season_code',
            header: '시즌',
            cell: ({ row }) => <Badge variant="outline">{row.original.season_code}</Badge>,
        },
        {
            accessorKey: 'projected_qty',
            header: '예측 수량',
            cell: ({ row }) => (
                <span className="text-right block">
                    {row.original.projected_qty.toLocaleString()}
                </span>
            ),
        },
        {
            accessorKey: 'actual_qty',
            header: '실제 수량',
            cell: ({ row }) => (
                <span className="text-right block">{row.original.actual_qty.toLocaleString()}</span>
            ),
        },
        {
            accessorKey: 'diff',
            header: '차이',
            cell: ({ row }) => {
                const r = row.original;
                return (
                    <span
                        className={`text-right block ${r.diff > 0 ? 'text-green-600' : r.diff < 0 ? 'text-red-600' : ''}`}
                    >
                        {r.diff > 0 ? '+' : ''}
                        {r.diff.toLocaleString()}
                    </span>
                );
            },
        },
        {
            accessorKey: 'diff_pct',
            header: '차이율',
            cell: ({ row }) => {
                const r = row.original;
                return (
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
                );
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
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

            <Tabs value={tab} onValueChange={setTab} className="flex-1 min-h-0 flex flex-col">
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

                <TabsContent value="compare" className="flex-1 min-h-0 flex flex-col">
                    <div className="flex gap-3 mb-3 shrink-0">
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
                    <div className="flex-1 min-h-0">
                        <VirtualDataTable data={filtered} columns={comparisonColumns} />
                    </div>
                </TabsContent>

                <TabsContent value="trends" className="flex-1 min-h-0 overflow-auto">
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
