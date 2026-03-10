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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { BookOpen, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { LoadingButton } from '@/components/loading-button';

interface CodeMaster {
    id: string;
    group_code: string;
    code: string;
    label_ko: string;
    label_en: string | null;
    sort_order: number;
    is_active: boolean;
}

const CODE_GROUPS = [
    'STATUS',
    'CATEGORY',
    'PRODUCT_TYPE',
    'SEASON_TYPE',
    'ORDER_STATUS',
    'SHIP_METHOD',
    'PAYMENT_TERMS',
    'UNIT',
] as const;

export default function CodeMastersPage() {
    const [codes, setCodes] = useState<CodeMaster[]>([]);
    const [loading, setLoading] = useState(true);
    const [groupFilter, setGroupFilter] = useState<string>('ALL');
    const [formOpen, setFormOpen] = useState(false);
    const [editCode, setEditCode] = useState<CodeMaster | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<CodeMaster | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        group_code: '',
        code: '',
        label_ko: '',
        label_en: '',
        sort_order: '0',
    });

    const fetchCodes = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('code_masters')
            .select('*')
            .order('group_code')
            .order('sort_order');
        if (groupFilter !== 'ALL') query = query.eq('group_code', groupFilter);
        const { data } = await query;
        setCodes((data ?? []) as unknown as CodeMaster[]);
        setLoading(false);
    }, [groupFilter]);

    useEffect(() => {
        fetchCodes();
    }, [fetchCodes]);

    function openCreate() {
        setEditCode(null);
        setForm({ group_code: '', code: '', label_ko: '', label_en: '', sort_order: '0' });
        setFormOpen(true);
    }

    function openEdit(c: CodeMaster) {
        setEditCode(c);
        setForm({
            group_code: c.group_code,
            code: c.code,
            label_ko: c.label_ko,
            label_en: c.label_en ?? '',
            sort_order: String(c.sort_order),
        });
        setFormOpen(true);
    }

    async function handleSave() {
        setSaving(true);
        const supabase = createClient();
        const payload = {
            group_code: form.group_code,
            code: form.code,
            label_ko: form.label_ko,
            label_en: form.label_en || null,
            sort_order: Number(form.sort_order),
            is_active: true,
        };
        if (editCode) {
            await supabase.from('code_masters').update(payload).eq('id', editCode.id);
            toast.success('코드가 수정되었습니다');
        } else {
            await supabase.from('code_masters').insert(payload);
            toast.success('코드가 등록되었습니다');
        }
        setSaving(false);
        setFormOpen(false);
        fetchCodes();
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        const supabase = createClient();
        await supabase.from('code_masters').delete().eq('id', deleteTarget.id);
        toast.success('코드가 삭제되었습니다');
        setDeleteTarget(null);
        fetchCodes();
    }

    const columns: ColumnDef<CodeMaster, unknown>[] = [
        {
            accessorKey: 'group_code',
            header: '그룹',
            cell: ({ row }) => <Badge variant="outline">{row.original.group_code}</Badge>,
        },
        {
            accessorKey: 'code',
            header: '코드',
            cell: ({ row }) => <span className="font-mono text-xs">{row.original.code}</span>,
        },
        { accessorKey: 'label_ko', header: '한국어' },
        {
            accessorKey: 'label_en',
            header: '영어',
            cell: ({ row }) => row.original.label_en ?? '-',
        },
        { accessorKey: 'sort_order', header: '정렬' },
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
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(row.original)}>
                        수정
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
                    <BookOpen className="size-5 text-muted-foreground" />
                    <h1 className="text-lg font-semibold">코드 마스터</h1>
                </div>
                <Button size="sm" onClick={openCreate}>
                    <Plus className="mr-1 size-4" />
                    코드 등록
                </Button>
            </div>
            <Select value={groupFilter} onValueChange={setGroupFilter}>
                <SelectTrigger className="w-[180px] h-8">
                    <SelectValue placeholder="그룹 필터" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="ALL">전체 그룹</SelectItem>
                    {CODE_GROUPS.map((g) => (
                        <SelectItem key={g} value={g}>
                            {g}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <DataTable
                columns={columns}
                data={codes}
                searchKey="code"
                searchPlaceholder="코드 검색..."
                loading={loading}
                pageSize={50}
                emptyMessage="코드가 없습니다"
            />
            <Dialog
                open={formOpen}
                onOpenChange={(v) => {
                    if (!v) setFormOpen(false);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editCode ? '코드 수정' : '코드 등록'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>그룹 *</Label>
                                <Select
                                    value={form.group_code}
                                    onValueChange={(v) => setForm((f) => ({ ...f, group_code: v }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="선택" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CODE_GROUPS.map((g) => (
                                            <SelectItem key={g} value={g}>
                                                {g}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>코드 *</Label>
                                <Input
                                    value={form.code}
                                    onChange={(e) =>
                                        setForm((f) => ({ ...f, code: e.target.value }))
                                    }
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>한국어 *</Label>
                                <Input
                                    value={form.label_ko}
                                    onChange={(e) =>
                                        setForm((f) => ({ ...f, label_ko: e.target.value }))
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>영어</Label>
                                <Input
                                    value={form.label_en}
                                    onChange={(e) =>
                                        setForm((f) => ({ ...f, label_en: e.target.value }))
                                    }
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>정렬 순서</Label>
                            <Input
                                type="number"
                                value={form.sort_order}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, sort_order: e.target.value }))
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
                title="코드 삭제"
                description={`"${deleteTarget?.group_code}.${deleteTarget?.code}" 코드를 삭제하시겠습니까?`}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
