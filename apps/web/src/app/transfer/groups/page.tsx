'use client';

import { useState, useEffect } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Input,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Plus, Edit, Trash2, Layers } from 'lucide-react';

interface TransferGroup {
    id: string;
    group_name: string;
    p_code: string;
    items: string[];
    fg_stock: number;
    film_stock: number;
    status: string;
}

/** SPEC-07 Task 4.1-4.2: 전사지 그룹 관리 UI 재구축 + 재고 현황 */
export default function TransferGroupsPage() {
    const [groups, setGroups] = useState<TransferGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editGroup, setEditGroup] = useState<TransferGroup | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [formData, setFormData] = useState({ group_name: '', p_code: '' });

    useEffect(() => {
        loadGroups();
    }, []);

    async function loadGroups() {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('transfer_groups')
            .select('*')
            .is('deleted_at', null)
            .order('group_name');

        setGroups(
            (data || []).map((r: Record<string, unknown>) => ({
                id: r.id as string,
                group_name: (r.group_name as string) || '',
                p_code: (r.p_code as string) || '',
                items: (r.items as string[]) || [],
                fg_stock: Number(r.fg_stock) || 0,
                film_stock: Number(r.film_stock) || 0,
                status: (r.status as string) || 'ACTIVE',
            })),
        );
        setLoading(false);
    }

    function openCreate() {
        setEditGroup(null);
        setFormData({ group_name: '', p_code: '' });
        setDialogOpen(true);
    }

    function openEdit(group: TransferGroup) {
        setEditGroup(group);
        setFormData({ group_name: group.group_name, p_code: group.p_code });
        setDialogOpen(true);
    }

    async function handleSave() {
        const supabase = createClient();
        if (editGroup) {
            await supabase.from('transfer_groups').update(formData).eq('id', editGroup.id);
            toast.success('그룹 수정 완료');
        } else {
            await supabase.from('transfer_groups').insert(formData);
            toast.success('그룹 생성 완료');
        }
        setDialogOpen(false);
        loadGroups();
    }

    async function handleDelete() {
        if (!deleteId) return;
        const supabase = createClient();
        await supabase
            .from('transfer_groups')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', deleteId);
        toast.success('그룹 삭제 완료');
        setDeleteId(null);
        loadGroups();
    }

    const lowStockGroups = groups.filter((g) => g.fg_stock < 100 || g.film_stock < 50);

    const columns: ColumnDef<TransferGroup>[] = [
        {
            accessorKey: 'group_name',
            header: '그룹명',
            cell: ({ row }) => <span className="font-medium">{row.original.group_name}</span>,
        },
        {
            accessorKey: 'p_code',
            header: 'P코드',
            cell: ({ row }) => <span className="font-mono">{row.original.p_code}</span>,
        },
        {
            accessorKey: 'fg_stock',
            header: 'FG 재고',
            cell: ({ row }) => (
                <span
                    className={`text-right block ${row.original.fg_stock < 100 ? 'text-orange-600 font-medium' : ''}`}
                >
                    {row.original.fg_stock}
                </span>
            ),
        },
        {
            accessorKey: 'film_stock',
            header: 'Film 재고',
            cell: ({ row }) => (
                <span
                    className={`text-right block ${row.original.film_stock < 50 ? 'text-orange-600 font-medium' : ''}`}
                >
                    {row.original.film_stock}
                </span>
            ),
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => (
                <Badge variant={row.original.status === 'ACTIVE' ? 'secondary' : 'outline'}>
                    {row.original.status}
                </Badge>
            ),
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(row.original)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(row.original.id)}
                    >
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <Layers className="h-6 w-6" />
                    전사지 그룹 관리
                </h1>
                <Button onClick={openCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    그룹 추가
                </Button>
            </div>

            {lowStockGroups.length > 0 && (
                <Card className="border-orange-200 bg-orange-50">
                    <CardContent className="pt-4">
                        <p className="text-sm font-medium text-orange-800">
                            ⚠️ 재고 부족 그룹: {lowStockGroups.map((g) => g.group_name).join(', ')}
                        </p>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>전사지 그룹 목록</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={groups}
                        loading={loading}
                        emptyMessage="그룹 없음"
                        emptyDescription="전사지 그룹을 추가하세요"
                    />
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editGroup ? '그룹 수정' : '그룹 추가'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <Input
                            placeholder="그룹명"
                            value={formData.group_name}
                            onChange={(e) =>
                                setFormData({ ...formData, group_name: e.target.value })
                            }
                        />
                        <Input
                            placeholder="P코드"
                            value={formData.p_code}
                            onChange={(e) => setFormData({ ...formData, p_code: e.target.value })}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            취소
                        </Button>
                        <Button onClick={handleSave}>저장</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={!!deleteId}
                onOpenChange={() => setDeleteId(null)}
                title="그룹 삭제"
                description="이 전사지 그룹을 삭제하시겠습니까?"
                confirmText="삭제"
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
