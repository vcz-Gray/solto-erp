'use client';

import { useEffect, useState, useCallback } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@solto/ui/components/ui/popover';
import { Button } from '@solto/ui/components/ui/button';
import { Badge } from '@solto/ui/components/ui/badge';
import { ScrollArea } from '@solto/ui/components/ui/scroll-area';
import { Bell, Check, ExternalLink } from 'lucide-react';
import { createClient } from '@solto/supabase/client';
import { useRouter } from 'next/navigation';

interface Notification {
    id: string;
    title: string;
    message: string | null;
    type: string;
    entity_type: string | null;
    entity_id: string | null;
    is_read: boolean | null;
    created_at: string | null;
    deep_link: string | null;
}

const TYPE_COLORS: Record<string, string> = {
    PO_RECEIVED: 'bg-blue-100 text-blue-700',
    SHIPMENT_CONFIRMED: 'bg-green-100 text-green-700',
    APPROVAL_REQUEST: 'bg-yellow-100 text-yellow-700',
    ANOMALY_DETECTED: 'bg-red-100 text-red-700',
    DEADLINE_APPROACHING: 'bg-orange-100 text-orange-700',
    OVERDUE: 'bg-red-100 text-red-700',
    COMMENT_MENTION: 'bg-purple-100 text-purple-700',
    DEFAULT: 'bg-gray-100 text-gray-700',
};

export function NotificationCenter() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [open, setOpen] = useState(false);
    const supabase = createClient();
    const router = useRouter();

    const load = useCallback(async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(20);
        setNotifications(data || []);
    }, [supabase]);

    useEffect(() => {
        load();
    }, [load]);

    // Realtime 구독
    useEffect(() => {
        const channel = supabase
            .channel('notifications')
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'notifications' },
                () => load(),
            )
            .subscribe();
        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, load]);

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    const markAsRead = async (id: string) => {
        await supabase.from('notifications').update({ is_read: true }).eq('id', id);
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    };

    const markAllRead = async () => {
        const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
        if (unreadIds.length === 0) return;
        await supabase.from('notifications').update({ is_read: true }).in('id', unreadIds);
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    };

    const handleClick = (n: Notification) => {
        markAsRead(n.id);
        if (n.deep_link) router.push(n.deep_link);
        setOpen(false);
    };

    const timeAgo = (date: string) => {
        const diff = Date.now() - new Date(date).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return '방금';
        if (mins < 60) return `${mins}분 전`;
        const hours = Math.floor(mins / 60);
        if (hours < 24) return `${hours}시간 전`;
        return `${Math.floor(hours / 24)}일 전`;
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[380px] p-0" align="end">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                    <h3 className="font-medium text-sm">알림</h3>
                    {unreadCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7"
                            onClick={markAllRead}
                        >
                            <Check className="h-3 w-3 mr-1" />
                            모두 읽음
                        </Button>
                    )}
                </div>
                <ScrollArea className="max-h-[400px]">
                    {notifications.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">
                            알림이 없습니다
                        </p>
                    ) : (
                        notifications.map((n) => (
                            <div
                                key={n.id}
                                className={`px-4 py-3 border-b cursor-pointer hover:bg-muted/50 transition-colors ${!n.is_read ? 'bg-blue-50/50' : ''}`}
                                onClick={() => handleClick(n)}
                            >
                                <div className="flex items-start gap-2">
                                    <Badge
                                        className={`text-[10px] shrink-0 ${TYPE_COLORS[n.type] || TYPE_COLORS.DEFAULT}`}
                                    >
                                        {n.type}
                                    </Badge>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">{n.title}</p>
                                        <p className="text-xs text-muted-foreground line-clamp-2">
                                            {n.message}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground mt-1">
                                            {timeAgo(n.created_at || '')}
                                        </p>
                                    </div>
                                    {n.deep_link && (
                                        <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0 mt-1" />
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </ScrollArea>
                <div className="px-4 py-2 border-t">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs"
                        onClick={() => {
                            router.push('/notifications');
                            setOpen(false);
                        }}
                    >
                        전체 알림 보기
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
