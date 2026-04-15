'use client';

import { useState, useRef } from 'react';
import {
    Button,
    Input,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { LoadingButton } from '@/components/loading-button';
import { Plus, Upload, Save, Trash2 } from 'lucide-react';

interface ProjectionRow {
    product_name: string;
    season_code: string;
    brand: string;
    projected_qty: number;
    unit: string;
    notes: string;
}

/** SPEC-08 Task 7.1: Projection 데이터 입력 UI */
export default function ProjectionInputPage() {
    const [rows, setRows] = useState<ProjectionRow[]>([]);
    const [saving, setSaving] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [newRow, setNewRow] = useState<ProjectionRow>({
        product_name: '',
        season_code: '',
        brand: 'MK',
        projected_qty: 0,
        unit: 'YD',
        notes: '',
    });
    const fileRef = useRef<HTMLInputElement>(null);

    const columns: ColumnDef<ProjectionRow>[] = [
        { accessorKey: 'product_name', header: '제품명' },
        { accessorKey: 'season_code', header: '시즌' },
        {
            accessorKey: 'brand',
            header: '브랜드',
            cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
        },
        {
            accessorKey: 'projected_qty',
            header: '예상 수량',
            cell: ({ row }) => (
                <span className="text-right block">
                    {row.original.projected_qty.toLocaleString()}
                </span>
            ),
        },
        { accessorKey: 'unit', header: '단위' },
        {
            accessorKey: 'notes',
            header: '비고',
            cell: ({ row }) => <span className="text-muted-foreground">{row.original.notes}</span>,
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <Button variant="ghost" size="icon" onClick={() => removeRow(row.index)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
            ),
        },
    ];

    function addRow() {
        if (!newRow.product_name || !newRow.season_code) {
            toast.error('제품명과 시즌은 필수입니다');
            return;
        }
        setRows([...rows, { ...newRow }]);
        setNewRow({
            product_name: '',
            season_code: '',
            brand: 'MK',
            projected_qty: 0,
            unit: 'YD',
            notes: '',
        });
        setDialogOpen(false);
    }

    function removeRow(idx: number) {
        setRows(rows.filter((_, i) => i !== idx));
    }

    async function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const { read, utils } = await import('xlsx');
            const buffer = await file.arrayBuffer();
            const wb = read(buffer, { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0] || ''];
            if (!sheet) return;
            const data = utils.sheet_to_json<Record<string, string | number>>(sheet);
            const mapped: ProjectionRow[] = data.map((r) => ({
                product_name: String(r['제품명'] || r['product_name'] || ''),
                season_code: String(r['시즌'] || r['season_code'] || ''),
                brand: String(r['브랜드'] || r['brand'] || 'MK'),
                projected_qty: Number(r['예상수량'] || r['projected_qty']) || 0,
                unit: String(r['단위'] || r['unit'] || 'YD'),
                notes: String(r['비고'] || r['notes'] || ''),
            }));
            setRows([...rows, ...mapped]);
            toast.success(`${mapped.length}건 로드 완료`);
        } catch {
            toast.error('Excel 파싱 실패');
        }
    }

    async function handleSave() {
        if (rows.length === 0) return;
        setSaving(true);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        let saved = 0;
        for (const row of rows) {
            const { data: season } = await supabase
                .from('seasons')
                .select('id')
                .eq('code', row.season_code)
                .single();
            const { data: product } = await supabase
                .from('products')
                .select('id')
                .ilike('canonical_name', row.product_name)
                .limit(1)
                .single();

            const { error } = await supabase.from('projections').insert({
                product_id: product?.id || null,
                season_id: season?.id || '',
                brand: row.brand,
                projected_quantity: row.projected_qty,
                unit: row.unit,
                notes: row.notes,
                created_by: user?.id,
            });
            if (!error) saved++;
        }

        toast.success(`${saved}건 저장 완료`);
        setRows([]);
        setSaving(false);
    }

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Projection 데이터 입력</h1>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => fileRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Excel 업로드
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".xlsx,.xls"
                        className="hidden"
                        onChange={handleExcelUpload}
                    />
                    <Button onClick={() => setDialogOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        수동 추가
                    </Button>
                    <LoadingButton
                        onClick={handleSave}
                        loading={saving}
                        disabled={rows.length === 0}
                    >
                        <Save className="mr-2 h-4 w-4" />
                        저장 ({rows.length}건)
                    </LoadingButton>
                </div>
            </div>

            <div className="flex-1 min-h-0">
                <VirtualDataTable data={rows} columns={columns} />
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Projection 수동 추가</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <Input
                            placeholder="제품명"
                            value={newRow.product_name}
                            onChange={(e) => setNewRow({ ...newRow, product_name: e.target.value })}
                        />
                        <Input
                            placeholder="시즌 코드"
                            value={newRow.season_code}
                            onChange={(e) => setNewRow({ ...newRow, season_code: e.target.value })}
                        />
                        <Select
                            value={newRow.brand}
                            onValueChange={(v) => setNewRow({ ...newRow, brand: v })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="MK">MK</SelectItem>
                                <SelectItem value="COACH">COACH</SelectItem>
                            </SelectContent>
                        </Select>
                        <Input
                            type="number"
                            placeholder="예상 수량"
                            value={newRow.projected_qty || ''}
                            onChange={(e) =>
                                setNewRow({ ...newRow, projected_qty: Number(e.target.value) })
                            }
                        />
                        <Input
                            placeholder="비고"
                            value={newRow.notes}
                            onChange={(e) => setNewRow({ ...newRow, notes: e.target.value })}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            취소
                        </Button>
                        <Button onClick={addRow}>추가</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
