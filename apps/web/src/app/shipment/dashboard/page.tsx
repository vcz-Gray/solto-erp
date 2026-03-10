'use client';

import { useState, useEffect } from 'react';
import { getShipmentDashboardByFactory, getShipmentDashboardBySupplier } from '@/actions/shipment';
import type { Brand } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Input,
} from '@solto/ui';

interface FactoryRow {
    factory_id: string;
    factory_name: string;
    totalShipments: number;
    totalQuantity: number;
    totalRolls: number;
    totalBuying: number;
    totalSelling: number;
}

interface SupplierRow {
    supplier_id: string;
    supplier_name: string;
    totalShipments: number;
    totalQuantity: number;
    totalBuying: number;
    totalSelling: number;
}

const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 });

const factoryColumns: ColumnDef<FactoryRow>[] = [
    {
        accessorKey: 'factory_name',
        header: '공장',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.factory_name}</span>,
    },
    {
        accessorKey: 'totalShipments',
        header: '출고건수',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.totalShipments}</span>
        ),
    },
    {
        accessorKey: 'totalQuantity',
        header: '총수량',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.totalQuantity)}</span>
        ),
    },
    {
        accessorKey: 'totalRolls',
        header: '총롤수',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.totalRolls}</span>
        ),
    },
    {
        accessorKey: 'totalBuying',
        header: '매입합계',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.totalBuying)}</span>
        ),
    },
    {
        accessorKey: 'totalSelling',
        header: '매출합계',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.totalSelling)}</span>
        ),
    },
];

const supplierColumns: ColumnDef<SupplierRow>[] = [
    {
        accessorKey: 'supplier_name',
        header: '업체',
        cell: ({ row }) => (
            <span className="text-xs font-medium">{row.original.supplier_name}</span>
        ),
    },
    {
        accessorKey: 'totalShipments',
        header: '출고건수',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.totalShipments}</span>
        ),
    },
    {
        accessorKey: 'totalQuantity',
        header: '총수량',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.totalQuantity)}</span>
        ),
    },
    {
        accessorKey: 'totalBuying',
        header: '매입합계',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.totalBuying)}</span>
        ),
    },
    {
        accessorKey: 'totalSelling',
        header: '매출합계',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.totalSelling)}</span>
        ),
    },
];

export default function ShipmentDashboardPage() {
    const [tab, setTab] = useState<'factory' | 'supplier'>('factory');
    const [brand, setBrand] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [factoryData, setFactoryData] = useState<FactoryRow[]>([]);
    const [supplierData, setSupplierData] = useState<SupplierRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [tab, brand, dateFrom, dateTo]);

    async function loadData() {
        setLoading(true);
        const filters = {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
            brand: (brand || undefined) as Brand | undefined,
        };
        if (tab === 'factory') {
            setFactoryData(await getShipmentDashboardByFactory(filters));
        } else {
            setSupplierData(await getShipmentDashboardBySupplier(filters));
        }
        setLoading(false);
    }

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">출고 대시보드</h1>
            <div className="flex gap-2 flex-wrap">
                <div className="flex gap-1">
                    <button
                        onClick={() => setTab('factory')}
                        className={`rounded-full px-4 py-1.5 text-xs font-medium ${tab === 'factory' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                    >
                        공장별
                    </button>
                    <button
                        onClick={() => setTab('supplier')}
                        className={`rounded-full px-4 py-1.5 text-xs font-medium ${tab === 'supplier' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                    >
                        업체별
                    </button>
                </div>
                <Select
                    value={brand || 'all'}
                    onValueChange={(v) => setBrand(v === 'all' ? '' : v)}
                >
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
                <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-36"
                />
                <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-36"
                />
            </div>

            <Card>
                <CardContent className="pt-6">
                    {tab === 'factory' ? (
                        <DataTable
                            columns={factoryColumns}
                            data={factoryData}
                            loading={loading}
                            emptyMessage="데이터 없음"
                        />
                    ) : (
                        <DataTable
                            columns={supplierColumns}
                            data={supplierData}
                            loading={loading}
                            emptyMessage="데이터 없음"
                        />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
