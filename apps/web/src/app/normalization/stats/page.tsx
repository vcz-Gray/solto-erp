'use client';

import { useEffect, useState } from 'react';
import { getMatchingStats, type MatchingStats } from '@/actions/normalization';

function StatCard({
    label,
    value,
    color,
}: {
    label: string;
    value: string | number;
    color?: string;
}) {
    return (
        <div className="rounded border p-3">
            <p className="text-xs text-gray-500">{label}</p>
            <p className={`text-xl font-semibold ${color ?? 'text-gray-900'}`}>{value}</p>
        </div>
    );
}

export default function StatsPage() {
    const [stats, setStats] = useState<MatchingStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            const result = await getMatchingStats();
            if (result.success) setStats(result.data);
            setLoading(false);
        }
        load();
    }, []);

    if (loading) return <div className="p-4 text-xs text-gray-500">로딩 중...</div>;
    if (!stats) return <div className="p-4 text-xs text-red-500">통계를 불러올 수 없습니다.</div>;

    const verifiedRate =
        stats.total_aliases > 0
            ? ((stats.verified_count / stats.total_aliases) * 100).toFixed(1)
            : '0';

    return (
        <div className="p-4">
            <h1 className="mb-4 text-lg font-semibold text-gray-900">매칭 정확도 통계</h1>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="전체 별칭" value={stats.total_aliases.toLocaleString()} />
                <StatCard
                    label="검증 완료"
                    value={stats.verified_count.toLocaleString()}
                    color="text-green-600"
                />
                <StatCard
                    label="미검증"
                    value={stats.unverified_count.toLocaleString()}
                    color="text-yellow-600"
                />
                <StatCard label="검증률" value={`${verifiedRate}%`} />
            </div>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard
                    label="평균 Confidence"
                    value={`${(stats.avg_confidence * 100).toFixed(1)}%`}
                />
                <StatCard
                    label="높음 (≥85%)"
                    value={stats.high_confidence_count.toLocaleString()}
                    color="text-green-600"
                />
                <StatCard
                    label="중간 (70~85%)"
                    value={stats.medium_confidence_count.toLocaleString()}
                    color="text-yellow-600"
                />
                <StatCard
                    label="낮음 (<70%)"
                    value={stats.low_confidence_count.toLocaleString()}
                    color="text-red-600"
                />
            </div>
            {/* Confidence 분포 바 */}
            {stats.total_aliases > 0 && (
                <div>
                    <p className="mb-2 text-xs text-gray-600">Confidence 분포</p>
                    <div className="flex h-6 overflow-hidden rounded">
                        <div
                            className="bg-green-500"
                            style={{
                                width: `${(stats.high_confidence_count / stats.total_aliases) * 100}%`,
                            }}
                            title={`높음: ${stats.high_confidence_count}`}
                        />
                        <div
                            className="bg-yellow-400"
                            style={{
                                width: `${(stats.medium_confidence_count / stats.total_aliases) * 100}%`,
                            }}
                            title={`중간: ${stats.medium_confidence_count}`}
                        />
                        <div
                            className="bg-red-400"
                            style={{
                                width: `${(stats.low_confidence_count / stats.total_aliases) * 100}%`,
                            }}
                            title={`낮음: ${stats.low_confidence_count}`}
                        />
                    </div>
                    <div className="mt-1 flex gap-4 text-[10px] text-gray-500">
                        <span className="flex items-center gap-1">
                            <span className="inline-block h-2 w-2 rounded bg-green-500" />
                            높음
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="inline-block h-2 w-2 rounded bg-yellow-400" />
                            중간
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="inline-block h-2 w-2 rounded bg-red-400" />
                            낮음
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
