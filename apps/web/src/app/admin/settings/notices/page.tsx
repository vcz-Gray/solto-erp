'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import {
    Badge,
    Button,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Input,
    Label,
} from '@solto/ui';
import { Megaphone, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { LoadingButton } from '@/components/loading-button';

interface Notice {
    id: string;
    title: string;
    content: string;
    is_active: boolean;
    priority: number;
    created_at: string;
    created_by: string | null;
}

export default function NoticesPage() {
    const [notices, setNotices] = useState<Notice[]>([]);
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editNotice, setEditNotice] = useState<Notice | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Notice | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ title: '', content: '', priority: '0' });

    const fetchNotices = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('system_notices')
            .select('*')
            .order('priority', { ascending: false })
            .order('created_at', { ascending: false });
        setNotices((data ?? []) as unknown as Notice[]);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchNotices();
    }, [fetchNotices]);

    function openCreate() {
        setEditNotice(null);
        setForm({ title: '', content: '', priority: '0' });
        setFormOpen(true);
    }

    function openEdit(n: Notice) {
        setEditNotice(n);
        setForm({ title: n.title, content: n.content, priority: String(n.priority) });
        setFormOpen(true);
    }

    async function handleSave() {
        setSaving(true);
        const supabase = createClient();
        const payload = {
            title: form.title,
            content: form.content,
            priority: Number(form.priority),
            is_active: true,
        };
        if (editNotice) {
            await supabase.from('system_notices').update(payload).eq('id', editNotice.id);
            toast.success('공지가 수정되었습니다');
        } else {
            await supabase.from('system_notices').insert(payload);
            toast.success('공지가 등록되었습니다');
        }
        setSaving(false);
        setFormOpen(false);
        fetchNotices();
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        const supabase = createClient();
        await supabase.from('system_notices').delete().eq('id', deleteTarget.id);
        toast.success('공지가 삭제되었습니다');
        setDeleteTarget(null);
        fetchNotices();
    }

    async function toggleActive(n: Notice) {
        const supabase = createClient();
        await supabase.from('system_notices').update({ is_active: !n.is_active }).eq('id', n.id);
        toast.success(n.is_active ? '공지가 비활성화되었습니다' : '공지가 활성화되었습니다');
        fetchNotices();
    }

    const columns: ColumnDef<Notice, unknown>[] = [
        { accessorKey: 'title', header: '제목' },
        {
            accessorKey: 'content',
            header: '내용',
            cell: ({ row }) => (
                <span className="max-w-[300px] truncate block text-xs">{row.original.content}</span>
            ),
        },
        { accessorKey: 'priority', header: '우선순위' },
        {
            accessorKey: 'is_active',
            header: '상태',
            cell: ({ row }) => (
                <Badge variant={row.original.is_active ? 'default' : 'secondary'}>
                    {row.original.is_active ? '활성' : '비활성'}
                </Badge>
            ),
        },
        {
            accessorKey: 'created_at',
            header: '등록일',
            cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString('ko-KR'),
        },
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(row.original)}>
                        수정
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggleActive(row.original)}>
                        {row.original.is_active ? '비활성화' : '활성화'}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setDeleteTarget(row.original)}
                    >
                        삭제
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Megaphone className="size-5 text-muted-foreground" />
                    <h1 className="text-lg font-semibold">시스템 공지사항</h1>
                </div>
                <Button size="sm" onClick={openCreate}>
                    <Plus className="mr-1 size-4" />
                    공지 등록
                </Button>
            </div>
            <DataTable
                columns={columns}
                data={notices}
                searchKey="title"
                searchPlaceholder="제목 검색..."
                loading={loading}
                pageSize={20}
                emptyMessage="공지사항이 없습니다"
            />
            <Dialog
                open={formOpen}
                onOpenChange={(v) => {
                    if (!v) setFormOpen(false);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editNotice ? '공지 수정' : '공지 등록'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <Label>제목 *</Label>
                            <Input
                                value={form.title}
                                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>내용 *</Label>
                            <textarea
                                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.content}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, content: e.target.value }))
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>우선순위</Label>
                            <Input
                                type="number"
                                value={form.priority}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, priority: e.target.value }))
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setFormOpen(false)}>
                            취소
                        </Button>
                        <LoadingButton onClick={handleSave} loading={saving}>
                            저장
                        </LoadingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={!!deleteTarget}
                onOpenChange={(v) => {
                    if (!v) setDeleteTarget(null);
                }}
                title="공지 삭제"
                description={`"${deleteTarget?.title}" 공지를 삭제하시겠습니까?`}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
