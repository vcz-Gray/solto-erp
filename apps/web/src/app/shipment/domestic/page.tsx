'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Badge,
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
} from '@solto/ui';
import { Plus, Truck, Loader2, Mail, User } from 'lucide-react';
import { createClient } from '@solto/supabase/client';
import { createDomesticSimpleShipment, getShipmentTargets } from '@/actions/shipment';

interface Supplier {
    id: string;
    name: string;
    email: string | null;
    contact_person: string | null;
    is_domestic: boolean;
}

export default function DomesticShipmentPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [targets, setTargets] = useState<Awaited<ReturnType<typeof getShipmentTargets>>>([]);
    const [selectedLines, setSelectedLines] = useState<Set<string>>(new Set());
    const [shipDate, setShipDate] = useState(new Date().toISOString().split('T')[0]!);
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [showNewSupplier, setShowNewSupplier] = useState(false);
    const [newSupplier, setNewSupplier] = useState({ name: '', email: '', contact: '' });

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('suppliers')
            .select('id, name, email, contact_person, is_domestic')
            .eq('is_domestic', true)
            .order('name')
            .then(({ data }) => {
                setSuppliers((data || []) as Supplier[]);
            });
    }, []);

    useEffect(() => {
        if (!selectedSupplier) return;
        getShipmentTargets({ search: '' }).then(setTargets);
    }, [selectedSupplier]);

    const toggleLine = (id: string) => {
        setSelectedLines((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const handleShip = async () => {
        if (!selectedSupplier || selectedLines.size === 0) {
            toast.error('업체와 출고 라인을 선택하세요');
            return;
        }
        setLoading(true);
        try {
            const lines = targets
                .filter((t) => selectedLines.has(t.id))
                .map((t) => ({
                    order_line_id: t.id,
                    shipped_quantity: t.open_quantity,
                    roll_count: 1,
                }));
            const result = await createDomesticSimpleShipment({
                supplier_id: selectedSupplier,
                season_id: targets.find((t) => selectedLines.has(t.id))?.season_id || '',
                brand: targets.find((t) => selectedLines.has(t.id))?.brand || 'MK',
                shipment_date: shipDate,
                notes,
                lines,
            });
            if (result.success) {
                toast.success('국내 간편 출고가 완료되었습니다');
                setSelectedLines(new Set());
            } else {
                toast.error(result.message || '출고 실패');
            }
        } catch {
            toast.error('출고 처리 중 오류');
        } finally {
            setLoading(false);
        }
    };

    const handleAddSupplier = async () => {
        if (!newSupplier.name) return;
        const supabase = createClient();
        const { data, error } = await supabase
            .from('suppliers')
            .insert({
                name: newSupplier.name,
                email: newSupplier.email || null,
                contact_person: newSupplier.contact || null,
                is_domestic: true,
            })
            .select('id, name, email, contact_person, is_domestic')
            .single();
        if (error) {
            toast.error('업체 등록 실패');
            return;
        }
        setSuppliers((prev) => [...prev, data as Supplier]);
        setSelectedSupplier(data.id);
        setShowNewSupplier(false);
        setNewSupplier({ name: '', email: '', contact: '' });
        toast.success('국내 업체가 등록되었습니다');
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold">국내 소규모 거래선 출고</h1>
                    <p className="text-sm text-muted-foreground">
                        개인 이메일(한메일/네이버) 업체 지원 · 거래명세표 전용 워크플로우
                    </p>
                </div>
                <Button variant="outline" onClick={() => setShowNewSupplier(true)}>
                    <Plus className="size-4 mr-2" />
                    업체 등록
                </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">출고 정보</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs text-muted-foreground">거래선</label>
                            <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                                <SelectTrigger>
                                    <SelectValue placeholder="업체 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {suppliers.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            <div className="flex items-center gap-2">
                                                <User className="size-3" />
                                                {s.name}
                                                {s.email && (
                                                    <span className="text-xs text-muted-foreground">
                                                        ({s.email})
                                                    </span>
                                                )}
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-muted-foreground">출고일</label>
                            <Input
                                type="date"
                                value={shipDate}
                                onChange={(e) => setShipDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-muted-foreground">비고</label>
                            <Input
                                placeholder="비고"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        </div>
                        <Button
                            className="w-full"
                            onClick={handleShip}
                            disabled={loading || selectedLines.size === 0}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="size-4 mr-2 animate-spin" />
                                    처리 중...
                                </>
                            ) : (
                                <>
                                    <Truck className="size-4 mr-2" />
                                    간편 출고
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">
                                출고 대상 라인{' '}
                                <Badge className="ml-2">{selectedLines.size}건 선택</Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {targets.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-8 text-center">
                                    업체를 선택하면 출고 가능한 라인이 표시됩니다
                                </p>
                            ) : (
                                <div className="border rounded-lg overflow-auto max-h-[500px]">
                                    <table className="w-full text-sm">
                                        <thead className="bg-muted/50 sticky top-0">
                                            <tr>
                                                <th className="p-2 w-8">
                                                    <input
                                                        type="checkbox"
                                                        onChange={(e) => {
                                                            if (e.target.checked)
                                                                setSelectedLines(
                                                                    new Set(
                                                                        targets.map((t) => t.id),
                                                                    ),
                                                                );
                                                            else setSelectedLines(new Set());
                                                        }}
                                                    />
                                                </th>
                                                <th className="p-2 text-left">PO</th>
                                                <th className="p-2 text-left">제품</th>
                                                <th className="p-2 text-left">칼라</th>
                                                <th className="p-2 text-right">잔량</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {targets.map((t) => (
                                                <tr
                                                    key={t.id}
                                                    className="border-t cursor-pointer hover:bg-muted/30"
                                                    onClick={() => toggleLine(t.id)}
                                                >
                                                    <td className="p-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedLines.has(t.id)}
                                                            readOnly
                                                        />
                                                    </td>
                                                    <td className="p-2">{t.po_number || '-'}</td>
                                                    <td className="p-2">{t.product_name || '-'}</td>
                                                    <td className="p-2">{t.color_name || '-'}</td>
                                                    <td className="p-2 text-right">
                                                        {t.open_quantity.toLocaleString()} {t.unit}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Dialog open={showNewSupplier} onOpenChange={setShowNewSupplier}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>국내 업체 등록</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <Input
                            placeholder="업체명 *"
                            value={newSupplier.name}
                            onChange={(e) =>
                                setNewSupplier((p) => ({ ...p, name: e.target.value }))
                            }
                        />
                        <Input
                            placeholder="이메일 (한메일/네이버 가능)"
                            value={newSupplier.email}
                            onChange={(e) =>
                                setNewSupplier((p) => ({ ...p, email: e.target.value }))
                            }
                        />
                        <Input
                            placeholder="담당자명"
                            value={newSupplier.contact}
                            onChange={(e) =>
                                setNewSupplier((p) => ({ ...p, contact: e.target.value }))
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowNewSupplier(false)}>
                            취소
                        </Button>
                        <Button onClick={handleAddSupplier} disabled={!newSupplier.name}>
                            등록
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
