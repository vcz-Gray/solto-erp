'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@solto/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Skeleton } from '@solto/ui';
import { Activity, Database, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';

interface HealthCheck {
    name: string;
    status: 'ok' | 'error' | 'checking';
    message: string;
    latency?: number;
}

interface TableStats {
    table: string;
    count: number;
}

export default function MonitoringPage() {
    const [checks, setChecks] = useState<HealthCheck[]>([]);
    const [tableStats, setTableStats] = useState<TableStats[]>([]);
    const [loading, setLoading] = useState(true);

    const runChecks = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const results: HealthCheck[] = [];

        // DB connection check
        const dbStart = Date.now();
        try {
            const { error } = await supabase.from('user_profiles').select('id').limit(1);
            results.push({
                name: 'Supabase DB',
                status: error ? 'error' : 'ok',
                message: error ? error.message : '연결 정상',
                latency: Date.now() - dbStart,
            });
        } catch (e) {
            results.push({
                name: 'Supabase DB',
                status: 'error',
                message: '연결 실패',
                latency: Date.now() - dbStart,
            });
        }

        // Auth check
        const authStart = Date.now();
        try {
            const { data, error } = await supabase.auth.getSession();
            results.push({
                name: 'Supabase Auth',
                status: error ? 'error' : 'ok',
                message: error ? error.message : data.session ? '세션 활성' : '세션 없음',
                latency: Date.now() - authStart,
            });
        } catch {
            results.push({
                name: 'Supabase Auth',
                status: 'error',
                message: '인증 서비스 오류',
                latency: Date.now() - authStart,
            });
        }

        // Storage check
        const storageStart = Date.now();
        try {
            const { error } = await supabase.storage.listBuckets();
            results.push({
                name: 'Supabase Storage',
                status: error ? 'error' : 'ok',
                message: error ? error.message : '스토리지 정상',
                latency: Date.now() - storageStart,
            });
        } catch {
            results.push({
                name: 'Supabase Storage',
                status: 'error',
                message: '스토리지 오류',
                latency: Date.now() - storageStart,
            });
        }

        setChecks(results);

        // Table stats
        const tableNames = [
            'products',
            'colors',
            'suppliers',
            'factories',
            'seasons',
            'order_lines',
            'product_aliases',
            'token_dictionary',
            'user_profiles',
        ] as const;
        const stats: TableStats[] = [];
        for (const t of tableNames) {
            const { count } = await supabase.from(t).select('*', { count: 'exact', head: true });
            stats.push({ table: t, count: count ?? 0 });
        }
        setTableStats(stats);
        setLoading(false);
    }, []);

    useEffect(() => {
        runChecks();
    }, [runChecks]);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Activity className="size-5 text-muted-foreground" />
                    <h1 className="text-lg font-semibold">시스템 모니터링</h1>
                </div>
                <Button variant="outline" size="sm" onClick={runChecks} disabled={loading}>
                    <RefreshCw className={`mr-1 size-3.5 ${loading ? 'animate-spin' : ''}`} />
                    새로고침
                </Button>
            </div>

            {/* Health Checks */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {loading && checks.length === 0
                    ? Array.from({ length: 3 }).map((_, i) => (
                          <Card key={i}>
                              <CardContent className="pt-6">
                                  <Skeleton className="h-12 w-full" />
                              </CardContent>
                          </Card>
                      ))
                    : checks.map((check) => (
                          <Card key={check.name}>
                              <CardHeader className="pb-2">
                                  <CardTitle className="text-sm flex items-center gap-2">
                                      {check.status === 'ok' ? (
                                          <CheckCircle2 className="size-4 text-green-600" />
                                      ) : (
                                          <XCircle className="size-4 text-destructive" />
                                      )}
                                      {check.name}
                                  </CardTitle>
                              </CardHeader>
                              <CardContent>
                                  <div className="flex items-center justify-between">
                                      <Badge
                                          variant={
                                              check.status === 'ok' ? 'default' : 'destructive'
                                          }
                                      >
                                          {check.status === 'ok' ? '정상' : '오류'}
                                      </Badge>
                                      {check.latency !== undefined && (
                                          <span className="text-xs text-muted-foreground">
                                              {check.latency}ms
                                          </span>
                                      )}
                                  </div>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                      {check.message}
                                  </p>
                              </CardContent>
                          </Card>
                      ))}
            </div>

            {/* Table Stats */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                        <Database className="size-4" />
                        테이블 통계
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <Skeleton className="h-40 w-full" />
                    ) : (
                        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                            {tableStats.map((s) => (
                                <div key={s.table} className="rounded border p-2 text-center">
                                    <div className="text-xs text-muted-foreground">{s.table}</div>
                                    <div className="text-lg font-semibold">
                                        {s.count.toLocaleString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
