'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { getNotifications, markAsRead, markAllAsRead } from '@/actions/notifications';
import type { Notification } from '@solto/shared';
import {
    Card,
    CardContent,
    Badge,
    Button,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Bell, CheckCheck, ExternalLink, Filter, Inbox } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

const EVENT_LABELS: Record<string, string> = {
    PO_RECEIVED: 'PO 접수',
    PO_PARSED: 'PO 파싱',
    PO_CONFIRMED: 'PO 확정',
    PI_SENT: 'PI 발송',
    SHIPMENT_CONFIRMED: '출고 완료',
    BS_SUBMITTED: 'B&S 제출',
    BS_APPROVED: 'B&S 승인',
    BS_REJECTED: 'B&S 반려',
    APPROVAL_REQUESTED: '결재 요청',
    DEADLINE_APPROACHING: '납기 임박',
    ANOMALY_DETECTED: '이상 감지',
    OVERDUE_PAYMENT: '연체 알림',
    COMMENT_MENTION: '멘션',
    HANDOFF_ALERT: '핸드오프',
};

const PRIORITY_COLORS: Record<string, string> = {
    URGENT: 'destructive',
    HIGH: 'destructive',
    NORMAL: 'secondary',
    LOW: 'outline',
};

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('all');
    const [eventFilter, setEventFilter] = useState('all');

    const loadData = useCallback(async () => {
        setLoading(true);
        const data = await getNotifications();
        setNotifications(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleMarkAll = async () => {
        await markAllAsRead();
        toast.success('모두 읽음 처리되었습니다');
        await loadData();
    };

    const handleRead = async (id: string) => {
        await markAsRead(id);
        await loadData();
    };

    const filtered = notifications.filter((n) => {
        if (tab === 'unread' && n.is_read) return false;
        if (tab === 'read' && !n.is_read) return false;
        if (eventFilter !== 'all' && n.type !== eventFilter) return false;
        return true;
    });

    const unreadCount = notifications.filter((n) => !n.is_read).length;
    const eventTypes = [...new Set(notifications.map((n) => n.type).filter(Boolean))];

    return (
        <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Bell className="size-5" />
                    <h1 className="text-2xl font-semibold">알림</h1>
                    {unreadCount > 0 && <Badge variant="destructive">{unreadCount}</Badge>}
                </div>
                <div className="flex items-center gap-2">
                    <Select value={eventFilter} onValueChange={setEventFilter}>
                        <SelectTrigger className="w-[160px]">
                            <Filter className="size-3.5 mr-1" />
                            <SelectValue placeholder="유형 필터" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">전체 유형</SelectItem>
                            {eventTypes.map((et) => (
                                <SelectItem key={et} value={et}>
                                    {EVENT_LABELS[et] || et}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {unreadCount > 0 && (
                        <Button variant="outline" size="sm" onClick={handleMarkAll}>
                            <CheckCheck className="size-3.5 mr-1" />
                            모두 읽음
                        </Button>
                    )}
                </div>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="all">전체 ({notifications.length})</TabsTrigger>
                    <TabsTrigger value="unread">미읽음 ({unreadCount})</TabsTrigger>
                    <TabsTrigger value="read">
                        읽음 ({notifications.length - unreadCount})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value={tab} className="mt-4">
                    {loading ? (
                        <div className="text-sm text-muted-foreground py-8 text-center">
                            로딩 중...
                        </div>
                    ) : filtered.length === 0 ? (
                        <EmptyState
                            icon={Inbox}
                            title="알림이 없습니다"
                            description="새로운 알림이 도착하면 여기에 표시됩니다"
                        />
                    ) : (
                        <div className="space-y-2">
                            {filtered.map((n) => (
                                <Card
                                    key={n.id}
                                    className={!n.is_read ? 'border-primary/30 bg-primary/5' : ''}
                                >
                                    <CardContent className="flex items-start gap-3 p-4">
                                        <div
                                            className={`mt-1 size-2 rounded-full shrink-0 ${!n.is_read ? 'bg-primary' : 'bg-transparent'}`}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-medium">
                                                    {n.title}
                                                </span>
                                                {n.type && (
                                                    <Badge
                                                        variant={
                                                            (PRIORITY_COLORS[(n as any).priority] ||
                                                                'secondary') as any
                                                        }
                                                        className="text-[10px]"
                                                    >
                                                        {EVENT_LABELS[n.type] || n.type}
                                                    </Badge>
                                                )}
                                            </div>
                                            {n.message && (
                                                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                                                    {n.message}
                                                </p>
                                            )}
                                            <span className="text-xs text-muted-foreground">
                                                {n.created_at
                                                    ? new Date(n.created_at).toLocaleString('ko-KR')
                                                    : ''}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            {n.deep_link && (
                                                <Button variant="ghost" size="sm" asChild>
                                                    <Link href={n.deep_link}>
                                                        <ExternalLink className="size-3.5" />
                                                    </Link>
                                                </Button>
                                            )}
                                            {!n.is_read && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleRead(n.id)}
                                                >
                                                    읽음
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
