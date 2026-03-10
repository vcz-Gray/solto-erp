'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Skeleton, Badge } from '@solto/ui';
import { ShoppingCart, Truck, Package, AlertTriangle, DollarSign, Clock } from 'lucide-react';
import { getDashboardKPI, type DashboardKPI } from '@/actions/dashboard';
import { RoleDashboardCharts } from '@/components/dashboard-role-charts';
import { TodoWidget, AIInsightWidget } from '@/components/dashboard-widgets';

function KPICard({
    title,
    value,
    icon: Icon,
    description,
    variant,
}: {
    title: string;
    value: string | number;
    icon: React.ElementType;
    description?: string;
    variant?: 'default' | 'warning' | 'danger';
}) {
    const colorClass =
        variant === 'danger'
            ? 'text-destructive'
            : variant === 'warning'
              ? 'text-orange-600'
              : 'text-primary';
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <Icon className={`size-4 ${colorClass}`} />
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-bold ${colorClass}`}>
                    {typeof value === 'number' ? value.toLocaleString() : value}
                </div>
                {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
            </CardContent>
        </Card>
    );
}

function KPISkeleton() {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="size-4" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3 w-32 mt-2" />
            </CardContent>
        </Card>
    );
}

export default function DashboardPage() {
    const [kpi, setKpi] = useState<DashboardKPI | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getDashboardKPI().then((data) => {
            setKpi(data);
            setLoading(false);
        });
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-lg font-semibold">대시보드</h1>
                <p className="text-sm text-muted-foreground">솔토 ERP 현황 요약</p>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {loading ? (
                    Array.from({ length: 8 }).map((_, i) => <KPISkeleton key={i} />)
                ) : kpi ? (
                    <>
                        <KPICard
                            title="전체 오더"
                            value={kpi.totalOrders}
                            icon={ShoppingCart}
                            description="활성 오더 라인 수"
                        />
                        <KPICard
                            title="출고 완료"
                            value={kpi.totalShipped}
                            icon={Truck}
                            description="출고 수량 합계"
                        />
                        <KPICard
                            title="미출고 잔량"
                            value={kpi.openBalance}
                            icon={Package}
                            description="Open Q'ty 합계"
                            variant={kpi.openBalance > 0 ? 'warning' : 'default'}
                        />
                        <KPICard
                            title="미처리 PO"
                            value={kpi.pendingPO}
                            icon={Clock}
                            description="파싱 대기 PO"
                            variant={kpi.pendingPO > 0 ? 'warning' : 'default'}
                        />
                        <KPICard
                            title="미수금"
                            value={`$${kpi.receivableTotal.toLocaleString()}`}
                            icon={DollarSign}
                            description="미수금 잔액"
                        />
                        <KPICard
                            title="미지급금"
                            value={`$${kpi.payableTotal.toLocaleString()}`}
                            icon={DollarSign}
                            description="미지급금 잔액"
                        />
                        <KPICard
                            title="연체"
                            value={kpi.overdueCount}
                            icon={AlertTriangle}
                            description="연체 건수"
                            variant={kpi.overdueCount > 0 ? 'danger' : 'default'}
                        />
                        <KPICard
                            title="이상 데이터"
                            value={kpi.pendingAnomaly}
                            icon={AlertTriangle}
                            description="미처리 이상 건수"
                            variant={kpi.pendingAnomaly > 0 ? 'warning' : 'default'}
                        />
                    </>
                ) : null}
            </div>

            {/* Charts (SPEC-10 Task 4) */}
            <RoleDashboardCharts role="admin" />

            {/* Widgets (SPEC-10 Task 5) */}
            <div className="grid gap-4 md:grid-cols-2">
                <TodoWidget />
                <AIInsightWidget />
            </div>

            {/* Recent Activity placeholder */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">최근 활동</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        최근 활동 내역이 여기에 표시됩니다.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
