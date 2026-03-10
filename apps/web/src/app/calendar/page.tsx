'use client';

import { useState, useEffect } from 'react';
import { getCalendarEvents } from '@/actions/calendar-events';
import type { CalendarEvent, CalendarEventType } from '@solto/shared';
import {
    Card,
    CardContent,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';

const EVENT_TYPE_LABELS: Record<string, { label: string; color: string }> = {
    PO_DELIVERY: { label: 'PO 납기', color: 'bg-blue-100 text-blue-700' },
    FACTORY_DELIVERY: { label: '공장 납기', color: 'bg-green-100 text-green-700' },
    PI_SEND: { label: 'PI 발송', color: 'bg-purple-100 text-purple-700' },
    SHIPMENT: { label: '출고', color: 'bg-orange-100 text-orange-700' },
    AP_DUE: { label: '결제 기한', color: 'bg-red-100 text-red-700' },
    SEASON_CLOSE: { label: '시즌 마감', color: 'bg-gray-100 text-gray-700' },
    CUSTOM: { label: '기타', color: 'bg-yellow-100 text-yellow-700' },
};

export default function CalendarPage() {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState<string>('ALL');
    const [currentMonth, setCurrentMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });

    useEffect(() => {
        loadData();
    }, [currentMonth, typeFilter]);

    async function loadData() {
        setLoading(true);
        const [year, month] = currentMonth.split('-').map(Number);
        const startDate = new Date(year!, month! - 1, 1).toISOString().split('T')[0]!;
        const endDate = new Date(year!, month!, 0).toISOString().split('T')[0]!;
        const filters: { start_date?: string; end_date?: string; event_type?: string } = {
            start_date: startDate,
            end_date: endDate,
        };
        if (typeFilter !== 'ALL') filters.event_type = typeFilter;
        const data = await getCalendarEvents(filters);
        setEvents(data);
        setLoading(false);
    }

    // 달력 그리드 생성
    const [year, month] = currentMonth.split('-').map(Number);
    const firstDay = new Date(year!, month! - 1, 1).getDay();
    const daysInMonth = new Date(year!, month!, 0).getDate();
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    const getEventsForDay = (day: number) => {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return events.filter((e) => e.start_date === dateStr);
    };

    const prevMonth = () => {
        const d = new Date(year!, month! - 2, 1);
        setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    };
    const nextMonth = () => {
        const d = new Date(year!, month!, 1);
        setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    };

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">캘린더</h1>

            <div className="flex items-center gap-3">
                <button onClick={prevMonth} className="rounded px-2 py-1 text-sm hover:bg-gray-100">
                    ◀
                </button>
                <span className="text-sm font-medium">
                    {year}년 {month}월
                </span>
                <button onClick={nextMonth} className="rounded px-2 py-1 text-sm hover:bg-gray-100">
                    ▶
                </button>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        {Object.entries(EVENT_TYPE_LABELS).map(([key, val]) => (
                            <SelectItem key={key} value={key}>
                                {val.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {loading ? (
                <div className="py-12 text-center text-sm text-gray-500">로딩 중...</div>
            ) : (
                <Card>
                    <CardContent className="p-2">
                        <div className="grid grid-cols-7 gap-px bg-gray-200">
                            {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
                                <div
                                    key={d}
                                    className="bg-gray-50 p-1 text-center text-[10px] font-medium text-gray-500"
                                >
                                    {d}
                                </div>
                            ))}
                            {days.map((day, idx) => (
                                <div key={idx} className="min-h-[80px] bg-white p-1">
                                    {day && (
                                        <>
                                            <span className="text-xs text-gray-700">{day}</span>
                                            <div className="mt-0.5 space-y-0.5">
                                                {getEventsForDay(day)
                                                    .slice(0, 3)
                                                    .map((ev) => {
                                                        const t =
                                                            EVENT_TYPE_LABELS[ev.event_type] ||
                                                            EVENT_TYPE_LABELS.CUSTOM!;
                                                        return (
                                                            <div
                                                                key={ev.id}
                                                                className={`truncate rounded px-1 py-0.5 text-[9px] ${t.color}`}
                                                                title={ev.title}
                                                            >
                                                                {ev.title}
                                                            </div>
                                                        );
                                                    })}
                                                {getEventsForDay(day).length > 3 && (
                                                    <span className="text-[9px] text-gray-400">
                                                        +{getEventsForDay(day).length - 3}건
                                                    </span>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* 이벤트 목록 */}
            <div className="space-y-2">
                <h2 className="text-sm font-medium text-gray-600">
                    이번 달 이벤트 ({events.length}건)
                </h2>
                {events.length === 0 ? (
                    <p className="text-xs text-gray-400">이벤트가 없습니다</p>
                ) : (
                    events.map((ev) => {
                        const t = EVENT_TYPE_LABELS[ev.event_type] || EVENT_TYPE_LABELS.CUSTOM!;
                        return (
                            <div key={ev.id} className="flex items-center gap-2 rounded border p-2">
                                <Badge className={`text-[10px] ${t.color}`}>{t.label}</Badge>
                                <span className="text-xs font-medium">{ev.title}</span>
                                <span className="ml-auto text-[10px] text-gray-400">
                                    {ev.start_date}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
