'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { createClient } from '@solto/supabase/client';
import { Users, Eye, Activity, BarChart3 } from 'lucide-react';

export default function UsageStatsPage() {
    const [stats, setStats] = useState({
        activeUsers: 0,
        totalPageViews: 0,
        topPages: [] as Array<{ page: string; count: number }>,
        recentLogins: [] as Array<{ name: string; time: string }>,
    });
    const supabase = createClient();

    const load = useCallback(async () => {
        const today = new Date().toISOString().split('T')[0];
        // 오늘 활성 사용자
        const { count: activeCount } = await supabase
            .from('audit_logs')
            .select('*', { count: 'exact', head: true })
            .eq('action', 'LOGIN')
            .gte('created_at', `${today}T00:00:00`);
        // 페이지 뷰
        const { count: viewCount } = await supabase
            .from('audit_logs')
            .select('*', { count: 'exact', head: true })
            .eq('action', 'PAGE_VIEW')
            .gte('created_at', `${today}T00:00:00`);
        // 최근 로그인
        const { data: logins } = await supabase
            .from('audit_logs')
            .select('*, user_profiles(full_name)')
            .eq('action', 'LOGIN')
            .order('created_at', { ascending: false })
            .limit(10);
        setStats({
            activeUsers: activeCount || 0,
            totalPageViews: viewCount || 0,
            topPages: [],
            recentLogins: (logins || []).map((l: Record<string, unknown>) => ({
                name: (l.user_profiles as { full_name: string } | null)?.full_name || '-',
                time: (l.created_at as string) || '',
            })),
        });
    }, [supabase]);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                시스템 사용 통계
            </h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardContent className="pt-6 flex items-center gap-3">
                        <Users className="h-8 w-8 text-blue-500" />
                        <div>
                            <p className="text-2xl font-bold">{stats.activeUsers}</p>
                            <p className="text-sm text-muted-foreground">오늘 활성 사용자</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6 flex items-center gap-3">
                        <Eye className="h-8 w-8 text-green-500" />
                        <div>
                            <p className="text-2xl font-bold">{stats.totalPageViews}</p>
                            <p className="text-sm text-muted-foreground">오늘 페이지 뷰</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6 flex items-center gap-3">
                        <Activity className="h-8 w-8 text-purple-500" />
                        <div>
                            <p className="text-2xl font-bold">{stats.recentLogins.length}</p>
                            <p className="text-sm text-muted-foreground">최근 로그인</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">최근 로그인</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        {stats.recentLogins.map((l, i) => (
                            <div key={i} className="flex justify-between text-sm border-b pb-1">
                                <span>{l.name}</span>
                                <span className="text-muted-foreground">
                                    {new Date(l.time).toLocaleString('ko-KR')}
                                </span>
                            </div>
                        ))}
                        {stats.recentLogins.length === 0 && (
                            <p className="text-sm text-muted-foreground">로그인 기록이 없습니다</p>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
