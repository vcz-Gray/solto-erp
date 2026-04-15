'use client';

import { useState } from 'react';
import { createClient } from '@solto/supabase/client';
import {
    Button,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Input,
    Label,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
    Badge,
} from '@solto/ui';
import { Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingButton } from '@/components/loading-button';
import { ConfirmDialog } from '@/components/confirm-dialog';

// ─── Batch Alias Update ─────────────────────────────────────────────────────

function BatchAliasUpdate() {
    const [productId, setProductId] = useState('');
    const [oldAlias, setOldAlias] = useState('');
    const [newAlias, setNewAlias] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleUpdate() {
        if (!productId || !oldAlias) return;
        setLoading(true);
        const supabase = createClient();
        const { count, error } = await supabase
            .from('product_aliases')
            .update({ alias_name: newAlias || oldAlias, verified: true })
            .eq('product_id', productId)
            .eq('alias_name', oldAlias);
        setLoading(false);
        if (error) toast.error(error.message);
        else toast.success(`${count ?? 0}건 업데이트 완료`);
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">ProductAlias 일괄 수정</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                        <Label>제품 ID</Label>
                        <Input
                            value={productId}
                            onChange={(e) => setProductId(e.target.value)}
                            placeholder="UUID"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>기존 별칭</Label>
                        <Input value={oldAlias} onChange={(e) => setOldAlias(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>새 별칭 (비워두면 기존 유지)</Label>
                        <Input value={newAlias} onChange={(e) => setNewAlias(e.target.value)} />
                    </div>
                </div>
                <LoadingButton size="sm" onClick={handleUpdate} loading={loading}>
                    일괄 수정
                </LoadingButton>
            </CardContent>
        </Card>
    );
}

// ─── Batch OrderLine Update ──────────────────────────────────────────────────

function BatchOrderLineUpdate() {
    const [field, setField] = useState('');
    const [oldValue, setOldValue] = useState('');
    const [newValue, setNewValue] = useState('');
    const [seasonId, setSeasonId] = useState('');
    const [loading, setLoading] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    async function handleUpdate() {
        if (!field || !seasonId) return;
        setLoading(true);
        const supabase = createClient();
        let query = supabase
            .from('order_lines')
            .update({ [field]: newValue || null })
            .eq('season_id', seasonId);
        if (oldValue) query = query.eq(field, oldValue);
        const { count, error } = await query;
        setLoading(false);
        if (error) toast.error(error.message);
        else toast.success(`${count ?? 0}건 업데이트 완료`);
        setConfirmOpen(false);
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">OrderLine 일괄 보정</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>시즌 ID *</Label>
                        <Input
                            value={seasonId}
                            onChange={(e) => setSeasonId(e.target.value)}
                            placeholder="UUID"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>필드명 *</Label>
                        <Input
                            value={field}
                            onChange={(e) => setField(e.target.value)}
                            placeholder="예: status, destination"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>기존 값 (비워두면 전체)</Label>
                        <Input value={oldValue} onChange={(e) => setOldValue(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>새 값</Label>
                        <Input value={newValue} onChange={(e) => setNewValue(e.target.value)} />
                    </div>
                </div>
                <Button size="sm" variant="destructive" onClick={() => setConfirmOpen(true)}>
                    일괄 보정
                </Button>
                <ConfirmDialog
                    open={confirmOpen}
                    onOpenChange={setConfirmOpen}
                    title="일괄 보정 확인"
                    description={`시즌 ${seasonId}의 ${field} 필드를 "${oldValue || '전체'}" → "${newValue}"로 변경합니다. 이 작업은 되돌릴 수 없습니다.`}
                    variant="destructive"
                    confirmText="보정 실행"
                    onConfirm={handleUpdate}
                    loading={loading}
                />
            </CardContent>
        </Card>
    );
}

// ─── Soft Delete Recovery ────────────────────────────────────────────────────

function SoftDeleteRecovery() {
    const [table, setTable] = useState('products');
    const [recordId, setRecordId] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleRecover() {
        if (!recordId) return;
        setLoading(true);
        const supabase = createClient();
        const { error } = await supabase
            .from(table as 'products')
            .update({ deleted_at: null })
            .eq('id', recordId);
        setLoading(false);
        if (error) toast.error(error.message);
        else toast.success('복구 완료');
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">Soft Delete 복구</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>테이블</Label>
                        <Input
                            value={table}
                            onChange={(e) => setTable(e.target.value)}
                            placeholder="products, colors, suppliers"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>레코드 ID</Label>
                        <Input
                            value={recordId}
                            onChange={(e) => setRecordId(e.target.value)}
                            placeholder="UUID"
                        />
                    </div>
                </div>
                <LoadingButton size="sm" onClick={handleRecover} loading={loading}>
                    복구
                </LoadingButton>
            </CardContent>
        </Card>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function DataCorrectionPage() {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Wrench className="size-5 text-muted-foreground" />
                <h1 className="text-lg font-semibold">데이터 수작업 보정</h1>
                <Badge variant="destructive">관리자 전용</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
                데이터 일괄 수정, 보정, 복구 작업을 수행합니다. 주의하여 사용하세요.
            </p>
            <Tabs defaultValue="alias">
                <TabsList>
                    <TabsTrigger value="alias">별칭 수정</TabsTrigger>
                    <TabsTrigger value="orderline">오더 보정</TabsTrigger>
                    <TabsTrigger value="recovery">삭제 복구</TabsTrigger>
                </TabsList>
                <TabsContent value="alias" className="mt-4">
                    <BatchAliasUpdate />
                </TabsContent>
                <TabsContent value="orderline" className="mt-4">
                    <BatchOrderLineUpdate />
                </TabsContent>
                <TabsContent value="recovery" className="mt-4">
                    <SoftDeleteRecovery />
                </TabsContent>
            </Tabs>
        </div>
    );
}
