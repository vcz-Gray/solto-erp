'use client';

import { useState } from 'react';
import { generateSubmissionForm } from '@/actions/labels';
import type { SubmissionFormData } from '@solto/shared';
import { Button, Input, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

export default function SubmissionFormPage() {
    const [form, setForm] = useState({
        item_name: '',
        color_name: '',
        t_code: '',
        fabric_info: '',
        supplier_name: '',
        quantity: '',
    });
    const [preview, setPreview] = useState<SubmissionFormData | null>(null);
    const [generating, setGenerating] = useState(false);

    const handleGenerate = async () => {
        if (!form.item_name || !form.supplier_name) return;
        setGenerating(true);
        const result = await generateSubmissionForm({
            ...form,
            quantity: Number(form.quantity) || 0,
        });
        if (result.success && result.data) setPreview(result.data);
        setGenerating(false);
    };

    const previewData = preview ? [preview] : [];
    const columns: ColumnDef<SubmissionFormData, unknown>[] = [
        { accessorKey: 'item_name', header: '아이템명' },
        { accessorKey: 'color_name', header: '칼라' },
        { accessorKey: 't_code', header: 'T코드', cell: ({ row }) => row.original.t_code || '-' },
        { accessorKey: 'fabric_info', header: '원단정보' },
        { accessorKey: 'supplier_name', header: '업체' },
        { accessorKey: 'quantity', header: '수량' },
    ];

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-lg font-semibold">Submission Form (Coach)</h1>
            <div className="grid grid-cols-3 gap-3 p-4 border rounded-md bg-gray-50">
                <Input
                    placeholder="아이템명 *"
                    value={form.item_name}
                    onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                />
                <Input
                    placeholder="칼라"
                    value={form.color_name}
                    onChange={(e) => setForm({ ...form, color_name: e.target.value })}
                />
                <Input
                    placeholder="T코드"
                    value={form.t_code}
                    onChange={(e) => setForm({ ...form, t_code: e.target.value })}
                />
                <Input
                    placeholder="원단정보"
                    value={form.fabric_info}
                    onChange={(e) => setForm({ ...form, fabric_info: e.target.value })}
                />
                <Input
                    placeholder="업체명 *"
                    value={form.supplier_name}
                    onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
                />
                <Input
                    placeholder="수량"
                    type="number"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
            </div>
            <div className="flex gap-2">
                <Button
                    onClick={handleGenerate}
                    disabled={generating || !form.item_name || !form.supplier_name}
                >
                    미리보기 생성
                </Button>
            </div>
            {preview && <VirtualDataTable columns={columns} data={previewData} emptyMessage="" />}
        </div>
    );
}
