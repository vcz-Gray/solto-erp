'use client';

import { useState, useEffect } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { formatNumber, formatDate } from '@/lib/format';
import { FileText, Download, Send, Eye } from 'lucide-react';

/** SPEC-08 Task 4.2-4.4: CEO 리포트 + PDF/Excel 생성 + 미리보기 UI */
export default function ReportPreviewPage() {
    const [reportType, setReportType] = useState<'daily' | 'ceo'>('daily');
    const [reportData, setReportData] = useState<Record<string, unknown> | null>(null);
    const [loading, setLoading] = useState(false);

    async function generateReport() {
        setLoading(true);
        const supabase = createClient();
        const today = new Date().toISOString().split('T')[0] ?? '';

        if (reportType === 'daily') {
            // 당일 출고 현황
            const { data: shipments } = await supabase
                .from('shipments')
                .select('*')
                .eq('shipment_date', today)
                .eq('status', 'CONFIRMED');

            // 미출고 잔량
            const { count: pendingCount } = await supabase
                .from('order_lines')
                .select('*', { count: 'exact', head: true })
                .gt('open_quantity', 0)
                .is('deleted_at', null);

            // PO 접수 현황
            const { count: poCount } = await supabase
                .from('purchase_orders')
                .select('*', { count: 'exact', head: true })
                .eq('received_date', today);

            setReportData({
                type: 'daily',
                date: today,
                shipments: shipments?.length || 0,
                pendingOrders: pendingCount || 0,
                newPOs: poCount || 0,
            });
        } else {
            // CEO 리포트: B&S 요약
            const { data: bsData } = await supabase
                .from('buying_selling')
                .select('buying_amount, selling_amount, brand, region')
                .is('deleted_at', null);

            const totalBuying = (bsData || []).reduce(
                (s, r) => s + (Number((r as Record<string, unknown>).buying_amount) || 0),
                0,
            );
            const totalSelling = (bsData || []).reduce(
                (s, r) => s + (Number((r as Record<string, unknown>).selling_amount) || 0),
                0,
            );

            // 연체 현황
            const { count: overdueCount } = await supabase
                .from('accounts_payable')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'OVERDUE');

            setReportData({
                type: 'ceo',
                date: today,
                totalBuying,
                totalSelling,
                profit: totalSelling - totalBuying,
                overdueCount: overdueCount || 0,
            });
        }
        setLoading(false);
    }

    async function handleExportExcel() {
        if (!reportData) return;
        try {
            const { utils, writeFile } = await import('xlsx');
            const ws = utils.json_to_sheet([reportData]);
            const wb = utils.book_new();
            utils.book_append_sheet(wb, ws, '리포트');
            writeFile(wb, `${reportType}_report_${reportData.date}.xlsx`);
            toast.success('Excel 다운로드 완료');
        } catch {
            toast.error('Excel 생성 실패');
        }
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <Eye className="h-6 w-6" />
                    리포트 미리보기
                </h1>
                <div className="flex gap-2">
                    <Select
                        value={reportType}
                        onValueChange={(v) => setReportType(v as 'daily' | 'ceo')}
                    >
                        <SelectTrigger className="w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="daily">데일리 리포트</SelectItem>
                            <SelectItem value="ceo">CEO 리포트</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button onClick={generateReport} disabled={loading}>
                        <FileText className="mr-2 h-4 w-4" />
                        생성
                    </Button>
                </div>
            </div>

            {reportData && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle>
                                {reportData.type === 'daily' ? '데일리 리포트' : 'CEO 리포트'} —{' '}
                                {reportData.date as string}
                            </CardTitle>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={handleExportExcel}>
                                    <Download className="mr-2 h-4 w-4" />
                                    Excel
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {reportData.type === 'daily' ? (
                            <div className="grid grid-cols-3 gap-4">
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p className="text-3xl font-bold">
                                            {reportData.shipments as number}
                                        </p>
                                        <p className="text-sm text-muted-foreground">당일 출고</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p className="text-3xl font-bold">
                                            {reportData.pendingOrders as number}
                                        </p>
                                        <p className="text-sm text-muted-foreground">미출고 잔량</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p className="text-3xl font-bold">
                                            {reportData.newPOs as number}
                                        </p>
                                        <p className="text-sm text-muted-foreground">신규 PO</p>
                                    </CardContent>
                                </Card>
                            </div>
                        ) : (
                            <div className="grid grid-cols-4 gap-4">
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p className="text-2xl font-bold">
                                            ${formatNumber(reportData.totalBuying as number)}
                                        </p>
                                        <p className="text-sm text-muted-foreground">총 매입</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p className="text-2xl font-bold">
                                            ${formatNumber(reportData.totalSelling as number)}
                                        </p>
                                        <p className="text-sm text-muted-foreground">총 매출</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p
                                            className={`text-2xl font-bold ${(reportData.profit as number) >= 0 ? 'text-green-600' : 'text-red-600'}`}
                                        >
                                            ${formatNumber(reportData.profit as number)}
                                        </p>
                                        <p className="text-sm text-muted-foreground">이익</p>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6 text-center">
                                        <p className="text-2xl font-bold text-orange-600">
                                            {reportData.overdueCount as number}
                                        </p>
                                        <p className="text-sm text-muted-foreground">연체 건수</p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
