'use client';

import { useState, useEffect, useCallback } from 'react';
import { getProjectionVsActual } from '@/actions/projections';
import dynamic from 'next/dynamic';

const ProjectionChart = dynamic(() => import('@/components/projection-chart'), { ssr: false });

interface ProjectionData {
    month: string;
    projected_qty: number;
    actual_qty: number;
    projected_amount: number;
    actual_amount: number;
    variance_qty: number;
    variance_amount: number;
}

export default function ProjectionChartPage() {
    const [data, setData] = useState<ProjectionData[]>([]);
    const [loading, setLoading] = useState(true);
    const [year, setYear] = useState(new Date().getFullYear());
    const [brand, setBrand] = useState<string>('ALL');

    const load = useCallback(async () => {
        setLoading(true);
        const result = await getProjectionVsActual({
            year,
            brand: brand === 'ALL' ? undefined : brand,
        });
        setData(result as unknown as ProjectionData[]);
        setLoading(false);
    }, [year, brand]);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-bold">Projection vs 실적 비교 차트</h1>
                <div className="flex gap-2">
                    <select
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className="border rounded px-2 py-1 text-sm"
                    >
                        {[2024, 2025, 2026].map((y) => (
                            <option key={y} value={y}>
                                {y}년
                            </option>
                        ))}
                    </select>
                    <select
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        className="border rounded px-2 py-1 text-sm"
                    >
                        <option value="ALL">전체</option>
                        <option value="MK">MK</option>
                        <option value="COACH">COACH</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <p className="text-sm text-gray-500">로딩 중...</p>
            ) : (
                <ProjectionChart data={data} />
            )}
        </div>
    );
}
