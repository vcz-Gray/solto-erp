'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Badge,
    Checkbox,
    ScrollArea,
} from '@solto/ui';
import { Plus, Trash2, CheckCircle2, Circle, Sparkles, GripVertical, Loader2 } from 'lucide-react';
import { getTodoItems, completeTodo, createTodo } from '@/actions/dashboard';
import { createClient } from '@solto/supabase/client';

// ─── Todo Widget ─────────────────────────────────────────────────────────────

interface TodoItem {
    id: string;
    title: string;
    entity_type?: string;
    entity_id?: string;
    due_date?: string;
    auto_generated: boolean;
    completed_at?: string;
}

export function TodoWidget() {
    const [todos, setTodos] = useState<TodoItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [newTitle, setNewTitle] = useState('');

    useEffect(() => {
        getTodoItems().then((items) => {
            setTodos(items as TodoItem[]);
            setLoading(false);
        });
    }, []);

    const handleAdd = async () => {
        if (!newTitle.trim()) return;
        const result = await createTodo({ title: newTitle });
        if (result.success) {
            setNewTitle('');
            const items = await getTodoItems();
            setTodos(items as TodoItem[]);
        }
    };

    const handleComplete = async (id: string) => {
        await completeTodo(id);
        setTodos((prev) => prev.filter((t) => t.id !== id));
        toast.success('완료 처리됨');
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm">할 일 목록</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="flex gap-2">
                    <Input
                        placeholder="새 할 일..."
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                        className="text-sm"
                    />
                    <Button size="sm" onClick={handleAdd} disabled={!newTitle.trim()}>
                        <Plus className="size-4" />
                    </Button>
                </div>
                <ScrollArea className="max-h-[300px]">
                    <div className="space-y-2">
                        {todos.map((t) => (
                            <div
                                key={t.id}
                                className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 group"
                            >
                                <button
                                    onClick={() => handleComplete(t.id)}
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    <Circle className="size-4" />
                                </button>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm truncate">{t.title}</p>
                                    <div className="flex items-center gap-1">
                                        {t.auto_generated && (
                                            <Badge variant="outline" className="text-[9px]">
                                                자동
                                            </Badge>
                                        )}
                                        {t.due_date && (
                                            <span className="text-[10px] text-muted-foreground">
                                                {t.due_date}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {todos.length === 0 && !loading && (
                            <p className="text-xs text-muted-foreground text-center py-4">
                                할 일이 없습니다
                            </p>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}

// ─── AI Insight Widget (SPEC-10 Task 9.1-9.2) ──────────────────────────────

export function AIInsightWidget() {
    const [insights, setInsights] = useState<
        Array<{ id: string; message: string; type: string; created_at: string }>
    >([]);
    const [loading, setLoading] = useState(true);
    const [showHistory, setShowHistory] = useState(false);

    useEffect(() => {
        generateInsights();
    }, []);

    const generateInsights = async () => {
        setLoading(true);
        try {
            const { getAIBriefing } = await import('@/actions/dashboard');
            const data = await getAIBriefing();
            setInsights(data);
        } catch {
            // Fallback to client-side generation
            const supabase = createClient();
            const [{ count: poCount }, { count: shipCount }, { count: anomalyCount }] =
                await Promise.all([
                    supabase
                        .from('purchase_orders')
                        .select('*', { count: 'exact', head: true })
                        .eq('status', 'RECEIVED'),
                    supabase
                        .from('shipments')
                        .select('*', { count: 'exact', head: true })
                        .eq('status', 'CONFIRMED')
                        .gte(
                            'shipment_date',
                            new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]!,
                        ),
                    supabase
                        .from('dashboard_anomaly')
                        .select('*', { count: 'exact', head: true })
                        .eq('status', 'PENDING'),
                ]);

            const briefings: Array<{
                id: string;
                message: string;
                type: string;
                created_at: string;
            }> = [];
            const now = new Date().toISOString();
            if ((poCount || 0) > 0)
                briefings.push({
                    id: 'f-1',
                    message: `미처리 PO ${poCount}건이 대기 중입니다.`,
                    type: 'WARNING',
                    created_at: now,
                });
            if ((shipCount || 0) > 0)
                briefings.push({
                    id: 'f-2',
                    message: `최근 7일간 ${shipCount}건의 출고가 완료되었습니다.`,
                    type: 'INFO',
                    created_at: now,
                });
            if ((anomalyCount || 0) > 0)
                briefings.push({
                    id: 'f-3',
                    message: `미처리 이상 데이터 ${anomalyCount}건을 확인하세요.`,
                    type: 'WARNING',
                    created_at: now,
                });
            if (briefings.length === 0)
                briefings.push({
                    id: 'f-0',
                    message: '현재 특이사항이 없습니다. 모든 지표가 정상입니다.',
                    type: 'INFO',
                    created_at: now,
                });
            setInsights(briefings);
        } finally {
            setLoading(false);
        }
    };

    const typeColor = (type: string) => {
        switch (type) {
            case 'DANGER':
                return 'text-red-600';
            case 'WARNING':
                return 'text-orange-600';
            default:
                return 'text-primary';
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                        <Sparkles className="size-4 text-primary" />
                        AI 인사이트 브리핑
                    </CardTitle>
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowHistory(!showHistory)}
                            className="text-xs"
                        >
                            {showHistory ? '최신' : '이력'}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={generateInsights}
                            disabled={loading}
                        >
                            {loading ? <Loader2 className="size-3.5 animate-spin" /> : '새로고침'}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    {insights.map((insight) => (
                        <div
                            key={insight.id}
                            className="flex items-start gap-2 p-2 rounded-lg bg-muted/50"
                        >
                            <Sparkles
                                className={`size-3.5 mt-0.5 shrink-0 ${typeColor(insight.type)}`}
                            />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm">{insight.message}</p>
                                {showHistory && (
                                    <span className="text-[10px] text-muted-foreground">
                                        {new Date(insight.created_at).toLocaleString('ko-KR')}
                                    </span>
                                )}
                            </div>
                            {insight.type !== 'INFO' && (
                                <Badge
                                    variant={
                                        insight.type === 'DANGER' ? 'destructive' : 'secondary'
                                    }
                                    className="text-[9px] shrink-0"
                                >
                                    {insight.type === 'DANGER' ? '긴급' : '주의'}
                                </Badge>
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

// ─── Widget Layout Manager ───────────────────────────────────────────────────

interface WidgetConfig {
    id: string;
    type: 'todo' | 'ai_insight' | 'kpi' | 'chart';
    enabled: boolean;
    order: number;
}

const DEFAULT_WIDGETS: WidgetConfig[] = [
    { id: 'todo', type: 'todo', enabled: true, order: 0 },
    { id: 'ai_insight', type: 'ai_insight', enabled: true, order: 1 },
];

export function WidgetManager({ role }: { role: string }) {
    const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_WIDGETS);

    const toggleWidget = (id: string) => {
        setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)));
    };

    return (
        <div className="space-y-4">
            {widgets
                .filter((w) => w.enabled)
                .sort((a, b) => a.order - b.order)
                .map((w) => {
                    switch (w.type) {
                        case 'todo':
                            return <TodoWidget key={w.id} />;
                        case 'ai_insight':
                            return <AIInsightWidget key={w.id} />;
                        default:
                            return null;
                    }
                })}
        </div>
    );
}
