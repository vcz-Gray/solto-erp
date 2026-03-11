'use client';

import { useState, useEffect } from 'react';
import { getAnomalyLogs, resolveAnomaly } from '@/actions/anomaly';
import type {
    AnomalyLog,
    AnomalyFilters,
    AnomalyRuleType,
    AnomalySeverity,
    AnomalyStatus,
} from '@solto/shared';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const RULE_LABEL: Record<AnomalyRuleType, string> = {
    QUANTITY: '수량',
    PRICE: '단가',
    DELIVERY: '납기',
    DUPLICATE_PO: '중복 PO',
    DESCRIPTION_MISMATCH: 'Description',
    STOCK_SHORTAGE: '재고 부족',
};
const SEVERITY_VARIANT: Record<AnomalySeverity, 'default' | 'secondary' | 'destructive'> = {
    INFO: 'default',
    WARNING: 'secondary',
    CRITICAL: 'destructive',
};
const STATUS_LABEL: Record<AnomalyStatus, string> = {
    PENDING: '미처리',
    CONFIRMED: '정상확인',
    FIXED: '수정완료',
    IGNORED: '무시',
};

export default function AnomalyPage() {
    const [logs, setLogs] = useState<AnomalyLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<'pending' | 'resolved'>('pending');
    const [ruleFilter, setRuleFilter] = useState('ALL');
    const [severityFilter, setSeverityFilter] = useState('ALL');

    useEffect(() => {
        loadData();
    }, [tab, ruleFilter, severityFilter]);

    async function loadData() {
        setLoading(true);
        const filters: AnomalyFilters = {};
        if (tab === 'pending') filters.status = 'PENDING';
        if (ruleFilter !== 'ALL') filters.rule_type = ruleFilter as AnomalyRuleType;
        if (severityFilter !== 'ALL') filters.severity = severityFilter as AnomalySeverity;
        const data = await getAnomalyLogs(filters);
        setLogs(
            tab === 'resolved'
                ? (data as AnomalyLog[]).filter((l) => l.status !== 'PENDING')
                : (data as AnomalyLog[]),
        );
        setLoading(false);
    }

    async function handleResolve(id: string, status: 'CONFIRMED' | 'FIXED' | 'IGNORED') {
        if (status === 'IGNORED') {
            const note = prompt('무시 사유를 입력하세요');
            if (!note) return;
            await resolveAnomaly(id, status, note);
        } else {
            await resolveAnomaly(id, status);
        }
        await loadData();
    }

    const criticalCount = logs.filter((l) => l.severity === 'CRITICAL').length;
    const warningCount = logs.filter((l) => l.severity === 'WARNING').length;

    const columns: ColumnDef<AnomalyLog, unknown>[] = [
        {
            accessorKey: 'created_at',
            header: '감지일시',
            cell: ({ row }) =>
                row.original.created_at
                    ? new Date(row.original.created_at).toLocaleString('ko-KR')
                    : '-',
        },
        {
            accessorKey: 'rule_type',
            header: '유형',
            cell: ({ row }) => RULE_LABEL[row.original.rule_type],
        },
        {
            accessorKey: 'severity',
            header: '심각도',
            cell: ({ row }) => (
                <Badge variant={SEVERITY_VARIANT[row.original.severity]} className="text-[10px]">
                    {row.original.severity}
                </Badge>
            ),
        },
        { accessorKey: 'source_table', header: '대상' },
        {
            accessorKey: 'message',
            header: '내용',
            cell: ({ row }) => (
                <span className="max-w-[300px] truncate block">{row.original.message}</span>
            ),
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => STATUS_LABEL[row.original.status],
        },
        ...(tab === 'pending'
            ? [
                  {
                      id: 'actions',
                      header: '액션',
                      cell: ({ row }: { row: { original: AnomalyLog } }) => (
                          <div className="flex gap-1">
                              <button
                                  onClick={() => handleResolve(row.original.id, 'CONFIRMED')}
                                  className="rounded bg-green-100 px-2 py-0.5 text-[10px] text-green-700 hover:bg-green-200"
                              >
                                  정상
                              </button>
                              <button
                                  onClick={() => handleResolve(row.original.id, 'FIXED')}
                                  className="rounded bg-blue-100 px-2 py-0.5 text-[10px] text-blue-700 hover:bg-blue-200"
                              >
                                  수정
                              </button>
                              <button
                                  onClick={() => handleResolve(row.original.id, 'IGNORED')}
                                  className="rounded bg-gray-100 px-2 py-0.5 text-[10px] text-gray-700 hover:bg-gray-200"
                              >
                                  무시
                              </button>
                          </div>
                      ),
                  } as ColumnDef<AnomalyLog, unknown>,
              ]
            : []),
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">이상 데이터 관리</h1>
            <div className="flex gap-1">
                <button
                    onClick={() => setTab('pending')}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium ${tab === 'pending' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                    미처리
                </button>
                <button
                    onClick={() => setTab('resolved')}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium ${tab === 'resolved' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                    처리완료
                </button>
            </div>
            <div className="flex gap-2">
                <Select value={ruleFilter} onValueChange={setRuleFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 유형</SelectItem>
                        <SelectItem value="QUANTITY">수량</SelectItem>
                        <SelectItem value="PRICE">단가</SelectItem>
                        <SelectItem value="DELIVERY">납기</SelectItem>
                        <SelectItem value="DUPLICATE_PO">중복 PO</SelectItem>
                        <SelectItem value="DESCRIPTION_MISMATCH">Description</SelectItem>
                        <SelectItem value="STOCK_SHORTAGE">재고 부족</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={severityFilter} onValueChange={setSeverityFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="심각도" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="INFO">정보</SelectItem>
                        <SelectItem value="WARNING">경고</SelectItem>
                        <SelectItem value="CRITICAL">위험</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {logs.length}건</span>
                {criticalCount > 0 && <span className="text-red-600">위험: {criticalCount}건</span>}
                {warningCount > 0 && (
                    <span className="text-yellow-600">경고: {warningCount}건</span>
                )}
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={logs}
                    loading={loading}
                    emptyMessage={
                        tab === 'pending' ? '미처리 건이 없습니다' : '처리 이력이 없습니다'
                    }
                />
            </div>
        </div>
    );
}
