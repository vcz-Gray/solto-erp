'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { createClient } from '@solto/supabase/client';
import { ChevronLeft, ChevronRight, Plus, Bell, GripVertical } from 'lucide-react';

interface CalendarEvent {
    id: string;
    title: string;
    event_type: string;
    start_date: string;
    end_date: string | null;
    all_day: boolean;
    entity_type: string | null;
    entity_id: string | null;
    color: string;
}

const EVENT_COLORS: Record<string, string> = {
    PO_DEADLINE: 'bg-red-100 text-red-800 border-red-200',
    FACTORY_DEADLINE: 'bg-orange-100 text-orange-800 border-orange-200',
    SHIPMENT: 'bg-blue-100 text-blue-800 border-blue-200',
    PI_SEND: 'bg-green-100 text-green-800 border-green-200',
    AP_DUE: 'bg-purple-100 text-purple-800 border-purple-200',
    SEASON_CLOSE: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    MANUAL: 'bg-gray-100 text-gray-800 border-gray-200',
};

type ViewMode = 'month' | 'week' | 'day';

/** SPEC-13 Task 9.1-9.4: 캘린더 UI 재구축 (월간/주간/일간 뷰) */
export default function CalendarRebuildPage() {
    const [view, setView] = useState<ViewMode>('month');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [teamFilter, setTeamFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [dragEvent, setDragEvent] = useState<CalendarEvent | null>(null);

    const loadEvents = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        let startDate: string, endDate: string;
        if (view === 'month') {
            startDate = new Date(year, month, 1).toISOString().split('T')[0]!;
            endDate = new Date(year, month + 1, 0).toISOString().split('T')[0]!;
        } else if (view === 'week') {
            const dayOfWeek = currentDate.getDay();
            const start = new Date(currentDate);
            start.setDate(start.getDate() - dayOfWeek);
            const end = new Date(start);
            end.setDate(end.getDate() + 6);
            startDate = start.toISOString().split('T')[0]!;
            endDate = end.toISOString().split('T')[0]!;
        } else {
            startDate = currentDate.toISOString().split('T')[0]!;
            endDate = startDate;
        }

        let query = supabase
            .from('calendar_events')
            .select('*')
            .gte('start_date', startDate)
            .lte('start_date', endDate)
            .order('start_date');

        if (teamFilter !== 'all') query = query.eq('team', teamFilter);

        const { data } = await query;
        setEvents((data || []) as unknown as CalendarEvent[]);
        setLoading(false);
    }, [currentDate, view, teamFilter]);

    useEffect(() => {
        loadEvents();
    }, [loadEvents]);

    function navigate(direction: number) {
        const d = new Date(currentDate);
        if (view === 'month') d.setMonth(d.getMonth() + direction);
        else if (view === 'week') d.setDate(d.getDate() + direction * 7);
        else d.setDate(d.getDate() + direction);
        setCurrentDate(d);
    }

    function getMonthDays(): Date[][] {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startOffset = firstDay.getDay();
        const weeks: Date[][] = [];
        let week: Date[] = [];

        for (let i = 0; i < startOffset; i++) {
            week.push(new Date(year, month, 1 - startOffset + i));
        }
        for (let d = 1; d <= lastDay.getDate(); d++) {
            week.push(new Date(year, month, d));
            if (week.length === 7) {
                weeks.push(week);
                week = [];
            }
        }
        if (week.length > 0) {
            while (week.length < 7) {
                const last = week[week.length - 1]!;
                week.push(new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1));
            }
            weeks.push(week);
        }
        return weeks;
    }

    function getEventsForDate(date: Date): CalendarEvent[] {
        const dateStr = date.toISOString().split('T')[0];
        return events.filter((e) => e.start_date?.startsWith(dateStr || ''));
    }

    // SPEC-13 Task 9.3: 드래그 & 드롭 일정 이동
    function handleDragStart(evt: CalendarEvent) {
        setDragEvent(evt);
    }

    async function handleDrop(targetDate: Date) {
        if (!dragEvent) return;
        const newDate = targetDate.toISOString().split('T')[0]!;
        if (dragEvent.start_date?.startsWith(newDate)) {
            setDragEvent(null);
            return;
        }
        const supabase = createClient();
        await supabase
            .from('calendar_events')
            .update({ start_date: newDate })
            .eq('id', dragEvent.id);
        setDragEvent(null);
        loadEvents();
    }

    // SPEC-13 Task 9.4: 알림 설정 (D-7, D-3, D-1)
    async function setEventAlarm(eventId: string, days: number[]) {
        const supabase = createClient();
        const event = events.find((e) => e.id === eventId);
        if (!event) return;
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        for (const d of days) {
            const alertDate = new Date(event.start_date);
            alertDate.setDate(alertDate.getDate() - d);
            await supabase.from('notifications').insert({
                user_id: user.id,
                type: 'CALENDAR_REMINDER',
                title: `일정 D-${d}: ${event.title}`,
                message: `${event.start_date} 예정 일정이 ${d}일 남았습니다.`,
                entity_type: 'CALENDAR',
                entity_id: eventId,
                is_read: false,
                scheduled_at: alertDate.toISOString(),
            });
        }
    }

    const headerText =
        view === 'month'
            ? `${currentDate.getFullYear()}년 ${currentDate.getMonth() + 1}월`
            : view === 'week'
              ? `${currentDate.getFullYear()}년 ${currentDate.getMonth() + 1}월 ${Math.ceil(currentDate.getDate() / 7)}주`
              : currentDate.toLocaleDateString('ko-KR');

    return (
        <div className="space-y-4 p-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <h1 className="text-xl font-semibold min-w-48 text-center">{headerText}</h1>
                    <Button variant="ghost" size="icon" onClick={() => navigate(1)}>
                        <ChevronRight className="h-5 w-5" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
                        오늘
                    </Button>
                </div>
                <div className="flex gap-2">
                    <Select value={teamFilter} onValueChange={setTeamFilter}>
                        <SelectTrigger className="w-36">
                            <SelectValue placeholder="팀 필터" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">전체</SelectItem>
                            <SelectItem value="mk_order">MK 오더</SelectItem>
                            <SelectItem value="coach_order">Coach 오더</SelectItem>
                            <SelectItem value="shipping">출고</SelectItem>
                            <SelectItem value="development">개발</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={view} onValueChange={(v) => setView(v as ViewMode)}>
                        <SelectTrigger className="w-24">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="month">월간</SelectItem>
                            <SelectItem value="week">주간</SelectItem>
                            <SelectItem value="day">일간</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {view === 'month' && (
                <Card>
                    <CardContent className="pt-4">
                        <div className="grid grid-cols-7 gap-px bg-muted">
                            {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
                                <div
                                    key={d}
                                    className="bg-background p-2 text-center text-sm font-medium text-muted-foreground"
                                >
                                    {d}
                                </div>
                            ))}
                            {getMonthDays()
                                .flat()
                                .map((date, i) => {
                                    const isCurrentMonth =
                                        date.getMonth() === currentDate.getMonth();
                                    const isToday =
                                        date.toDateString() === new Date().toDateString();
                                    const dayEvents = getEventsForDate(date);
                                    return (
                                        <div
                                            key={i}
                                            className={`bg-background min-h-24 p-1 ${!isCurrentMonth ? 'opacity-40' : ''} ${isToday ? 'ring-2 ring-primary ring-inset' : ''} ${dragEvent ? 'hover:bg-primary/5' : ''}`}
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                            }}
                                            onDrop={() => handleDrop(date)}
                                        >
                                            <div className="text-xs font-medium mb-1">
                                                {date.getDate()}
                                            </div>
                                            <div className="space-y-0.5">
                                                {dayEvents.slice(0, 3).map((evt) => (
                                                    <div
                                                        key={evt.id}
                                                        draggable
                                                        onDragStart={() => handleDragStart(evt)}
                                                        className={`text-xs px-1 py-0.5 rounded truncate border cursor-grab active:cursor-grabbing ${EVENT_COLORS[evt.event_type] || EVENT_COLORS.MANUAL}`}
                                                    >
                                                        {evt.title}
                                                    </div>
                                                ))}
                                                {dayEvents.length > 3 && (
                                                    <div className="text-xs text-muted-foreground px-1">
                                                        +{dayEvents.length - 3}건
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </CardContent>
                </Card>
            )}

            {view === 'week' && (
                <Card>
                    <CardContent className="pt-4">
                        <div className="grid grid-cols-7 gap-2">
                            {Array.from({ length: 7 }).map((_, i) => {
                                const d = new Date(currentDate);
                                d.setDate(d.getDate() - d.getDay() + i);
                                const dayEvents = getEventsForDate(d);
                                const isToday = d.toDateString() === new Date().toDateString();
                                return (
                                    <div
                                        key={i}
                                        className={`border rounded-lg p-2 min-h-48 ${isToday ? 'border-primary' : ''}`}
                                    >
                                        <div className="text-sm font-medium mb-2">
                                            {['일', '월', '화', '수', '목', '금', '토'][i]}{' '}
                                            {d.getDate()}
                                        </div>
                                        <div className="space-y-1">
                                            {dayEvents.map((evt) => (
                                                <div
                                                    key={evt.id}
                                                    className={`text-xs p-1 rounded border ${EVENT_COLORS[evt.event_type] || EVENT_COLORS.MANUAL}`}
                                                >
                                                    {evt.title}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}

            {view === 'day' && (
                <Card>
                    <CardContent className="pt-4">
                        <div className="space-y-2">
                            {getEventsForDate(currentDate).length === 0 ? (
                                <div className="text-center py-12 text-muted-foreground">
                                    이 날짜에 일정이 없습니다
                                </div>
                            ) : (
                                getEventsForDate(currentDate).map((evt) => (
                                    <div
                                        key={evt.id}
                                        className={`p-3 rounded-lg border ${EVENT_COLORS[evt.event_type] || EVENT_COLORS.MANUAL}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="font-medium">{evt.title}</div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 text-xs"
                                                onClick={() => setEventAlarm(evt.id, [7, 3, 1])}
                                            >
                                                <Bell className="h-3 w-3 mr-1" />
                                                알림 설정
                                            </Button>
                                        </div>
                                        <div className="text-xs mt-1">
                                            <Badge variant="outline">{evt.event_type}</Badge>
                                            {evt.entity_type && (
                                                <Badge variant="secondary" className="ml-1">
                                                    {evt.entity_type}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
