'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Product, ProductAlias } from '@solto/shared';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    Button,
    Input,
    Badge,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Trash2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { createProductAlias, verifyProductAlias } from '@/actions/products';
import { createClient } from '@solto/supabase/client';

interface Props {
    open: boolean;
    product: Product | null;
    onClose: () => void;
}

export function ProductAliasDialog({ open, product, onClose }: Props) {
    const [aliases, setAliases] = useState<ProductAlias[]>([]);
    const [loading, setLoading] = useState(false);
    const [newAlias, setNewAlias] = useState('');

    const fetchAliases = useCallback(async () => {
        if (!product) return;
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('product_aliases')
            .select('*')
            .eq('product_id', product.id)
            .order('created_at', { ascending: false });
        setAliases((data ?? []) as ProductAlias[]);
        setLoading(false);
    }, [product]);

    useEffect(() => {
        if (open && product) fetchAliases();
    }, [open, product, fetchAliases]);

    async function handleAdd() {
        if (!product || !newAlias.trim()) return;
        const result = await createProductAlias({
            product_id: product.id,
            alias_name: newAlias.trim(),
        });
        if (result.success) {
            toast.success('별칭이 추가되었습니다');
            setNewAlias('');
            fetchAliases();
        } else {
            toast.error(result.message);
        }
    }

    async function handleVerify(aliasId: string) {
        const result = await verifyProductAlias(aliasId);
        if (result.success) {
            toast.success('별칭이 확인되었습니다');
            fetchAliases();
        } else {
            toast.error(result.message);
        }
    }

    async function handleDelete(aliasId: string) {
        const supabase = createClient();
        const { error } = await supabase.from('product_aliases').delete().eq('id', aliasId);
        if (error) {
            toast.error(error.message);
        } else {
            toast.success('별칭이 삭제되었습니다');
            fetchAliases();
        }
    }

    const aliasColumns: ColumnDef<ProductAlias>[] = [
        {
            accessorKey: 'alias_name',
            header: '별칭',
            cell: ({ row }) => <span className="text-sm">{row.original.alias_name}</span>,
        },
        {
            id: 'confidence',
            header: '신뢰도',
            cell: ({ row }) => (
                <Badge variant="outline">
                    {((row.original.confidence ?? 0) * 100).toFixed(0)}%
                </Badge>
            ),
        },
        {
            id: 'verified',
            header: '상태',
            cell: ({ row }) =>
                row.original.verified ? (
                    <Badge variant="default">확인됨</Badge>
                ) : (
                    <Badge variant="secondary">미확인</Badge>
                ),
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => {
                const a = row.original;
                return (
                    <div className="flex gap-1">
                        {!a.verified && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                onClick={() => handleVerify(a.id)}
                            >
                                <CheckCircle className="size-3.5 text-green-600" />
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            onClick={() => handleDelete(a.id)}
                        >
                            <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) onClose();
            }}
        >
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{product?.canonical_name} — 별칭 관리</DialogTitle>
                </DialogHeader>

                {/* Add new alias */}
                <div className="flex gap-2">
                    <Input
                        placeholder="새 별칭 입력..."
                        value={newAlias}
                        onChange={(e) => setNewAlias(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAdd();
                            }
                        }}
                        className="flex-1"
                    />
                    <Button size="sm" onClick={handleAdd} disabled={!newAlias.trim()}>
                        <Plus className="mr-1 size-4" />
                        추가
                    </Button>
                </div>

                {/* Alias list */}
                {loading ? (
                    <p className="text-sm text-muted-foreground">로딩 중...</p>
                ) : aliases.length === 0 ? (
                    <p className="text-sm text-muted-foreground">등록된 별칭이 없습니다</p>
                ) : (
                    <div className="max-h-64 overflow-auto rounded-md border">
                        <VirtualDataTable data={aliases} columns={aliasColumns} />
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
