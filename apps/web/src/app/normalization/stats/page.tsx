'use client';

import { useEffect, useState } from 'react';
import { getMatchingStats, type MatchingStats } from '@/actions/normalization';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@solto/ui';
import { ErrorState } from '@/components/error-state';

export default function StatsPage() {
    const [stats, setStats] = useState<MatchingStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function load() {
            const result = await getMatchingStats();
            if (result.success) setStats(result.data);
            else setError(result.message);
            setLoading(false);
        }
        load();
    }, []);

    if (loading) {
        return (
            <div className="space-y-4">
                <h1 className="text-lg font-semibold">매칭 정확도 통계</h1>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <Card key={i}>
                            <CardContent className="pt-6">
                                <Skeleton className="h-8 w-20" />
                                <Skeleton className="mt-1 h-4 w-16" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    if (error || !stats) {
        return (
            <ErrorState
                message={error || '통계를 불러올 수 없습니다'}
                onRetry={() => window.location.reload()}
            />
        );
    }

    const verifiedRate =
        stats.total_aliases > 0
            ? ((stats.verified_count / stats.total_aliases) * 100).toFixed(1)
            : '0';

    const cards = [
        { label: '전체 별칭', value: stats.total_aliases.toLocaleString() },
        {
            label: '검증 완료',
            value: stats.verified_count.toLocaleString(),
            color: 'text-green-600',
        },
        {
            label: '미검증',
            value: stats.unverified_count.toLocaleString(),
            color: 'text-yellow-600',
        },
        { label: '검증률', value: `${verifiedRate}%` },
        { label: '평균 Confidence', value: `${(stats.avg_confidence * 100).toFixed(1)}%` },
        {
            label: '높음 (≥85%)',
            value: stats.high_confidence_count.toLocaleString(),
            color: 'text-green-600',
        },
        {
            label: '중간 (70~85%)',
            value: stats.medium_confidence_count.toLocaleString(),
            color: 'text-yellow-600',
        },
        {
            label: '낮음 (<70%)',
            value: stats.low_confidence_count.toLocaleString(),
            color: 'text-red-600',
        },
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-lg font-semibold">매칭 정확도 통계</h1>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {cards.map((c) => (
                    <Card key={c.label}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {c.label}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className={`text-2xl font-semibold ${c.color ?? ''}`}>{c.value}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Confidence Distribution Bar */}
            {stats.total_aliases > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Confidence 분포</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex h-6 overflow-hidden rounded">
                            <div
                                className="bg-green-500 transition-all"
                                style={{
                                    width: `${(stats.high_confidence_count / stats.total_aliases) * 100}%`,
                                }}
                                title={`높음: ${stats.high_confidence_count}`}
                            />
                            <div
                                className="bg-yellow-400 transition-all"
                                style={{
                                    width: `${(stats.medium_confidence_count / stats.total_aliases) * 100}%`,
                                }}
                                title={`중간: ${stats.medium_confidence_count}`}
                            />
                            <div
                                className="bg-red-400 transition-all"
                                style={{
                                    width: `${(stats.low_confidence_count / stats.total_aliases) * 100}%`,
                                }}
                                title={`낮음: ${stats.low_confidence_count}`}
                            />
                        </div>
                        <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded bg-green-500" />{' '}
                                높음
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded bg-yellow-400" />{' '}
                                중간
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded bg-red-400" />{' '}
                                낮음
                            </span>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
