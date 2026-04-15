'use client';

import { useState } from 'react';
import { BRANDS, PRODUCT_TYPES, PRODUCT_STATUSES } from '@solto/shared';
import type { Product } from '@solto/shared';
import {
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
    Button,
} from '@solto/ui';
import { createProduct, updateProduct } from '@/actions/products';

interface Props {
    open: boolean;
    product: Product | null;
    onClose: () => void;
    onSaved: () => void;
}

export function ProductFormDialog({ open, product, onClose, onSaved }: Props) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    // Form state
    const [canonicalName, setCanonicalName] = useState(product?.canonical_name ?? '');
    const [brand, setBrand] = useState(product?.brand ?? 'MK');
    const [productType, setProductType] = useState(product?.product_type ?? 'SIGNATURE');
    const [thicknessMm, setThicknessMm] = useState(product?.thickness_mm?.toString() ?? '');
    const [widthCm, setWidthCm] = useState(product?.width_cm?.toString() ?? '');
    const [backingType, setBackingType] = useState(product?.backing_type ?? '');
    const [coachTCode, setCoachTCode] = useState(product?.coach_t_code ?? '');
    const [moq, setMoq] = useState(product?.moq?.toString() ?? '');
    const [unit, setUnit] = useState(product?.unit ?? 'M');
    const [isDoubleSided, setIsDoubleSided] = useState(product?.is_double_sided ?? false);
    const [status, setStatus] = useState(product?.status ?? 'ACTIVE');

    // Reset form when product changes
    const resetForm = () => {
        setCanonicalName(product?.canonical_name ?? '');
        setBrand(product?.brand ?? 'MK');
        setProductType(product?.product_type ?? 'SIGNATURE');
        setThicknessMm(product?.thickness_mm?.toString() ?? '');
        setWidthCm(product?.width_cm?.toString() ?? '');
        setBackingType(product?.backing_type ?? '');
        setCoachTCode(product?.coach_t_code ?? '');
        setMoq(product?.moq?.toString() ?? '');
        setUnit(product?.unit ?? 'M');
        setIsDoubleSided(product?.is_double_sided ?? false);
        setStatus(product?.status ?? 'ACTIVE');
        setError('');
    };

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!canonicalName.trim()) {
            setError('제품명은 필수입니다');
            return;
        }
        setSaving(true);
        setError('');

        const payload: Record<string, unknown> = {
            canonical_name: canonicalName.trim(),
            brand,
            product_type: productType,
            thickness_mm: thicknessMm ? Number(thicknessMm) : null,
            width_cm: widthCm ? Number(widthCm) : null,
            backing_type: backingType || null,
            is_double_sided: isDoubleSided,
            coach_t_code: coachTCode || null,
            moq: moq ? Number(moq) : null,
            unit,
        };

        if (product) payload.status = status;

        const result = product
            ? await updateProduct(product.id, payload)
            : await createProduct(payload);

        setSaving(false);
        if (!result.success) {
            setError(result.message);
            return;
        }
        onSaved();
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) {
                    onClose();
                    resetForm();
                }
            }}
        >
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{product ? '제품 수정' : '제품 등록'}</DialogTitle>
                </DialogHeader>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                        <Label>제품명 *</Label>
                        <Input
                            value={canonicalName}
                            onChange={(e) => setCanonicalName(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>브랜드 *</Label>
                        <Select value={brand} onValueChange={(v) => setBrand(v as typeof brand)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {BRANDS.map((b) => (
                                    <SelectItem key={b} value={b}>
                                        {b}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>제품 유형 *</Label>
                        <Select
                            value={productType}
                            onValueChange={(v) => setProductType(v as typeof productType)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {PRODUCT_TYPES.map((t) => (
                                    <SelectItem key={t} value={t}>
                                        {t}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>두께 (mm)</Label>
                        <Input
                            type="number"
                            step="0.01"
                            value={thicknessMm}
                            onChange={(e) => setThicknessMm(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>폭 (cm)</Label>
                        <Input
                            type="number"
                            step="0.1"
                            value={widthCm}
                            onChange={(e) => setWidthCm(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>백킹 타입</Label>
                        <Input
                            value={backingType}
                            onChange={(e) => setBackingType(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Coach T코드</Label>
                        <Input value={coachTCode} onChange={(e) => setCoachTCode(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>MOQ</Label>
                        <Input type="number" value={moq} onChange={(e) => setMoq(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>단위</Label>
                        <Select value={unit} onValueChange={(v) => setUnit(v as typeof unit)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="M">M</SelectItem>
                                <SelectItem value="YD">YD</SelectItem>
                                <SelectItem value="KG">KG</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center gap-2 pt-5">
                        <input
                            type="checkbox"
                            id="is_double_sided"
                            checked={isDoubleSided}
                            onChange={(e) => setIsDoubleSided(e.target.checked)}
                            className="rounded border"
                        />
                        <Label htmlFor="is_double_sided">양면</Label>
                    </div>
                    {product && (
                        <div className="space-y-1.5">
                            <Label>상태</Label>
                            <Select
                                value={status}
                                onValueChange={(v) => setStatus(v as typeof status)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PRODUCT_STATUSES.map((s) => (
                                        <SelectItem key={s} value={s}>
                                            {s}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    <DialogFooter className="col-span-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                onClose();
                                resetForm();
                            }}
                        >
                            취소
                        </Button>
                        <Button type="submit" disabled={saving}>
                            {saving ? '저장 중...' : '저장'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
