'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui';
import {
    getBrandKPIs,
    getMonthlyTrend,
    type BrandKPI,
    type MonthlyTrend,
} from '@/actions/dashboard';

// ─── Brand Sales Chart (S-05) ────────────────────────────────────────────────

export function BrandSalesChart() {
    const [data, setData] = useState<BrandKPI[]>([]);
    useEffect(() => {
        getBrandKPIs().then(setData);
    }, []);

    const maxValue = Math.max(
        ...data.map((d) => d.receivable || 0),
        ...data.map((d) => d.payable || 0),
        1,
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">브랜드별 매출/매입</CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">데이터 없음</p>
                ) : (
                    <div className="space-y-4">
                        {data.map((d) => (
                            <div key={d.brand} className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-medium">{d.brand}</span>
                                    <span className="text-muted-foreground">
                                        {d.totalOrders || 0}건
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs w-8 text-muted-foreground">
                                            매출
                                        </span>
                                        <div className="flex-1 bg-muted rounded-full h-3">
                                            <div
                                                className="h-full bg-blue-500 rounded-full"
                                                style={{
                                                    width: `${((d.receivable || 0) / maxValue) * 100}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="text-xs w-24 text-right">
                                            ${(d.receivable || 0).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs w-8 text-muted-foreground">
                                            매입
                                        </span>
                                        <div className="flex-1 bg-muted rounded-full h-3">
                                            <div
                                                className="h-full bg-green-500 rounded-full"
                                                style={{
                                                    width: `${((d.payable || 0) / maxValue) * 100}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="text-xs w-24 text-right">
                                            ${(d.payable || 0).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ─── Monthly Trend Chart (S-06) ──────────────────────────────────────────────

export function MonthlyTrendChart() {
    const [data, setData] = useState<MonthlyTrend[]>([]);
    useEffect(() => {
        getMonthlyTrend().then(setData);
    }, []);

    const maxVal = Math.max(...data.map((d) => Math.max(d.orders, d.shipped)), 1);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">월간 오더/출고 추이</CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">데이터 없음</p>
                ) : (
                    <div className="space-y-3">
                        {data.slice(-6).map((d) => (
                            <div key={d.month} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium">{d.month}</span>
                                    <span className="text-muted-foreground">
                                        오더 {d.orders} / 출고 {d.shipped}
                                    </span>
                                </div>
                                <div className="flex gap-1 h-4">
                                    <div
                                        className="bg-blue-400 rounded"
                                        style={{ width: `${(d.orders / maxVal) * 50}%` }}
                                        title={`오더: ${d.orders}`}
                                    />
                                    <div
                                        className="bg-green-400 rounded"
                                        style={{ width: `${(d.shipped / maxVal) * 50}%` }}
                                        title={`출고: ${d.shipped}`}
                                    />
                                </div>
                            </div>
                        ))}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                            <div className="flex items-center gap-1">
                                <div className="w-3 h-3 bg-blue-400 rounded" />
                                오더
                            </div>
                            <div className="flex items-center gap-1">
                                <div className="w-3 h-3 bg-green-400 rounded" />
                                출고
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ─── Factory Production Chart (S-08) ─────────────────────────────────────────

export function FactoryProductionChart() {
    const [data, setData] = useState<Array<{ name: string; count: number }>>([]);

    useEffect(() => {
        import('@/actions/shipment').then((mod) => {
            mod.getShipmentDashboardByFactory().then((factories) => {
                setData(factories.map((f) => ({ name: f.factory_name, count: f.totalQuantity })));
            });
        });
    }, []);

    const total = data.reduce((s, d) => s + d.count, 0) || 1;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">공장별 생산 비중</CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">데이터 없음</p>
                ) : (
                    <div className="space-y-2">
                        {data.map((d, i) => {
                            const pct = Math.round((d.count / total) * 100);
                            const colors = [
                                'bg-blue-500',
                                'bg-green-500',
                                'bg-orange-500',
                                'bg-purple-500',
                                'bg-pink-500',
                            ];
                            return (
                                <div key={d.name} className="flex items-center gap-3">
                                    <div
                                        className={`w-3 h-3 rounded-full ${colors[i % colors.length]}`}
                                    />
                                    <span className="text-sm flex-1">{d.name}</span>
                                    <span className="text-sm font-mono">{pct}%</span>
                                    <span className="text-xs text-muted-foreground w-20 text-right">
                                        {d.count.toLocaleString()}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ─── Delivery Compliance Chart (S-09, Task 4.4) ─────────────────────────────

export function DeliveryComplianceChart() {
    const [data, setData] = useState<
        Array<{ month: string; total: number; onTime: number; rate: number }>
    >([]);
    useEffect(() => {
        import('@/actions/dashboard').then((mod) => {
            mod.getDeliveryComplianceData().then(setData);
        });
    }, []);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">납기 준수율 추이</CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">데이터 없음</p>
                ) : (
                    <div className="space-y-3">
                        {data.map((d) => (
                            <div key={d.month} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium">{d.month}</span>
                                    <span
                                        className={
                                            d.rate >= 90
                                                ? 'text-green-600'
                                                : d.rate >= 70
                                                  ? 'text-orange-600'
                                                  : 'text-red-600'
                                        }
                                    >
                                        {d.rate}%
                                    </span>
                                </div>
                                <div className="bg-muted rounded-full h-3">
                                    <div
                                        className={`h-full rounded-full ${d.rate >= 90 ? 'bg-green-500' : d.rate >= 70 ? 'bg-orange-500' : 'bg-red-500'}`}
                                        style={{ width: `${d.rate}%` }}
                                    />
                                </div>
                                <div className="text-[10px] text-muted-foreground">
                                    {d.onTime}/{d.total}건 준수
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ─── Open Balance Trend Chart (S-10, Task 4.5) ──────────────────────────────

export function OpenBalanceTrendChart() {
    const [data, setData] = useState<Array<{ month: string; openBalance: number }>>([]);
    useEffect(() => {
        import('@/actions/dashboard').then((mod) => {
            mod.getOpenBalanceTrend().then(setData);
        });
    }, []);

    const maxVal = Math.max(...data.map((d) => d.openBalance), 1);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">미출고 잔량 추이</CardTitle>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">데이터 없음</p>
                ) : (
                    <div className="space-y-3">
                        {data.map((d) => (
                            <div key={d.month} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium">{d.month}</span>
                                    <span className="text-muted-foreground">
                                        {d.openBalance.toLocaleString()}
                                    </span>
                                </div>
                                <div className="bg-muted rounded-full h-3">
                                    <div
                                        className="h-full bg-amber-500 rounded-full"
                                        style={{ width: `${(d.openBalance / maxVal) * 100}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// ─── Role-based Dashboard ────────────────────────────────────────────────────

export function RoleDashboardCharts({ role: _role }: { role: string }) {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <BrandSalesChart />
            <MonthlyTrendChart />
            <FactoryProductionChart />
            <DeliveryComplianceChart />
            <OpenBalanceTrendChart />
        </div>
    );
}
