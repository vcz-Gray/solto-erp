'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getShipmentTargets, createAndConfirmShipment } from '@/actions/shipment';
import { getActiveSeasons } from '@/actions/master-data';
import type { ShipmentTargetLine, Brand, Season, Factory } from '@solto/shared';
import { getActiveFactories } from '@/actions/factories';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';

interface LineInput {
    order_line_id: string;
    shipped_quantity: number;
    roll_count: number;
    weight_kg: number;
    selected: boolean;
}

export default function ShipmentNewPage() {
    const router = useRouter();
    const [factories, setFactories] = useState<Factory[]>([]);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [targets, setTargets] = useState<ShipmentTargetLine[]>([]);
    const [lineInputs, setLineInputs] = useState<Map<string, LineInput>>(new Map());
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [form, setForm] = useState({
        factory_id: '',
        season_id: '',
        brand: 'COACH' as Brand,
        shipment_date: new Date().toISOString().split('T')[0] as string,
        ship_method: 'SEA',
        destination: '',
        origin: '',
        shipment_type: 'EXPORT',
        notes: '',
    });

    useEffect(() => {
        Promise.all([getActiveFactories(), getActiveSeasons()]).then(([f, s]) => {
            setFactories(f);
            setSeasons(s);
        });
    }, []);

    useEffect(() => {
        if (form.factory_id) {
            setLoading(true);
            getShipmentTargets({ factory_id: form.factory_id, brand: form.brand }).then((data) => {
                setTargets(data);
                const inputs = new Map<string, LineInput>();
                data.forEach((t) =>
                    inputs.set(t.id, {
                        order_line_id: t.id,
                        shipped_quantity: t.open_quantity,
                        roll_count: 0,
                        weight_kg: 0,
                        selected: false,
                    }),
                );
                setLineInputs(inputs);
                setLoading(false);
            });
        }
    }, [form.factory_id, form.brand]);

    function toggleLine(id: string) {
        setLineInputs((prev) => {
            const next = new Map(prev);
            const item = next.get(id);
            if (item) next.set(id, { ...item, selected: !item.selected });
            return next;
        });
    }

    function updateLineInput(id: string, field: keyof LineInput, value: number) {
        setLineInputs((prev) => {
            const next = new Map(prev);
            const item = next.get(id);
            if (item) next.set(id, { ...item, [field]: value });
            return next;
        });
    }

    async function handleSubmit() {
        const selectedLines = [...lineInputs.values()].filter((l) => l.selected);
        if (selectedLines.length === 0) {
            toast.error('출고 라인을 선택하세요');
            return;
        }
        if (!form.factory_id || !form.season_id) {
            toast.error('필수 항목을 입력하세요');
            return;
        }

        setSubmitting(true);
        const result = await createAndConfirmShipment({
            ...form,
            lines: selectedLines.map((l) => ({
                order_line_id: l.order_line_id,
                shipped_quantity: l.shipped_quantity,
                roll_count: l.roll_count,
                weight_kg: l.weight_kg,
            })),
        });
        setSubmitting(false);

        if (result.success) {
            const s = result.data as { invoice_number: string; id: string };
            toast.success(`출고 확정: ${s.invoice_number}`);
            router.push(`/shipment/${s.id}`);
        } else {
            toast.error(result.message);
        }
    }

    const selectedCount = [...lineInputs.values()].filter((l) => l.selected).length;
    const totalQty = [...lineInputs.values()]
        .filter((l) => l.selected)
        .reduce((s, l) => s + l.shipped_quantity, 0);
    const totalRolls = [...lineInputs.values()]
        .filter((l) => l.selected)
        .reduce((s, l) => s + l.roll_count, 0);
    const fmt = (n: number) =>
        n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const targetColumns: ColumnDef<ShipmentTargetLine>[] = [
        {
            id: 'select',
            header: '',
            cell: ({ row }) => {
                const inp = lineInputs.get(row.original.id);
                return (
                    <input
                        type="checkbox"
                        checked={inp?.selected || false}
                        onChange={() => toggleLine(row.original.id)}
                    />
                );
            },
        },
        {
            accessorKey: 'po_number',
            header: 'PO번호',
            cell: ({ row }) => <span className="text-xs">{row.original.po_number || '-'}</span>,
        },
        {
            accessorKey: 'supplier_name',
            header: '업체',
            cell: ({ row }) => <span className="text-xs">{row.original.supplier_name || '-'}</span>,
        },
        {
            accessorKey: 'product_name',
            header: '제품',
            cell: ({ row }) => <span className="text-xs">{row.original.product_name || '-'}</span>,
        },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => <span className="text-xs">{row.original.color_name || '-'}</span>,
        },
        {
            accessorKey: 'open_quantity',
            header: '미출고',
            cell: ({ row }) => (
                <span className="text-right text-xs block">{fmt(row.original.open_quantity)}</span>
            ),
        },
        {
            id: 'shipped_quantity',
            header: '출고수량',
            cell: ({ row }) => {
                const inp = lineInputs.get(row.original.id);
                return (
                    <Input
                        type="number"
                        className="h-7 text-xs"
                        value={inp?.shipped_quantity || 0}
                        onChange={(e) =>
                            updateLineInput(
                                row.original.id,
                                'shipped_quantity',
                                Number(e.target.value),
                            )
                        }
                    />
                );
            },
        },
        {
            id: 'roll_count',
            header: '롤 수',
            cell: ({ row }) => {
                const inp = lineInputs.get(row.original.id);
                return (
                    <Input
                        type="number"
                        className="h-7 text-xs"
                        value={inp?.roll_count || 0}
                        onChange={(e) =>
                            updateLineInput(row.original.id, 'roll_count', Number(e.target.value))
                        }
                    />
                );
            },
        },
    ];

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-lg font-semibold">출고 등록</h1>

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">출고 정보</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-4 gap-3">
                        <div>
                            <Label>공장 *</Label>
                            <Select
                                value={form.factory_id}
                                onValueChange={(v) => setForm({ ...form, factory_id: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="공장 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {factories.map((f) => (
                                        <SelectItem key={f.id} value={f.id}>
                                            {f.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>브랜드 *</Label>
                            <Select
                                value={form.brand}
                                onValueChange={(v) => setForm({ ...form, brand: v as Brand })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="MK">MK</SelectItem>
                                    <SelectItem value="COACH">Coach</SelectItem>
                                    <SelectItem value="KS">KS</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>시즌 *</Label>
                            <Select
                                value={form.season_id}
                                onValueChange={(v) => setForm({ ...form, season_id: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="시즌 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {seasons.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.code}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>출고일 *</Label>
                            <Input
                                type="date"
                                value={form.shipment_date}
                                onChange={(e) =>
                                    setForm({ ...form, shipment_date: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <Label>배송 방법</Label>
                            <Select
                                value={form.ship_method}
                                onValueChange={(v) => setForm({ ...form, ship_method: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="AIR">AIR</SelectItem>
                                    <SelectItem value="SEA">SEA</SelectItem>
                                    <SelectItem value="TRUCK">TRUCK</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>출고 유형</Label>
                            <Select
                                value={form.shipment_type}
                                onValueChange={(v) => setForm({ ...form, shipment_type: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="EXPORT">해외 출고</SelectItem>
                                    <SelectItem value="DOMESTIC">국내 출고</SelectItem>
                                    <SelectItem value="SAMPLE">샘플</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>출발지</Label>
                            <Input
                                value={form.origin}
                                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                                placeholder="예: 베트남"
                            />
                        </div>
                        <div>
                            <Label>도착지</Label>
                            <Input
                                value={form.destination}
                                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                                placeholder="예: 한국"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {form.factory_id && (
                <Card>
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-sm">미출고 오더 라인</CardTitle>
                            <span className="text-xs text-gray-500">
                                선택 {selectedCount}건 / 수량 {fmt(totalQty)} / 롤 {totalRolls}
                            </span>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <VirtualDataTable data={targets} columns={targetColumns} />
                    </CardContent>
                </Card>
            )}

            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => router.push('/shipment')}>
                    취소
                </Button>
                <Button onClick={handleSubmit} disabled={submitting || selectedCount === 0}>
                    {submitting ? '처리 중...' : `출고 확정 (${selectedCount}건)`}
                </Button>
            </div>
        </div>
    );
}
