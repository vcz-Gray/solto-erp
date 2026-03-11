'use client';

import { useState } from 'react';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    Button,
    Input,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import { Search, Paperclip, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';

interface EmailResult {
    id: string;
    from_address: string;
    subject: string;
    category: string | null;
    received_at: string;
    has_attachments: boolean;
    linked_entity_type: string | null;
    linked_entity_id: string | null;
}

const getEntityLink = (type: string | null, id: string | null) => {
    if (!type || !id) return null;
    const links: Record<string, string> = {
        PO: `/po/${id}`,
        SHIPMENT: `/shipment/${id}`,
        ORDER: `/weekly`,
    };
    return links[type] || null;
};

const columns: ColumnDef<EmailResult>[] = [
    {
        accessorKey: 'from_address',
        header: '발신자',
    },
    {
        accessorKey: 'subject',
        header: '제목',
        cell: ({ row }) => (
            <span className="font-medium max-w-[300px] truncate block">{row.original.subject}</span>
        ),
    },
    {
        accessorKey: 'category',
        header: '분류',
        cell: ({ row }) =>
            row.original.category ? <Badge variant="outline">{row.original.category}</Badge> : null,
    },
    {
        accessorKey: 'received_at',
        header: '수신일',
        cell: ({ row }) => (
            <span className="text-xs">
                {new Date(row.original.received_at).toLocaleString('ko-KR')}
            </span>
        ),
    },
    {
        accessorKey: 'has_attachments',
        header: '첨부',
        enableSorting: false,
        cell: ({ row }) =>
            row.original.has_attachments ? (
                <Paperclip className="size-3.5 mx-auto text-muted-foreground" />
            ) : null,
    },
    {
        id: 'link',
        header: '연결',
        enableSorting: false,
        cell: ({ row }) => {
            const link = getEntityLink(
                row.original.linked_entity_type,
                row.original.linked_entity_id,
            );
            return link ? (
                <Link href={link}>
                    <Button variant="ghost" size="sm">
                        <ExternalLink className="size-3.5" />
                    </Button>
                </Link>
            ) : null;
        },
    },
];

export default function EmailSearchPage() {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('ALL');
    const [results, setResults] = useState<EmailResult[]>([]);
    const [searching, setSearching] = useState(false);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setSearching(true);
        const supabase = createClient();
        let q = supabase
            .from('email_logs')
            .select(
                'id, from_address, subject, category, received_at, has_attachments, linked_entity_type, linked_entity_id',
            )
            .or(`subject.ilike.%${query}%,from_address.ilike.%${query}%,body_text.ilike.%${query}%`)
            .order('received_at', { ascending: false })
            .limit(50);
        if (category !== 'ALL') q = q.eq('category', category);
        const { data } = await q;
        setResults((data || []) as EmailResult[]);
        setSearching(false);
    };

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-2xl font-semibold">이메일 검색</h1>

            <Card>
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                            <Input
                                placeholder="발신자, 제목, 본문 키워드 검색..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="pl-9"
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>
                        <Select value={category} onValueChange={setCategory}>
                            <SelectTrigger className="w-40">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">전체</SelectItem>
                                <SelectItem value="PO">PO</SelectItem>
                                <SelectItem value="COLOR_COMMENT">칼라코멘트</SelectItem>
                                <SelectItem value="DELIVERY_REQUEST">납기요청</SelectItem>
                                <SelectItem value="CALLOUT">콜아웃</SelectItem>
                                <SelectItem value="GENERAL">일반</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button onClick={handleSearch} disabled={searching}>
                            <Search className="size-4 mr-2" />
                            {searching ? '검색 중...' : '검색'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={results}
                    emptyMessage="검색 결과가 없습니다"
                />
            </div>
        </div>
    );
}
