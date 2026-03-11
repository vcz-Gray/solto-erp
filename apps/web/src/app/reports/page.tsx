'use client';

import { useState, useEffect } from 'react';
import { getDailyReports } from '@/actions/reports';
import type { DailyReport, ReportFilters, ReportType, ReportStatus } from '@solto/shared';
import {
    Card,
    CardContent,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Input,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const REPORT_TYPE_LABEL: Record<ReportType, string> = {
    MK_DAILY: 'MK 데일리',
    COACH_DAILY: 'Coach 데일리',
};
const STATUS_VARIANT: Record<ReportStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    DRAFT: 'outline',
    GENERATED: 'secondary',
    SENT: 'default',
    FAILED: 'destructive',
};
const STATUS_LABEL: Record<ReportStatus, string> = {
    DRAFT: '초안',
    GENERATED: '생성됨',
    SENT: '발송됨',
    FAILED: '실패',
};

const columns: ColumnDef<DailyReport, unknown>[] = [
    {
        accessorKey: 'report_date',
        header: '날짜',
        cell: ({ row }) => <span className="font-medium">{row.original.report_date}</span>,
    },
    {
        accessorKey: 'report_type',
        header: '유형',
        cell: ({ row }) =>
            REPORT_TYPE_LABEL[row.original.report_type as ReportType] ||
            row.original.report_type ||
            '-',
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => (
            <Badge
                variant={STATUS_VARIANT[(row.original.status ?? 'DRAFT') as ReportStatus]}
                className="text-[10px]"
            >
                {STATUS_LABEL[(row.original.status ?? 'DRAFT') as ReportStatus] ||
                    row.original.status}
            </Badge>
        ),
    },
    {
        accessorKey: 'trigger_type',
        header: '트리거',
        cell: ({ row }) => (row.original.trigger_type === 'SCHEDULED' ? '자동' : '수동'),
    },
    {
        accessorKey: 'generated_at',
        header: '생성 시각',
        cell: ({ row }) =>
            row.original.generated_at
                ? new Date(row.original.generated_at).toLocaleString('ko-KR')
                : '-',
    },
    {
        accessorKey: 'sent_at',
        header: '발송 시각',
        cell: ({ row }) =>
            row.original.sent_at ? new Date(row.original.sent_at).toLocaleString('ko-KR') : '-',
    },
    {
        accessorKey: 'notes',
        header: '비고',
        cell: ({ row }) => (
            <span className="text-gray-400 max-w-[200px] truncate block">
                {row.original.notes || '-'}
            </span>
        ),
    },
];

export default function ReportsPage() {
    const [reports, setReports] = useState<DailyReport[]>([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState<string>('ALL');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    useEffect(() => {
        loadData();
    }, [typeFilter, statusFilter, fromDate, toDate]);

    async function loadData() {
        setLoading(true);
        const filters: ReportFilters = {};
        if (typeFilter !== 'ALL') filters.report_type = typeFilter as ReportType;
        if (statusFilter !== 'ALL') filters.status = statusFilter as ReportStatus;
        if (fromDate) filters.from_date = fromDate;
        if (toDate) filters.to_date = toDate;
        const data = await getDailyReports(filters);
        setReports(data);
        setLoading(false);
    }

    const sentCount = reports.filter((r) => r.status === 'SENT').length;
    const failedCount = reports.filter((r) => r.status === 'FAILED').length;

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">리포트 이력</h1>
            <div className="flex flex-wrap gap-2">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-40">
                        <SelectValue placeholder="유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 유형</SelectItem>
                        <SelectItem value="MK_DAILY">MK 데일리</SelectItem>
                        <SelectItem value="COACH_DAILY">Coach 데일리</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 상태</SelectItem>
                        <SelectItem value="DRAFT">초안</SelectItem>
                        <SelectItem value="GENERATED">생성됨</SelectItem>
                        <SelectItem value="SENT">발송됨</SelectItem>
                        <SelectItem value="FAILED">실패</SelectItem>
                    </SelectContent>
                </Select>
                <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-36"
                    placeholder="시작일"
                />
                <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-36"
                    placeholder="종료일"
                />
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {reports.length}건</span>
                <span className="text-green-600">발송: {sentCount}건</span>
                <span className="text-red-600">실패: {failedCount}건</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable columns={columns} data={reports} loading={loading} />
            </div>
        </div>
    );
}
