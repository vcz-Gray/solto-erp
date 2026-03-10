'use client';

import { useEffect, useState } from 'react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@solto/ui/components/ui/tooltip';

function Avatar({ className, children }: { className?: string; children: React.ReactNode }) {
    return (
        <div className={`relative flex shrink-0 overflow-hidden rounded-full ${className || ''}`}>
            {children}
        </div>
    );
}
function AvatarFallback({
    className,
    children,
}: {
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <div
            className={`flex h-full w-full items-center justify-center rounded-full bg-muted ${className || ''}`}
        >
            {children}
        </div>
    );
}
import { trackPresence, unsubscribe } from '@/lib/realtime';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface PresenceAvatarsProps {
    channelName: string;
    userId: string;
    userName: string;
}

const COLORS = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'];

export function PresenceAvatars({ channelName, userId, userName }: PresenceAvatarsProps) {
    const [users, setUsers] = useState<Array<{ user_id: string; user_name: string }>>([]);

    useEffect(() => {
        let channel: RealtimeChannel;
        channel = trackPresence(channelName, userId, userName, (u) => {
            setUsers(u.filter((p) => p.user_id !== userId));
        });
        return () => {
            if (channel) unsubscribe(channel);
        };
    }, [channelName, userId, userName]);

    if (users.length === 0) return null;

    return (
        <TooltipProvider>
            <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground mr-1">편집 중:</span>
                {users.slice(0, 5).map((u, i) => (
                    <Tooltip key={u.user_id}>
                        <TooltipTrigger>
                            <Avatar
                                className={`h-6 w-6 border-2 border-white ${COLORS[i % COLORS.length]}`}
                            >
                                <AvatarFallback className="text-[10px] text-white">
                                    {u.user_name[0]}
                                </AvatarFallback>
                            </Avatar>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-xs">{u.user_name}</p>
                        </TooltipContent>
                    </Tooltip>
                ))}
                {users.length > 5 && (
                    <span className="text-xs text-muted-foreground">+{users.length - 5}</span>
                )}
            </div>
        </TooltipProvider>
    );
}
