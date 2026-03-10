'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { uploadPO } from '@/actions/po';
import type { Supplier, Season, Brand } from '@solto/shared';
import { getActiveSuppliers, getActiveSeasons } from '@/actions/master-data';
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
} from '@solto/ui';
import { toast } from 'sonner';

const ACCEPTED_TYPES = [
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
];

export default function POUploadPage() {
    const router = useRouter();
    const [file, setFile] = useState<File | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [loading, setLoading] = useState(false);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [form, setForm] = useState({
        po_number: '',
        supplier_id: '',
        season_id: '',
        brand: 'COACH' as Brand,
        received_date: new Date().toISOString().split('T')[0],
        notes: '',
    });

    useEffect(() => {
        async function load() {
            try {
                const [suppData, seaData] = await Promise.all([
                    getActiveSuppliers(),
                    getActiveSeasons(),
                ]);
                setSuppliers(suppData);
                setSeasons(seaData);
            } catch {
                /* ignore */
            }
        }
        load();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files[0];
        if (f && ACCEPTED_TYPES.includes(f.type)) setFile(f);
        else toast.error('지원하지 않는 파일 형식입니다 (PDF, XLS, XLSX, JPG, PNG만 가능)');
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (f && ACCEPTED_TYPES.includes(f.type)) setFile(f);
        else if (f) toast.error('지원하지 않는 파일 형식입니다');
    };

    const handleSubmit = async () => {
        if (!form.po_number || !form.supplier_id || !form.season_id) {
            toast.error('필수 항목을 입력하세요');
            return;
        }
        setLoading(true);
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => {
            if (v != null) fd.append(k, String(v));
        });
        if (file) fd.append('file', file);

        const result = await uploadPO(fd);
        setLoading(false);

        if (result.success) {
            toast.success(`PO #${form.po_number} 업로드 완료`);
            router.push('/po');
        } else {
            toast.error(result.message);
        }
    };

    return (
        <div className="mx-auto max-w-2xl space-y-4 p-4">
            <h1 className="text-lg font-semibold">PO 업로드</h1>

            {/* 드래그앤드롭 영역 */}
            <Card>
                <CardContent className="p-4">
                    <div
                        className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition ${
                            dragOver
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-300 hover:border-gray-400'
                        }`}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('file-input')?.click()}
                    >
                        {file ? (
                            <div className="text-center">
                                <p className="text-sm font-medium">{file.name}</p>
                                <p className="text-xs text-gray-500">
                                    {(file.size / 1024).toFixed(1)} KB
                                </p>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="mt-2"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setFile(null);
                                    }}
                                >
                                    파일 제거
                                </Button>
                            </div>
                        ) : (
                            <div className="text-center text-sm text-gray-500">
                                <p>파일을 드래그하거나 클릭하여 선택</p>
                                <p className="text-xs">PDF, XLS, XLSX, JPG, PNG (최대 50MB)</p>
                            </div>
                        )}
                    </div>
                    <input
                        id="file-input"
                        type="file"
                        className="hidden"
                        accept=".pdf,.xls,.xlsx,.jpg,.jpeg,.png"
                        onChange={handleFileSelect}
                    />
                </CardContent>
            </Card>

            {/* PO 메타데이터 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">PO 정보</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label htmlFor="po_number">PO 번호 *</Label>
                            <Input
                                id="po_number"
                                value={form.po_number}
                                onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                                placeholder="PO-2026-001"
                            />
                        </div>
                        <div>
                            <Label htmlFor="brand">브랜드 *</Label>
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
                            <Label htmlFor="supplier_id">업체 *</Label>
                            <Select
                                value={form.supplier_id}
                                onValueChange={(v) => setForm({ ...form, supplier_id: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="업체 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {suppliers.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            {s.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label htmlFor="season_id">시즌 *</Label>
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
                            <Label htmlFor="received_date">수신일</Label>
                            <Input
                                id="received_date"
                                type="date"
                                value={form.received_date}
                                onChange={(e) =>
                                    setForm({ ...form, received_date: e.target.value })
                                }
                            />
                        </div>
                    </div>
                    <div>
                        <Label htmlFor="notes">메모</Label>
                        <Input
                            id="notes"
                            value={form.notes}
                            onChange={(e) => setForm({ ...form, notes: e.target.value })}
                            placeholder="메모 (선택)"
                        />
                    </div>
                </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => router.push('/po')}>
                    취소
                </Button>
                <Button onClick={handleSubmit} disabled={loading}>
                    {loading ? '업로드 중...' : 'PO 업로드'}
                </Button>
            </div>
        </div>
    );
}
