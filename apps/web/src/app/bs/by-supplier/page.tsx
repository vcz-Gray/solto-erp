'use client';

import { useState, useEffect, useCallback } from 'react';
import { getBSBySupplier } from '@/actions/bs';
import type { BSBySupplierSummary } from '@solto/shared';
import {
    Button,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';

export default function BSBySupplierPage() {
    const [data, setData] = useState<BSBySupplierSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [brand, setBrand] = useState('ALL');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: { date_from?: string; date_to?: string; brand?: string } = {};
        if (dateFrom) filters.date_from = dateFrom;
        if (dateTo) filters.date_to = dateTo;
        if (brand !== 'ALL') filters.brand = brand;
        const result = await getBSBySupplier(filters);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [dateFrom, dateTo, brand]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const totalBuying = data.reduce((s, d) => s + d.total_buying, 0);
    const totalSelling = data.reduce((s, d) => s + d.total_selling, 0);

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-lg font-semibold">업체별 B&S 정리</h1>
            <div className="flex gap-2 flex-wrap items-end">
                <div>
                    <label className="text-xs text-gray-500">시작일</label>
                    <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="w-36"
                    />
                </div>
                <div>
                    <label className="text-xs text-gray-500">종료일</label>
                    <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="w-36"
                    />
                </div>
                <Select value={brand} onValueChange={setBrand}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                    </SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={loadData}>
                    조회
                </Button>
            </div>
            <div className="text-xs text-gray-500">
                총 {data.length}개 업체 · 매입합계 {totalBuying.toLocaleString()} · 매출합계{' '}
                {totalSelling.toLocaleString()}
            </div>
            {loading ? (
                <div className="text-center text-gray-400 py-8">로딩 중...</div>
            ) : data.length === 0 ? (
                <div className="text-center text-gray-400 py-8">데이터가 없습니다</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.map((item) => (
                        <Card key={item.supplier_name}>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">{item.supplier_name}</CardTitle>
                            </CardHeader>
                            <CardContent className="text-xs space-y-1">
                                <div className="flex justify-between">
                                    <span>레코드</span>
                                    <span>{item.record_count}건</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>매입합계</span>
                                    <span>{item.total_buying.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>매출합계</span>
                                    <span>{item.total_selling.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between font-medium">
                                    <span>마진</span>
                                    <span
                                        className={
                                            item.total_margin >= 0
                                                ? 'text-green-600'
                                                : 'text-red-600'
                                        }
                                    >
                                        {item.total_margin.toLocaleString()}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
