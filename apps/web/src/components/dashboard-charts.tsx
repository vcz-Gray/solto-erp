'use client';

import {
    BarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui';
import type { BrandKPI, SeasonKPI, MonthlyTrend } from '@/actions/dashboard';

const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function DashboardCharts({
    trend,
    brandKpis,
    seasonKpis,
}: {
    trend: MonthlyTrend[];
    brandKpis: BrandKPI[];
    seasonKpis: SeasonKPI[];
}) {
    const fmt = (n: number) => {
        if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
        if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
        return String(n);
    };

    return (
        <div className="grid gap-4 lg:grid-cols-2">
            {/* 월별 수주/출고 트렌드 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">월별 수주/출고 트렌드</CardTitle>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={trend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={fmt} />
                            <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="orders" name="수주" fill="#3b82f6" />
                            <Bar dataKey="shipped" name="출고" fill="#22c55e" />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* 월별 매입/매출 트렌드 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">월별 매입/매출</CardTitle>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={trend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={fmt} />
                            <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Line
                                type="monotone"
                                dataKey="buying"
                                name="매입"
                                stroke="#ef4444"
                                strokeWidth={2}
                            />
                            <Line
                                type="monotone"
                                dataKey="selling"
                                name="매출"
                                stroke="#3b82f6"
                                strokeWidth={2}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* 브랜드별 수주 비교 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">브랜드별 수주 현황</CardTitle>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie
                                data={brandKpis.map((b) => ({
                                    name: b.brand,
                                    value: b.totalOrders,
                                }))}
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                                dataKey="value"
                                label={({ name, percent }: { name?: string; percent?: number }) =>
                                    `${name || ''} ${((percent ?? 0) * 100).toFixed(0)}%`
                                }
                            >
                                {brandKpis.map((_, i) => (
                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* 시즌별 현황 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">시즌별 현황</CardTitle>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={seasonKpis.slice(0, 8)} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={fmt} />
                            <YAxis
                                type="category"
                                dataKey="seasonCode"
                                tick={{ fontSize: 10 }}
                                width={80}
                            />
                            <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="totalOrders" name="수주" fill="#3b82f6" />
                            <Bar dataKey="totalShipped" name="출고" fill="#22c55e" />
                            <Bar dataKey="openBalance" name="미출고" fill="#f59e0b" />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    );
}
