'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { Input } from '@solto/ui/components/ui/input';
import { Badge } from '@solto/ui/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@solto/ui/components/ui/tabs';
import { DataTable } from '@/components/data-table';
import { createClient } from '@solto/supabase/client';
import { Mail, Search, Paperclip } from 'lucide-react';
import { formatDate } from '@/lib/format';
import type { ColumnDef } from '@tanstack/react-table';

interface EmailLog {
    id: string;
    gmail_message_id: string;
    subject: string;
    from_address: string;
    received_at: string;
    category: string;
    is_processed: boolean;
    has_attachment: boolean;
    reference_id: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
    PO: 'PO',
    COLOR_COMMENT: '칼라코멘트',
    DELIVERY_REQUEST: '납기요청',
    CALLOUT: '콜아웃',
    GENERAL: '일반',
};
const CATEGORY_COLORS: Record<string, string> = {
    PO: 'bg-blue-100 text-blue-700',
    COLOR_COMMENT: 'bg-purple-100 text-purple-700',
    DELIVERY_REQUEST: 'bg-orange-100 text-orange-700',
    CALLOUT: 'bg-red-100 text-red-700',
    GENERAL: 'bg-gray-100 text-gray-700',
};

export default function EmailPage() {
    const [emails, setEmails] = useState<EmailLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [tab, setTab] = useState('all');
    const supabase = createClient();

    const load = useCallback(async () => {
        setLoading(true);
        let query = supabase
            .from('email_logs')
            .select('*')
            .order('received_at', { ascending: false })
            .limit(100);
        if (tab !== 'all') query = query.eq('category', tab);
        if (search) query = query.or(`subject.ilike.%${search}%,from_address.ilike.%${search}%`);
        const { data } = await query;
        setEmails((data || []) as unknown as EmailLog[]);
        setLoading(false);
    }, [supabase, tab, search]);

    useEffect(() => {
        load();
    }, [load]);

    const columns: ColumnDef<EmailLog>[] = [
        {
            accessorKey: 'from_address',
            header: '발신자',
            cell: ({ row }) => (
                <span className="text-sm truncate max-w-[200px] block">
                    {row.original.from_address}
                </span>
            ),
        },
        {
            accessorKey: 'subject',
            header: '제목',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    {row.original.has_attachment && (
                        <Paperclip className="h-3 w-3 text-muted-foreground shrink-0" />
                    )}
                    <span className="truncate max-w-[300px]">{row.original.subject}</span>
                </div>
            ),
        },
        {
            accessorKey: 'category',
            header: '분류',
            cell: ({ row }) => (
                <Badge
                    className={CATEGORY_COLORS[row.original.category] || CATEGORY_COLORS.GENERAL}
                >
                    {CATEGORY_LABELS[row.original.category] || row.original.category}
                </Badge>
            ),
        },
        {
            accessorKey: 'is_processed',
            header: '처리',
            cell: ({ row }) =>
                row.original.is_processed ? (
                    <Badge variant="secondary">처리됨</Badge>
                ) : (
                    <Badge variant="outline">미처리</Badge>
                ),
        },
        {
            accessorKey: 'received_at',
            header: '수신일',
            cell: ({ row }) => formatDate(row.original.received_at),
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Mail className="h-5 w-5" />
                        이메일 수신함
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="발신자, 제목 검색..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') load();
                                }}
                            />
                        </div>
                    </div>
                    <Tabs value={tab} onValueChange={setTab}>
                        <TabsList>
                            <TabsTrigger value="all">전체</TabsTrigger>
                            <TabsTrigger value="PO">PO</TabsTrigger>
                            <TabsTrigger value="COLOR_COMMENT">칼라코멘트</TabsTrigger>
                            <TabsTrigger value="DELIVERY_REQUEST">납기요청</TabsTrigger>
                            <TabsTrigger value="CALLOUT">콜아웃</TabsTrigger>
                            <TabsTrigger value="GENERAL">일반</TabsTrigger>
                        </TabsList>
                        <TabsContent value={tab}>
                            <DataTable
                                columns={columns}
                                data={emails}
                                emptyMessage={loading ? '로딩 중...' : '이메일이 없습니다'}
                            />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
