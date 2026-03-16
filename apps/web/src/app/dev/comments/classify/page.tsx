'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    getClassificationQueue,
    classifyComments,
    generateKoreanSummary,
    autoUpdateDevChart,
} from '@/actions/development';
import type { ClassificationQueueItem } from '@solto/shared';
import { Badge, Button, Tabs, TabsList, TabsTrigger, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const CLASS_CONFIG: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    APPROVED: { label: 'APPROVED', variant: 'default' },
    REJECTED: { label: 'REJECTED', variant: 'destructive' },
    PENDING: { label: 'PENDING', variant: 'secondary' },
    UNCLASSIFIABLE: { label: '분류불가', variant: 'outline' },
};

export default function CommentClassifyPage() {
    const [data, setData] = useState<ClassificationQueueItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('ALL');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string | boolean> = {};
        if (tab === 'UNCONFIRMED') filters.auto_confirmed = false;
        else if (tab === 'AUTO') filters.auto_confirmed = true;
        else if (tab !== 'ALL') filters.status = tab;
        const result = await getClassificationQueue(
            filters as { status?: string; auto_confirmed?: boolean },
        );
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [tab]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const autoCount = data.filter((d) => d.auto_confirmed).length;
    const manualCount = data.filter((d) => !d.auto_confirmed).length;

    const handleSummarize = async (commentId: string) => {
        await generateKoreanSummary(commentId);
        loadData();
    };

    const handleUpdateChart = async (classificationId: string) => {
        await autoUpdateDevChart(classificationId);
        loadData();
    };

    const columns: ColumnDef<ClassificationQueueItem, unknown>[] = [
        {
            accessorKey: 'raw_content',
            header: '코멘트 원문',
            cell: ({ row }) => {
                const text = row.original.raw_content || '';
                return (
                    <span title={text}>{text.length > 60 ? text.slice(0, 60) + '...' : text}</span>
                );
            },
        },
        {
            accessorKey: 'classification',
            header: '분류',
            cell: ({ row }) => {
                const cfg = CLASS_CONFIG[row.original.classification];
                return cfg ? (
                    <Badge variant={cfg.variant}>{cfg.label}</Badge>
                ) : (
                    row.original.classification
                );
            },
        },
        {
            accessorKey: 'confidence',
            header: '신뢰도',
            cell: ({ row }) => `${Math.round(row.original.confidence * 100)}%`,
        },
        {
            accessorKey: 'korean_summary',
            header: '한국어 요약',
            cell: ({ row }) =>
                row.original.korean_summary || <span className="text-gray-400">미생성</span>,
        },
        {
            accessorKey: 'auto_confirmed',
            header: '확정',
            cell: ({ row }) =>
                row.original.auto_confirmed ? (
                    <Badge>자동확정</Badge>
                ) : (
                    <Badge variant="outline">수동대기</Badge>
                ),
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    {!row.original.korean_summary && (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSummarize(row.original.color_comment_id)}
                        >
                            요약
                        </Button>
                    )}
                    {!row.original.dev_chart_updated &&
                        (row.original.classification === 'APPROVED' ||
                            row.original.classification === 'REJECTED') && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUpdateChart(row.original.id)}
                            >
                                차트 업데이트
                            </Button>
                        )}
                </div>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">코멘트 자동 분류</h1>
            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="ALL">전체 ({data.length})</TabsTrigger>
                    <TabsTrigger value="UNCONFIRMED">수동대기 ({manualCount})</TabsTrigger>
                    <TabsTrigger value="AUTO">자동확정 ({autoCount})</TabsTrigger>
                </TabsList>
            </Tabs>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="분류된 코멘트가 없습니다"
                />
            </div>
        </div>
    );
}
