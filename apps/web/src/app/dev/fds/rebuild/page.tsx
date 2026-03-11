'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Badge,
    Tabs,
    TabsContent,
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
    DialogFooter,
    VirtualDataTable,
} from '@solto/ui';
import { FileText, Plus, Save, GitCompare } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface FDSRecord {
    id: string;
    product_name: string;
    season_code: string;
    brand: string;
    fds_data: Record<string, string | number>;
    version: number;
    created_at: string;
}

const FDS_FIELDS = [
    { key: 'composition', label: '조성' },
    { key: 'weight', label: '중량 (g/m²)' },
    { key: 'width', label: '폭 (cm)' },
    { key: 'thickness', label: '두께 (mm)' },
    { key: 'tensile_strength', label: '인장강도' },
    { key: 'tear_strength', label: '인열강도' },
    { key: 'abrasion', label: '마모' },
    { key: 'color_fastness', label: '색상견뢰도' },
    { key: 'flammability', label: '난연성' },
    { key: 'phthalate', label: '프탈레이트' },
    { key: 'formaldehyde', label: '포름알데히드' },
    { key: 'notes', label: '비고' },
];

export default function FDSRebuildPage() {
    const [records, setRecords] = useState<FDSRecord[]>([]);
    const [selected, setSelected] = useState<FDSRecord | null>(null);
    const [editData, setEditData] = useState<Record<string, string | number>>({});
    const [compareRecord, setCompareRecord] = useState<FDSRecord | null>(null);
    const [showCompare, setShowCompare] = useState(false);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('development_records')
            .select('id, item_name, brand, fds_data, created_at, seasons(code)')
            .not('fds_data', 'is', null)
            .order('created_at', { ascending: false })
            .then(({ data }) => {
                setRecords(
                    (data || []).map((r) => {
                        const row = r as Record<string, unknown>;
                        return {
                            id: r.id,
                            product_name: (r.item_name || '') as string,
                            season_code: ((row.seasons as { code: string } | null)?.code ||
                                '') as string,
                            brand: r.brand,
                            fds_data: (r.fds_data || {}) as Record<string, string | number>,
                            version: 1,
                            created_at: r.created_at || '',
                        };
                    }),
                );
            });
    }, []);

    const selectRecord = (r: FDSRecord) => {
        setSelected(r);
        setEditData({ ...r.fds_data });
    };

    const saveChanges = async () => {
        if (!selected) return;
        const supabase = createClient();
        const { error } = await supabase
            .from('development_records')
            .update({ fds_data: editData })
            .eq('id', selected.id);
        if (error) {
            toast.error('저장 실패');
            return;
        }
        toast.success('FDS가 업데이트되었습니다');
        setSelected({ ...selected, fds_data: editData, version: (selected.version || 1) + 1 });
    };

    interface CompareRow {
        key: string;
        label: string;
        current: string;
        previous: string;
        changed: string;
    }

    const compareColumns: ColumnDef<CompareRow>[] = [
        {
            accessorKey: 'label',
            header: '항목',
            cell: ({ row }) => <span className="font-medium">{row.original.label}</span>,
        },
        {
            accessorKey: 'current',
            header: () => <div className="text-center">현재 ({compareRecord?.season_code})</div>,
            cell: ({ row }) => <div className="text-center">{row.original.current}</div>,
        },
        {
            accessorKey: 'previous',
            header: () => <div className="text-center">이전</div>,
            cell: ({ row }) => (
                <div className="text-center text-muted-foreground">{row.original.previous}</div>
            ),
        },
        {
            accessorKey: 'changed',
            header: () => <div className="text-center">변경</div>,
            cell: ({ row }) => <div className="text-center">{row.original.changed}</div>,
        },
    ];

    const compareData: CompareRow[] = compareRecord
        ? FDS_FIELDS.map((f) => ({
              key: f.key,
              label: f.label,
              current: String(compareRecord.fds_data[f.key] || '-'),
              previous: '-',
              changed: '-',
          }))
        : [];

    const filtered = records.filter(
        (r) => !search || r.product_name?.toLowerCase().includes(search.toLowerCase()),
    );

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">FDS (Fabric Data Sheet) 관리</h1>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">FDS 목록</CardTitle>
                        <Input
                            placeholder="제품명 검색..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="mt-2"
                        />
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="max-h-[600px] overflow-auto">
                            {filtered.map((r) => (
                                <div
                                    key={r.id}
                                    className={`p-3 border-b cursor-pointer hover:bg-muted/30 ${selected?.id === r.id ? 'bg-muted/50' : ''}`}
                                    onClick={() => selectRecord(r)}
                                >
                                    <div className="font-medium text-sm">{r.product_name}</div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <Badge variant="outline" className="text-[10px]">
                                            {r.season_code}
                                        </Badge>
                                        <Badge variant="secondary" className="text-[10px]">
                                            {r.brand}
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground">
                                            v{r.version}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <div className="lg:col-span-2">
                    {!selected ? (
                        <Card>
                            <CardContent className="py-12 text-center text-muted-foreground">
                                <FileText className="size-12 mx-auto mb-2" />
                                FDS를 선택하세요
                            </CardContent>
                        </Card>
                    ) : (
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm">
                                        {selected.product_name} — FDS v{selected.version}
                                    </CardTitle>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                setCompareRecord(selected);
                                                setShowCompare(true);
                                            }}
                                        >
                                            <GitCompare className="size-4 mr-1" />
                                            비교
                                        </Button>
                                        <Button size="sm" onClick={saveChanges}>
                                            <Save className="size-4 mr-1" />
                                            저장
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {FDS_FIELDS.map((f) => (
                                        <div key={f.key} className="space-y-1">
                                            <label className="text-xs text-muted-foreground">
                                                {f.label}
                                            </label>
                                            <Input
                                                value={String(editData[f.key] || '')}
                                                onChange={(e) =>
                                                    setEditData((p) => ({
                                                        ...p,
                                                        [f.key]: e.target.value,
                                                    }))
                                                }
                                                placeholder={f.label}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

            <Dialog open={showCompare} onOpenChange={setShowCompare}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>FDS 시즌 간 비교</DialogTitle>
                    </DialogHeader>
                    <div className="text-sm text-muted-foreground mb-2">
                        같은 제품의 다른 시즌 FDS와 비교합니다.
                    </div>
                    {compareRecord && (
                        <VirtualDataTable data={compareData} columns={compareColumns} />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
