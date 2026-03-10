// SPEC-11 Task 3: Supabase Realtime 실시간 동기화
import { createClient } from '@solto/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

const supabase = createClient();

export function subscribeToTable(
    table: string,
    callback: (payload: {
        eventType: string;
        new: Record<string, unknown>;
        old: Record<string, unknown>;
    }) => void,
    filter?: string,
): RealtimeChannel {
    const channelName = `${table}_changes_${Date.now()}`;
    const config: Record<string, unknown> = {
        event: '*',
        schema: 'public',
        table,
    };
    if (filter) config.filter = filter;

    return supabase
        .channel(channelName)
        .on('postgres_changes', config as Parameters<RealtimeChannel['on']>[1], (payload) => {
            callback({
                eventType: payload.eventType,
                new: (payload.new as Record<string, unknown>) || {},
                old: (payload.old as Record<string, unknown>) || {},
            });
        })
        .subscribe();
}

export function subscribeToOrderLines(
    seasonId: string,
    callback: (payload: {
        eventType: string;
        new: Record<string, unknown>;
        old: Record<string, unknown>;
    }) => void,
): RealtimeChannel {
    return subscribeToTable('order_lines', callback, `season_id=eq.${seasonId}`);
}

export function trackPresence(
    channelName: string,
    userId: string,
    userName: string,
    onSync: (users: Array<{ user_id: string; user_name: string }>) => void,
): RealtimeChannel {
    const channel = supabase.channel(channelName, { config: { presence: { key: userId } } });

    channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const users = Object.values(state)
            .flat()
            .map((p) => ({
                user_id: (p as Record<string, string>).user_id || '',
                user_name: (p as Record<string, string>).user_name || '',
            }));
        onSync(users);
    });

    channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
            await channel.track({
                user_id: userId,
                user_name: userName,
                online_at: new Date().toISOString(),
            });
        }
    });

    return channel;
}

export function unsubscribe(channel: RealtimeChannel) {
    supabase.removeChannel(channel);
}
