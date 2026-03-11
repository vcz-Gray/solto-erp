'use client';

import { useEffect, useState, useMemo } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Button,
    Input,
    Badge,
    Tabs,
    TabsList,
    TabsTrigger,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    ScrollArea,
    VirtualDataTable,
} from '@solto/ui';
import { Search, MessageSquare, Edit2, Save, X } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface DevRecord {
    id: string;
    product_name: string;
    color_name: string;
    season_code: string;
    brand: string;
    dev_status: string;
    physical_test: string | null;
    chemical_test: string | null;
    test_completed_date: string | null;
    fds_status: string | null;
    comment_count: number;
}

interface ColorComment {
    id: string;
    development_record_id: string;
    raw_content: string;
    comment_type: string;
    created_at: string;
    comment_date: string;
}

const DEV_STATUSES = ['DEVELOPING', 'SAMPLE', 'CONFIRM_PENDING', 'CONFIRMED', 'PRODUCTION'];
const TEST_RESULTS = ['PENDING', 'PASS', 'FAIL'];

const statusColor = (s: string) => {
    switch (s) {
        case 'APPROVED':
            return 'default';
        case 'REJECTED':
        case 'CANCELLED':
            return 'destructive';
        case 'TESTING':
            return 'secondary';
        default:
            return 'outline';
    }
};
const testColor = (t: string | null) => {
    if (!t) return 'outline';
    if (t === 'PASS') return 'default';
    if (t === 'FAIL') return 'destructive';
    return 'secondary';
};

