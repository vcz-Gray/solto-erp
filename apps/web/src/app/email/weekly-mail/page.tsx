'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateWeeklyMail, getWeeklyMailHistory } from '@/actions/email';
import type { WeeklyMailLog } from '@solto/shared';
import {
    Badge,
    Button,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

export default function WeeklyMailPage() {
    const [history, setHistory] = useState<WeeklyMailLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [brand, setBrand] = useState('MK');
    const [weekStart, setWeekStart] = useState('');
    const [weekEnd, setWeekEnd] = useState('');
    const [preview, setPreview] = useState<{ subject: string; body_html: string } | null>(null);
    const [generating, setGenerating] = useState(false);

    const loadHistory = useCallback(async () => {
        setLoading(true);
        const result = await getWeeklyMailHistory({ brand });
        if (result.success && result.data) setHistory(result.data);
        setLoading(false);
    }, [brand]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const handleGenerate = async () => {
        if (!weekStart || !weekEnd) return;
        setGenerating(true);
        const result = await generateWeeklyMail(brand, { start: weekStart, end: weekEnd });
        if (result.success && result.data) {
            setPreview({ subject: result.data.subject, body_html: result.data.body_html });
            loadHistory();
        }
        setGenerating(false);
    };

    const columns: ColumnDef<WeeklyMailLog, unknown>[] = [
        { accessorKey: 'brand', header: '브랜드' },
        { accessorKey: 'subject', header: '제목' },
        { accessorKey: 'week_start', header: '시작일' },
        { accessorKey: 'week_end', header: '종료일' },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => {
                const s = row.original.status;
                if (s === 'SENT') return <Badge>발송완료</Badge>;
                if (s === 'DRAFT') return <Badge variant="secondary">초안</Badge>;
                return <Badge variant="outline">{s}</Badge>;
            },
        },
        {
            accessorKey: 'created_at',
            header: '생성일',
            cell: ({ row }) =>
                row.original.created_at
                    ? new Date(row.original.created_at).toLocaleDateString('ko-KR')
                    : '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">Weekly Mail</h1>
                <div className="flex gap-2">
                    <Select value={brand} onValueChange={setBrand}>
                        <SelectTrigger className="w-28">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="MK">MK</SelectItem>
                            <SelectItem value="COACH">Coach</SelectItem>
                        </SelectContent>
                    </Select>
                    <Input
                        type="date"
                        value={weekStart}
                        onChange={(e) => setWeekStart(e.target.value)}
                        className="w-36"
                    />
                    <Input
                        type="date"
                        value={weekEnd}
                        onChange={(e) => setWeekEnd(e.target.value)}
                        className="w-36"
                    />
                    <Button
                        onClick={handleGenerate}
                        disabled={generating || !weekStart || !weekEnd}
                    >
                        메일 생성
                    </Button>
                </div>
            </div>
            {preview && (
                <div className="border rounded-md p-4 bg-white">
                    <p className="text-sm font-medium mb-2">{preview.subject}</p>
                    <div
                        className="text-sm text-gray-600"
                        dangerouslySetInnerHTML={{ __html: preview.body_html }}
                    />
                </div>
            )}
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={history}
                    loading={loading}
                    emptyMessage="발송 이력이 없습니다"
                />
            </div>
        </div>
    );
}
