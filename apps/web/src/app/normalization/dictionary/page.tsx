'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    searchTokens,
    createToken,
    updateToken,
    deactivateToken,
    type TokenRow,
} from '@/actions/normalization';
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
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { LoadingButton } from '@/components/loading-button';

const CATEGORIES = [
    'brand_prefix',
    'product_type',
    'quality',
    'thickness',
    'width',
    'sided',
    'backing',
    'pattern',
    'modifier',
    'separator',
] as const;

// ─── Token Form Dialog ───────────────────────────────────────────────────────

function TokenFormDialog({
    open,
    token,
    onClose,
    onSaved,
}: {
    open: boolean;
    token: TokenRow | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        token: '',
        category: '',
        canonical_form: '',
        synonyms: '',
        priority: '0',
    });

    useEffect(() => {
        if (open) {
            setForm({
                token: token?.token ?? '',
                category: token?.category ?? '',
                canonical_form: token?.canonical_form ?? '',
                synonyms: token?.synonyms?.join(', ') ?? '',
                priority: String(token?.priority ?? 0),
            });
        }
    }, [open, token]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        const payload = {
            token: form.token,
            category: form.category,
            canonical_form: form.canonical_form || null,
            synonyms: form.synonyms
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            priority: Number(form.priority || 0),
        };
        const result = token ? await updateToken(token.id, payload) : await createToken(payload);
        setSaving(false);
        if (result.success) {
            toast.success(token ? '토큰이 수정되었습니다' : '토큰이 등록되었습니다');
            onSaved();
            onClose();
        } else {
            toast.error(result.message);
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) onClose();
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{token ? '토큰 수정' : '토큰 등록'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>토큰 *</Label>
                            <Input
                                value={form.token}
                                onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>카테고리 *</Label>
                            <Select
                                value={form.category}
                                onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {CATEGORIES.map((c) => (
                                        <SelectItem key={c} value={c}>
                                            {c}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>정규형</Label>
                            <Input
                                value={form.canonical_form}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, canonical_form: e.target.value }))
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
                    <div className="space-y-1.5">
                        <Label>동의어 (쉼표 구분)</Label>
                        <Input
                            value={form.synonyms}
                            onChange={(e) => setForm((f) => ({ ...f, synonyms: e.target.value }))}
                            placeholder="SIG, SIGNA"
                        />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            취소
                        </Button>
                        <LoadingButton type="submit" loading={saving}>
                            저장
                        </LoadingButton>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ─── Columns ─────────────────────────────────────────────────────────────────

const columns: ColumnDef<TokenRow, unknown>[] = [
    {
        accessorKey: 'token',
        header: '토큰',
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.token}</span>,
    },
    {
        accessorKey: 'category',
        header: '카테고리',
        cell: ({ row }) => <Badge variant="outline">{row.original.category}</Badge>,
    },
    {
        accessorKey: 'canonical_form',
        header: '정규형',
        cell: ({ row }) => row.original.canonical_form ?? '-',
    },
    {
        accessorKey: 'synonyms',
        header: '동의어',
        cell: ({ row }) =>
            row.original.synonyms.length > 0 ? row.original.synonyms.join(', ') : '-',
    },
    { accessorKey: 'priority', header: '우선순위' },
    {
        accessorKey: 'is_active',
        header: '상태',
        cell: ({ row }) => (
            <Badge variant={row.original.is_active ? 'default' : 'secondary'}>
                {row.original.is_active ? 'ACTIVE' : 'INACTIVE'}
            </Badge>
        ),
    },
];

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function DictionaryPage() {
    const [tokens, setTokens] = useState<TokenRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editToken, setEditToken] = useState<TokenRow | null>(null);
    const [deactivateTarget, setDeactivateTarget] = useState<TokenRow | null>(null);

    const fetchTokens = useCallback(async () => {
        setLoading(true);
        const result = await searchTokens('', 1, 500);
        if (result.success) setTokens(result.data.data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchTokens();
    }, [fetchTokens]);

    async function handleDeactivate() {
        if (!deactivateTarget) return;
        const result = await deactivateToken(deactivateTarget.id);
        if (result.success) {
            toast.success('토큰이 비활성화되었습니다');
            fetchTokens();
        } else {
            toast.error(result.message);
        }
        setDeactivateTarget(null);
    }

    const columnsWithActions: ColumnDef<TokenRow, unknown>[] = [
        ...columns,
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => {
                const t = row.original;
                return (
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setEditToken(t);
                                setFormOpen(true);
                            }}
                        >
                            수정
                        </Button>
                        {t.is_active && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() => setDeactivateTarget(t)}
                            >
                                비활성화
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">토큰 사전 관리</h1>
                <Button
                    size="sm"
                    onClick={() => {
                        setEditToken(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus className="mr-1 size-4" />
                    토큰 등록
                </Button>
            </div>
            <DataTable
                columns={columnsWithActions}
                data={tokens}
                searchKey="token"
                searchPlaceholder="토큰, 정규형, 카테고리 검색..."
                loading={loading}
                pageSize={50}
                emptyMessage="토큰이 없습니다"
                emptyDescription="새 토큰을 등록해 주세요"
            />
            <TokenFormDialog
                open={formOpen}
                token={editToken}
                onClose={() => setFormOpen(false)}
                onSaved={fetchTokens}
            />
            <ConfirmDialog
                open={!!deactivateTarget}
                onOpenChange={(v) => {
                    if (!v) setDeactivateTarget(null);
                }}
                title="토큰 비활성화"
                description={`"${deactivateTarget?.token}" 토큰을 비활성화하시겠습니까?`}
                variant="destructive"
                confirmText="비활성화"
                onConfirm={handleDeactivate}
            />
        </div>
    );
}
