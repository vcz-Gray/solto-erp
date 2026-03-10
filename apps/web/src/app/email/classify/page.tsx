'use client';

import { useState, useEffect } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    Badge,
    Button,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { formatDate } from '@/lib/format';
import { Tag, RefreshCw } from 'lucide-react';

interface ClassifiedEmail {
    id: string;
    subject: string;
    from_address: string;
    category: string;
    auto_classified: boolean;
    confidence: number;
    received_at: string;
    is_processed: boolean;
    reference_id: string | null;
}

const CATEGORIES = ['PO', 'COLOR_COMMENT', 'DELIVERY_REQUEST', 'CALLOUT', 'GENERAL', 'OTHER'];

const categoryLabel: Record<string, string> = {
    PO: 'PO',
    COLOR_COMMENT: '칼라코멘트',
    DELIVERY_REQUEST: '납기요청',
    CALLOUT: '콜아웃',
    GENERAL: '일반',
    OTHER: '기타',
};

const categoryColor: Record<string, string> = {
    PO: 'destructive',
    COLOR_COMMENT: 'default',
    DELIVERY_REQUEST: 'secondary',
    CALLOUT: 'outline',
    GENERAL: 'secondary',
    OTHER: 'outline',
};

/** SPEC-12 Task 5.2: 이메일 분류 결과 확인 UI */
export default function EmailClassifyPage() {
    const [emails, setEmails] = useState<ClassifiedEmail[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryFilter, setCategoryFilter] = useState('all');

    useEffect(() => {
        loadEmails();
    }, [categoryFilter]);

    async function loadEmails() {
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('email_logs')
            .select('*')
            .order('received_at', { ascending: false })
            .limit(100);

        if (categoryFilter !== 'all') query = query.eq('category', categoryFilter);

        const { data } = await query;
        setEmails((data || []) as unknown as ClassifiedEmail[]);
        setLoading(false);
    }

    async function handleReclassify(emailId: string, newCategory: string) {
        const supabase = createClient();
        await supabase
            .from('email_logs')
            .update({ category: newCategory, auto_classified: false })
            .eq('id', emailId);
        toast.success('분류 변경 완료');
        loadEmails();
    }

    const columns: ColumnDef<ClassifiedEmail>[] = [
        {
            accessorKey: 'from_address',
            header: '발신자',
            cell: ({ row }) => <span className="text-sm">{row.original.from_address}</span>,
        },
        {
            accessorKey: 'subject',
            header: '제목',
            cell: ({ row }) => (
                <span className="max-w-xs truncate block">{row.original.subject}</span>
            ),
        },
        {
            accessorKey: 'category',
            header: '분류',
            cell: ({ row }) => (
                <Badge
                    variant={
                        (categoryColor[row.original.category] || 'outline') as
                            | 'default'
                            | 'secondary'
                            | 'destructive'
                            | 'outline'
                    }
                >
                    {categoryLabel[row.original.category] || row.original.category}
                </Badge>
            ),
        },
        {
            id: 'method',
            header: '방식',
            cell: ({ row }) => (
                <Badge variant="outline">{row.original.auto_classified ? '자동' : '수동'}</Badge>
            ),
        },
        {
            accessorKey: 'received_at',
            header: '수신일',
            cell: ({ row }) => formatDate(row.original.received_at),
        },
        {
            id: 'processed',
            header: '처리',
            cell: ({ row }) =>
                row.original.is_processed ? (
                    <Badge variant="secondary">처리됨</Badge>
                ) : (
                    <Badge variant="outline">미처리</Badge>
                ),
        },
        {
            id: 'reclassify',
            header: '재분류',
            cell: ({ row }) => (
                <Select
                    value={row.original.category}
                    onValueChange={(v) => handleReclassify(row.original.id, v)}
                >
                    <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {CATEGORIES.map((c) => (
                            <SelectItem key={c} value={c}>
                                {categoryLabel[c] || c}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            ),
        },
    ];

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <Tag className="h-6 w-6" />
                    이메일 분류 결과
                </h1>
                <div className="flex gap-2">
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="w-40">
                            <SelectValue placeholder="카테고리" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">전체</SelectItem>
                            {CATEGORIES.map((c) => (
                                <SelectItem key={c} value={c}>
                                    {categoryLabel[c] || c}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={loadEmails}>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        새로고침
                    </Button>
                </div>
            </div>

            <Card>
                <CardContent className="pt-6">
                    <DataTable
                        columns={columns}
                        data={emails}
                        loading={loading}
                        emptyMessage="이메일 없음"
                        emptyDescription="분류된 이메일이 없습니다"
                    />
                </CardContent>
            </Card>
        </div>
    );
}
