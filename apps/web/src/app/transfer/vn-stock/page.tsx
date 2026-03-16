'use client';

import { useState } from 'react';
import { importVNStock } from '@/actions/transfer';
import { Button, Input, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

type StockEntry = {
    transfer_paper_id: string;
    roll_number: string;
    fg_stock: number;
    film_stock: number;
};

export default function VNStockPage() {
    const [entries, setEntries] = useState<StockEntry[]>([]);
    const [paperId, setPaperId] = useState('');
    const [rollNumber, setRollNumber] = useState('');
    const [fgStock, setFgStock] = useState('');
    const [filmStock, setFilmStock] = useState('');
    const [saving, setSaving] = useState(false);

    const addEntry = () => {
        if (!paperId) return;
        setEntries([
            ...entries,
            {
                transfer_paper_id: paperId,
                roll_number: rollNumber || paperId,
                fg_stock: Number(fgStock) || 0,
                film_stock: Number(filmStock) || 0,
            },
        ]);
        setPaperId('');
        setRollNumber('');
        setFgStock('');
        setFilmStock('');
    };

    const handleSave = async () => {
        if (entries.length === 0) return;
        setSaving(true);
        await importVNStock(
            entries.map((e) => ({
                transfer_paper_id: e.transfer_paper_id,
                fg_stock: e.fg_stock,
                film_stock: e.film_stock,
            })),
        );
        setEntries([]);
        setSaving(false);
    };

    const columns: ColumnDef<StockEntry, unknown>[] = [
        { accessorKey: 'roll_number', header: '전사지코드' },
        { accessorKey: 'fg_stock', header: 'FG 재고' },
        { accessorKey: 'film_stock', header: 'FILM 재고' },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">베트남 재고 입력</h1>
                <Button onClick={handleSave} disabled={saving || entries.length === 0}>
                    저장 ({entries.length}건)
                </Button>
            </div>
            <div className="flex gap-2 flex-wrap p-3 border rounded-md bg-gray-50">
                <Input
                    placeholder="전사지 ID"
                    value={paperId}
                    onChange={(e) => setPaperId(e.target.value)}
                    className="w-48"
                />
                <Input
                    placeholder="전사지코드"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    className="w-36"
                />
                <Input
                    placeholder="FG 재고"
                    type="number"
                    value={fgStock}
                    onChange={(e) => setFgStock(e.target.value)}
                    className="w-28"
                />
                <Input
                    placeholder="FILM 재고"
                    type="number"
                    value={filmStock}
                    onChange={(e) => setFilmStock(e.target.value)}
                    className="w-28"
                />
                <Button onClick={addEntry} variant="outline">
                    추가
                </Button>
            </div>
            <VirtualDataTable
                columns={columns}
                data={entries}
                emptyMessage="입력할 재고를 추가하세요"
            />
        </div>
    );
}
