'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@solto/ui/components/ui/card';
import { Input } from '@solto/ui/components/ui/input';
import { Button } from '@solto/ui/components/ui/button';
import { Badge } from '@solto/ui/components/ui/badge';
import { ScrollArea } from '@solto/ui/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@solto/ui/components/ui/tabs';
import { VirtualDataTable } from '@solto/ui';
import { Send, Bot, User, Code, Star, StarOff, Loader2 } from 'lucide-react';
import { createClient } from '@solto/supabase/client';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    sql?: string;
    data?: Record<string, unknown>[];
    result_type?: string;
    explanation?: string;
    timestamp: Date;
}

const TEMPLATES = [
    { label: '이번 달 매출', query: '이번 달 총 매출(selling_amount)은 얼마인가요?' },
    {
        label: '미출고 잔량',
        query: '현재 미출고 잔량(open_quantity)이 가장 많은 오더 10건을 보여주세요',
    },
    { label: '연체 현황', query: '현재 연체 중인 물품대 건수와 총 금액을 알려주세요' },
    { label: '브랜드별 매출', query: 'MK와 Coach 브랜드별 이번 달 매출을 비교해주세요' },
    { label: '공장별 출고', query: '이번 달 공장별 출고 수량을 보여주세요' },
    { label: '업체별 미수금', query: '업체별 미수금 잔액 상위 10건을 보여주세요' },
];