export default function DevChartPage() {
    const [records, setRecords] = useState<DevRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [brand, setBrand] = useState<string>('ALL');
    const [search, setSearch] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValues, setEditValues] = useState<Partial<DevRecord>>({});
    const [commentDialog, setCommentDialog] = useState<{
        open: boolean;
        recordId: string;
        productName: string;
    }>({ open: false, recordId: '', productName: '' });
    const [comments, setComments] = useState<ColorComment[]>([]);
    const [newComment, setNewComment] = useState('');

    useEffect(() => {
        loadRecords();
    }, [brand]);

    const loadRecords = async () => {
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('development_records')
            .select(
                'id, brand, dev_status, test_physical, test_chemical, products(canonical_name), colors(canonical_name), seasons(code)',
            )
            .is('deleted_at', null)
            .order('created_at', { ascending: false });
        if (brand !== 'ALL') query = query.eq('brand', brand);
        const { data } = await query;
        setRecords(
            (data || []).map((r: unknown) => {
                const row = r as Record<string, unknown>;
                return {
                    id: row.id as string,
                    product_name:
                        (row.products as { canonical_name: string } | null)?.canonical_name || '-',
                    color_name:
                        (row.colors as { canonical_name: string } | null)?.canonical_name || '-',
                    season_code: (row.seasons as { code: string } | null)?.code || '-',
                    brand: (row.brand as string) || '-',
                    dev_status: (row.dev_status as string) || '-',
                    physical_test: (row.test_physical as string) || null,
                    chemical_test: (row.test_chemical as string) || null,
                    test_completed_date: null,
                    fds_status: null,
                    comment_count: 0,
                };
            }),
        );
        setLoading(false);
    };

    const filtered = useMemo(() => {
        if (!search) return records;
        const s = search.toLowerCase();
        return records.filter(
            (r) =>
                r.product_name?.toLowerCase().includes(s) ||
                r.color_name?.toLowerCase().includes(s) ||
                r.season_code?.toLowerCase().includes(s),
        );
    }, [records, search]);

    const startEdit = (record: DevRecord) => {
        setEditingId(record.id);
        setEditValues({
            dev_status: record.dev_status,
            physical_test: record.physical_test,
            chemical_test: record.chemical_test,
        });
    };
    const saveEdit = async () => {
        if (!editingId) return;
        const supabase = createClient();
        const { error } = await supabase
            .from('development_records')
            .update(editValues)
            .eq('id', editingId);
        if (error) {
            toast.error('저장 실패');
            return;
        }
        toast.success('개발차트가 업데이트되었습니다');
        setEditingId(null);
        loadRecords();
    };

    const openComments = async (recordId: string, productName: string) => {
        setCommentDialog({ open: true, recordId, productName });
        const supabase = createClient();
        const { data } = await supabase
            .from('color_comments')
            .select(
                'id, development_record_id, comment_type, raw_content, comment_date, created_at',
            )
            .eq('development_record_id', recordId)
            .order('created_at', { ascending: false });
        setComments((data || []) as ColorComment[]);
    };

    const addComment = async () => {
        if (!newComment.trim() || !commentDialog.recordId) return;
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        await supabase.from('color_comments').insert({
            development_record_id: commentDialog.recordId,
            comment_type: 'REVISE' as const,
            comment_date: new Date().toISOString().split('T')[0]!,
            raw_content: newComment,
            created_by: user?.id,
        });
        setNewComment('');
        openComments(commentDialog.recordId, commentDialog.productName);
        toast.success('코멘트가 추가되었습니다');
    };

    const columns: ColumnDef<DevRecord, unknown>[] = useMemo(
        () => [
            {
                accessorKey: 'product_name',
                header: '제품명',
                cell: ({ row }) => <span className="font-medium">{row.original.product_name}</span>,
            },
            { accessorKey: 'color_name', header: '칼라' },
            {
                accessorKey: 'season_code',
                header: '시즌',
                cell: ({ row }) => <Badge variant="outline">{row.original.season_code}</Badge>,
            },
            {
                accessorKey: 'dev_status',
                header: '개발상태',
                cell: ({ row }) =>
                    editingId === row.original.id ? (
                        <Select
                            value={editValues.dev_status || ''}
                            onValueChange={(v) => setEditValues((p) => ({ ...p, dev_status: v }))}
                        >
                            <SelectTrigger className="h-7 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {DEV_STATUSES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : (
                        <Badge variant={statusColor(row.original.dev_status)}>
                            {row.original.dev_status}
                        </Badge>
                    ),
            },
            {
                accessorKey: 'physical_test',
                header: 'Physical',
                cell: ({ row }) =>
                    editingId === row.original.id ? (
                        <Select
                            value={editValues.physical_test || ''}
                            onValueChange={(v) =>
                                setEditValues((p) => ({ ...p, physical_test: v }))
                            }
                        >
                            <SelectTrigger className="h-7 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {TEST_RESULTS.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : (
                        <Badge variant={testColor(row.original.physical_test)}>
                            {row.original.physical_test || '-'}
                        </Badge>
                    ),
            },
            {
                accessorKey: 'chemical_test',
                header: 'Chemical',
                cell: ({ row }) =>
                    editingId === row.original.id ? (
                        <Select
                            value={editValues.chemical_test || ''}
                            onValueChange={(v) =>
                                setEditValues((p) => ({ ...p, chemical_test: v }))
                            }
                        >
                            <SelectTrigger className="h-7 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {TEST_RESULTS.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : (
                        <Badge variant={testColor(row.original.chemical_test)}>
                            {row.original.chemical_test || '-'}
                        </Badge>
                    ),
            },
            {
                accessorKey: 'test_completed_date',
                header: '테스트일',
                cell: ({ row }) => row.original.test_completed_date || '-',
            },
            {
                accessorKey: 'fds_status',
                header: 'FDS',
                cell: ({ row }) => (
                    <Badge variant="outline">{row.original.fds_status || '-'}</Badge>
                ),
            },
            {
                id: 'comments',
                header: '코멘트',
                enableSorting: false,
                cell: ({ row }) => (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openComments(row.original.id, row.original.product_name)}
                    >
                        <MessageSquare className="size-3.5" />
                    </Button>
                ),
            },
            {
                id: 'actions',
                header: '액션',
                enableSorting: false,
                cell: ({ row }) =>
                    editingId === row.original.id ? (
                        <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={saveEdit}>
                                <Save className="size-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                                <X className="size-3.5" />
                            </Button>
                        </div>
                    ) : (
                        <Button variant="ghost" size="sm" onClick={() => startEdit(row.original)}>
                            <Edit2 className="size-3.5" />
                        </Button>
                    ),
            },
        ],
        [editingId, editValues],
    );

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">개발차트</h1>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                        placeholder="검색..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 w-64"
                    />
                </div>
            </div>
            <Tabs value={brand} onValueChange={setBrand}>
                <TabsList>
                    <TabsTrigger value="ALL">전체</TabsTrigger>
                    <TabsTrigger value="MK">MK</TabsTrigger>
                    <TabsTrigger value="COACH">Coach</TabsTrigger>
                </TabsList>
            </Tabs>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={filtered}
                    loading={loading}
                    emptyMessage="데이터가 없습니다"
                />
            </div>

            <Dialog
                open={commentDialog.open}
                onOpenChange={(open) => setCommentDialog((p) => ({ ...p, open }))}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>칼라 코멘트 — {commentDialog.productName}</DialogTitle>
                    </DialogHeader>
                    <ScrollArea className="max-h-[400px]">
                        <div className="space-y-3">
                            {comments.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    코멘트가 없습니다
                                </p>
                            ) : (
                                comments.map((c) => (
                                    <div key={c.id} className="p-3 border rounded-lg space-y-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-medium">
                                                {c.comment_type}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="text-[10px]">
                                                    {c.comment_date}
                                                </Badge>
                                                <span className="text-[10px] text-muted-foreground">
                                                    {new Date(c.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-sm">{c.raw_content}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </ScrollArea>
                    <div className="flex gap-2">
                        <Input
                            placeholder="코멘트 입력..."
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addComment()}
                        />
                        <Button onClick={addComment} disabled={!newComment.trim()}>
                            추가
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
