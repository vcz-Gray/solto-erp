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
    Area,
    AreaChart,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui';

interface MonthlyData {
    month: number;
    buying: number;
    selling: number;
    margin: number;
    count: number;
}

export default function BSReportCharts({ monthly }: { monthly: MonthlyData[] }) {
    const chartData = monthly.map((m) => ({
        name: `${m.month}월`,
        매입: m.buying,
        매출: m.selling,
        마진: m.margin,
        건수: m.count,
    }));

    const fmt = (n: number) => {
        if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
        if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
        return String(n);
    };

    return (
        <div className="grid gap-4 lg:grid-cols-2">
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">월별 매입/매출</CardTitle>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={fmt} />
                            <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="매입" fill="#ef4444" />
                            <Bar dataKey="매출" fill="#3b82f6" />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">월별 마진 추이</CardTitle>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={fmt} />
                            <Tooltip formatter={(v: unknown) => Number(v).toLocaleString()} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Line type="monotone" dataKey="마진" stroke="#22c55e" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    );
}

/** 환율 이력 차트 (SPEC-05 Task 7.3) */
export function ExchangeRateChart({ data }: { data: Array<{ date: string; rate: number }> }) {
    if (!data || data.length === 0) return null;

    const chartData = data.map((d) => ({
        date: d.date.slice(5), // MM-DD
        rate: d.rate,
    }));

    const rates = data.map((d) => d.rate);
    const minRate = Math.floor(Math.min(...rates) / 10) * 10;
    const maxRate = Math.ceil(Math.max(...rates) / 10) * 10;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm">USD/KRW 환율 추이</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                        <YAxis
                            tick={{ fontSize: 10 }}
                            domain={[minRate, maxRate]}
                            tickFormatter={(v) => `₩${v.toLocaleString()}`}
                        />
                        <Tooltip
                            formatter={(v: unknown) => [
                                `₩${Number(v).toLocaleString()}`,
                                'USD/KRW',
                            ]}
                        />
                        <Area
                            type="monotone"
                            dataKey="rate"
                            stroke="#3b82f6"
                            fill="#93c5fd"
                            fillOpacity={0.3}
                            strokeWidth={2}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
