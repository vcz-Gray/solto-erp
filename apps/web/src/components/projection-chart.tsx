'use client';

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    LineChart,
    Line,
    ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui';

export interface ProjectionVsActual {
    label: string;
    projected: number;
    actual: number;
    diff: number;
    diffPercent: number;
}

export interface AccuracyTrend {
    season: string;
    accuracy: number;
}

export function ProjectionComparisonChart({ data }: { data: ProjectionVsActual[] }) {
    const fmt = (n: number) => {
        if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(0)}K`;
        return String(n);
    };

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm">Projection vs 실제 오더</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={fmt} />
                        <Tooltip
                            formatter={(v, name) => [
                                Number(v).toLocaleString(),
                                name === 'projected' ? '예측' : name === 'actual' ? '실적' : '차이',
                            ]}
                        />
                        <Legend
                            wrapperStyle={{ fontSize: 11 }}
                            formatter={(v) =>
                                v === 'projected' ? '예측' : v === 'actual' ? '실적' : '차이'
                            }
                        />
                        <Bar dataKey="projected" fill="#93c5fd" />
                        <Bar dataKey="actual" fill="#3b82f6" />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function ProjectionDiffChart({ data }: { data: ProjectionVsActual[] }) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm">예측 대비 차이율 (%)</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `${v}%`} />
                        <Tooltip
                            formatter={(v: unknown) => [`${Number(v).toFixed(1)}%`, '차이율']}
                        />
                        <ReferenceLine y={0} stroke="#666" />
                        <ReferenceLine y={20} stroke="#ef4444" strokeDasharray="3 3" label="±20%" />
                        <ReferenceLine y={-20} stroke="#ef4444" strokeDasharray="3 3" />
                        <Bar
                            dataKey="diffPercent"
                            fill="#f59e0b"
                            label={{
                                position: 'top',
                                fontSize: 9,
                                formatter: (v: unknown) =>
                                    `${Number(v) > 0 ? '+' : ''}${Number(v).toFixed(0)}%`,
                            }}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function AccuracyTrendChart({ data }: { data: AccuracyTrend[] }) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm">시즌별 예측 정확도 추이</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="season" tick={{ fontSize: 10 }} />
                        <YAxis
                            tick={{ fontSize: 10 }}
                            domain={[0, 100]}
                            tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip
                            formatter={(v: unknown) => [`${Number(v).toFixed(1)}%`, '정확도']}
                        />
                        <Line
                            type="monotone"
                            dataKey="accuracy"
                            stroke="#22c55e"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                        />
                        <ReferenceLine
                            y={80}
                            stroke="#f59e0b"
                            strokeDasharray="3 3"
                            label="목표 80%"
                        />
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