export default function AIPage() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState('chat');
    const [history, setHistory] = useState<
        Array<{ id: string; question: string; created_at: string; is_favorite: boolean }>
    >([]);
    const scrollRef = useRef<HTMLDivElement>(null);
    const supabase = createClient();

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (tab === 'history') loadHistory();
    }, [tab]);

    const loadHistory = async () => {
        const { data } = await supabase
            .from('ai_query_logs')
            .select('id, query_text, created_at, is_favorite')
            .order('created_at', { ascending: false })
            .limit(50);
        setHistory(
            (data || []).map((row) => ({
                id: row.id,
                question: row.query_text,
                created_at: row.created_at ?? '',
                is_favorite: row.is_favorite ?? false,
            })),
        );
    };

    // ─── Autocomplete (SPEC-15 Task 4.2) ─────────────────────────────────────
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [showSql, setShowSql] = useState(true); // SQL toggle (SPEC-15 Task 6.3)
    const [userRole, setUserRole] = useState<string>('viewer');

    useEffect(() => {
        supabase.auth.getUser().then(async ({ data }) => {
            if (!data.user) return;
            const { data: profile } = await supabase
                .from('user_profiles')
                .select('role')
                .eq('id', data.user.id)
                .single();
            if (profile?.role) setUserRole(profile.role);
        });
    }, []);

    const updateSuggestions = async (value: string) => {
        setInput(value);
        if (value.length < 2) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }
        // Recent queries + template matches
        const recentMatches = history
            .filter((h) => h.question.toLowerCase().includes(value.toLowerCase()))
            .slice(0, 3)
            .map((h) => h.question);
        const templateMatches = TEMPLATES.filter(
            (t) =>
                t.query.toLowerCase().includes(value.toLowerCase()) ||
                t.label.toLowerCase().includes(value.toLowerCase()),
        )
            .slice(0, 3)
            .map((t) => t.query);
        const combined = [...new Set([...recentMatches, ...templateMatches])].slice(0, 5);
        setSuggestions(combined);
        setShowSuggestions(combined.length > 0);
    };

    const sendMessage = async (question?: string) => {
        const q = question || input.trim();
        if (!q) return;
        setInput('');
        setShowSuggestions(false);
        const userMsg: Message = {
            id: `u-${Date.now()}`,
            role: 'user',
            content: q,
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setLoading(true);

        try {
            // SPEC-15 Task 5.2: Role-based access control
            const resp = await fetch(
                `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/text-to-sql`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
                    },
                    body: JSON.stringify({ question: q, user_role: userRole }),
                },
            );
            const result = await resp.json();

            // SPEC-15 Task 6.2: Natural language result summary
            let summary = result.explanation || '결과를 확인하세요';
            if (result.success && result.data && Array.isArray(result.data)) {
                const rowCount = result.data.length;
                if (result.result_type === 'number' && rowCount === 1) {
                    const val = Object.values(result.data[0] || {})[0];
                    summary = `${result.explanation || ''}\n\n📊 결과: ${String(val)}`;
                } else if (rowCount > 0) {
                    summary = `${result.explanation || ''}\n\n📋 ${rowCount}건의 결과가 조회되었습니다.`;
                } else {
                    summary = `${result.explanation || ''}\n\n조회 결과가 없습니다.`;
                }
            }

            const assistantMsg: Message = {
                id: `a-${Date.now()}`,
                role: 'assistant',
                timestamp: new Date(),
                content: result.success ? summary : result.error || '오류가 발생했습니다',
                sql: result.sql,
                data: result.data,
                result_type: result.result_type,
                explanation: result.explanation,
            };
            setMessages((prev) => [...prev, assistantMsg]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: `e-${Date.now()}`,
                    role: 'assistant',
                    content: 'AI 서비스에 연결할 수 없습니다',
                    timestamp: new Date(),
                },
            ]);
        }
        setLoading(false);
    };

    const toggleFavorite = async (id: string, current: boolean) => {
        await supabase.from('ai_query_logs').update({ is_favorite: !current }).eq('id', id);
        loadHistory();
    };

    const renderData = (msg: Message) => {
        if (!msg.data || msg.data.length === 0) return null;
        if (msg.result_type === 'number' && msg.data.length === 1) {
            const val = Object.values(msg.data[0] || {})[0];
            return <div className="text-3xl font-bold text-center py-4">{String(val)}</div>;
        }
        const keys = Object.keys(msg.data[0] || {});
        const cols: ColumnDef<Record<string, unknown>>[] = keys.map((k) => ({
            accessorKey: k,
            header: k,
            cell: ({ row }) => String(row.original[k] ?? '-'),
        }));
        return <VirtualDataTable columns={cols} data={msg.data} />;
    };

    return (
        <div className="flex flex-col gap-4">
            <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col">
                <TabsList className="w-fit">
                    <TabsTrigger value="chat">AI 질의</TabsTrigger>
                    <TabsTrigger value="templates">템플릿</TabsTrigger>
                    <TabsTrigger value="history">이력</TabsTrigger>
                </TabsList>

                <TabsContent value="chat" className="flex-1 flex flex-col mt-2">
                    <ScrollArea className="flex-1 border rounded-lg p-4 mb-3">
                        {messages.length === 0 && (
                            <div className="text-center py-12">
                                <Bot className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                                <p className="text-muted-foreground">
                                    자연어로 데이터를 조회하세요
                                </p>
                                <div className="flex flex-wrap gap-2 justify-center mt-4">
                                    {TEMPLATES.slice(0, 3).map((t) => (
                                        <Button
                                            key={t.label}
                                            variant="outline"
                                            size="sm"
                                            onClick={() => sendMessage(t.query)}
                                        >
                                            {t.label}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        )}
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex gap-3 mb-4 ${msg.role === 'user' ? 'justify-end' : ''}`}
                            >
                                {msg.role === 'assistant' && (
                                    <Bot className="h-6 w-6 text-blue-500 shrink-0 mt-1" />
                                )}
                                <div
                                    className={`max-w-[80%] ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'} rounded-lg p-3`}
                                >
                                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                    {msg.sql && showSql && (
                                        <details className="mt-2" open>
                                            <summary className="text-xs cursor-pointer flex items-center gap-1">
                                                <Code className="h-3 w-3" />
                                                SQL 쿼리
                                            </summary>
                                            <pre className="text-xs bg-black/10 rounded p-2 mt-1 overflow-x-auto">
                                                {msg.sql}
                                            </pre>
                                        </details>
                                    )}
                                    {renderData(msg)}
                                </div>
                                {msg.role === 'user' && (
                                    <User className="h-6 w-6 text-green-500 shrink-0 mt-1" />
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex gap-2 items-center text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                분석 중...
                            </div>
                        )}
                        <div ref={scrollRef} />
                    </ScrollArea>
                    <div className="flex gap-2 relative">
                        <div className="flex-1 relative">
                            <Input
                                value={input}
                                onChange={(e) => updateSuggestions(e.target.value)}
                                placeholder="질문을 입력하세요... (예: 이번 달 매출은?)"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !loading) sendMessage();
                                    if (e.key === 'Escape') setShowSuggestions(false);
                                }}
                                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                            />
                            {showSuggestions && suggestions.length > 0 && (
                                <div className="absolute bottom-full left-0 right-0 mb-1 bg-popover border rounded-lg shadow-lg z-50 overflow-hidden">
                                    {suggestions.map((s, i) => (
                                        <button
                                            key={i}
                                            className="w-full text-left px-3 py-2 text-sm hover:bg-muted truncate"
                                            onMouseDown={() => {
                                                setInput(s);
                                                setShowSuggestions(false);
                                                sendMessage(s);
                                            }}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setShowSql(!showSql)}
                            title={showSql ? 'SQL 숨기기' : 'SQL 보기'}
                        >
                            <Code
                                className={`h-4 w-4 ${showSql ? 'text-primary' : 'text-muted-foreground'}`}
                            />
                        </Button>
                        <Button onClick={() => sendMessage()} disabled={loading || !input.trim()}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </div>
                </TabsContent>

                <TabsContent value="templates">
                    <Card>
                        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                            {TEMPLATES.map((t) => (
                                <Button
                                    key={t.label}
                                    variant="outline"
                                    className="justify-start h-auto py-3 px-4"
                                    onClick={() => {
                                        setTab('chat');
                                        sendMessage(t.query);
                                    }}
                                >
                                    <div className="text-left">
                                        <p className="font-medium text-sm">{t.label}</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            {t.query}
                                        </p>
                                    </div>
                                </Button>
                            ))}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="history">
                    <Card>
                        <CardContent className="pt-6 space-y-2">
                            {history.map((h) => (
                                <div key={h.id} className="flex items-center gap-3 border-b pb-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 shrink-0"
                                        onClick={() => toggleFavorite(h.id, h.is_favorite)}
                                    >
                                        {h.is_favorite ? (
                                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                        ) : (
                                            <StarOff className="h-4 w-4" />
                                        )}
                                    </Button>
                                    <div
                                        className="flex-1 min-w-0 cursor-pointer"
                                        onClick={() => {
                                            setTab('chat');
                                            sendMessage(h.question);
                                        }}
                                    >
                                        <p className="text-sm truncate">{h.question}</p>
                                        <p className="text-[10px] text-muted-foreground">
                                            {new Date(h.created_at).toLocaleString('ko-KR')}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {history.length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    질의 이력이 없습니다
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
