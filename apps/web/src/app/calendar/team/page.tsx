'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@solto/ui';
import { CalendarDays, Users } from 'lucide-react';

interface CalendarEvent {
    id: string;
    title: string;
    event_type: string;
    start_date: string;
    end_date: string | null;
    team: string | null;
    brand: string | null;
}

const TEAMS = ['MK 오더', 'Coach 오더', '출고', '개발', '경리'];

export default function TeamCalendarPage() {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [selectedTeam, setSelectedTeam] = useState('ALL');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const supabase = createClient();
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]!;
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]!;

        supabase
            .from('calendar_events')
            .select('id, title, event_type, start_date, end_date, team, brand')
            .gte('start_date', start)
            .lte('start_date', end)
            .order('start_date')
            .then(({ data }) => {
                setEvents((data || []) as CalendarEvent[]);
                setLoading(false);
            });
    }, []);

    const filtered =
        selectedTeam === 'ALL' ? events : events.filter((e) => e.team === selectedTeam);

    const eventTypeColor = (type: string) => {
        switch (type) {
            case 'DELIVERY':
                return 'bg-blue-500';
            case 'SHIPMENT':
                return 'bg-green-500';
            case 'PAYMENT':
                return 'bg-orange-500';
            case 'SEASON':
                return 'bg-purple-500';
            default:
                return 'bg-gray-500';
        }
    };

    // Group by date
    const grouped = new Map<string, CalendarEvent[]>();
    filtered.forEach((e) => {
        const date = e.start_date.split('T')[0]!;
        if (!grouped.has(date)) grouped.set(date, []);
        grouped.get(date)!.push(e);
    });

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">팀별 캘린더</h1>
            </div>

            <Tabs value={selectedTeam} onValueChange={setSelectedTeam}>
                <TabsList>
                    <TabsTrigger value="ALL">
                        <Users className="size-4 mr-1" />
                        전체
                    </TabsTrigger>
                    {TEAMS.map((t) => (
                        <TabsTrigger key={t} value={t}>
                            {t}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>

            <div className="space-y-4">
                {Array.from(grouped.entries()).map(([date, evts]) => (
                    <Card key={date}>
                        <CardHeader className="py-3">
                            <CardTitle className="text-sm flex items-center gap-2">
                                <CalendarDays className="size-4" />
                                {new Date(date).toLocaleDateString('ko-KR', {
                                    weekday: 'long',
                                    month: 'long',
                                    day: 'numeric',
                                })}
                                <Badge variant="secondary">{evts.length}건</Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                            <div className="space-y-2">
                                {evts.map((e) => (
                                    <div
                                        key={e.id}
                                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50"
                                    >
                                        <div
                                            className={`w-2 h-2 rounded-full ${eventTypeColor(e.event_type)}`}
                                        />
                                        <span className="text-sm flex-1">{e.title}</span>
                                        <Badge variant="outline" className="text-[10px]">
                                            {e.event_type}
                                        </Badge>
                                        {e.team && (
                                            <Badge variant="secondary" className="text-[10px]">
                                                {e.team}
                                            </Badge>
                                        )}
                                        {e.brand && (
                                            <Badge variant="outline" className="text-[10px]">
                                                {e.brand}
                                            </Badge>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {grouped.size === 0 && !loading && (
                    <p className="text-center text-muted-foreground py-8">
                        이번 달 일정이 없습니다
                    </p>
                )}
            </div>
        </div>
    );
}
