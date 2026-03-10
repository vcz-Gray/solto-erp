// SPEC-13 Task 8: Google Calendar API 양방향 동기화
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function getGoogleAccessToken(): Promise<string> {
    const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: Deno.env.get('GOOGLE_CLIENT_ID')!,
            client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!,
            refresh_token: Deno.env.get('GOOGLE_CALENDAR_REFRESH_TOKEN')!,
            grant_type: 'refresh_token',
        }),
    });
    const data = await resp.json();
    return data.access_token;
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const accessToken = await getGoogleAccessToken();
        const calendarId = Deno.env.get('GOOGLE_CALENDAR_ID') || 'primary';

        // ERP → Google Calendar: 미동기화 이벤트 조회
        const { data: events } = await supabase
            .from('calendar_events')
            .select('*')
            .is('google_event_id', null)
            .eq('sync_status', 'PENDING')
            .limit(50);

        let synced = 0;
        for (const event of events || []) {
            const gcalEvent = {
                summary: event.title,
                description: event.description || '',
                start: { date: event.start_date, timeZone: 'Asia/Seoul' },
                end: { date: event.end_date || event.start_date, timeZone: 'Asia/Seoul' },
                colorId:
                    event.event_type === 'DEADLINE'
                        ? '11'
                        : event.event_type === 'SHIPMENT'
                          ? '10'
                          : '9',
            };

            const resp = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(gcalEvent),
                },
            );
            const result = await resp.json();

            if (result.id) {
                await supabase
                    .from('calendar_events')
                    .update({
                        google_event_id: result.id,
                        sync_status: 'SYNCED',
                        synced_at: new Date().toISOString(),
                    })
                    .eq('id', event.id);
                synced++;
            }
        }

        // Google Calendar → ERP: 외부 일정 읽기
        const now = new Date();
        const timeMin = new Date(now.getTime() - 7 * 86400000).toISOString();
        const timeMax = new Date(now.getTime() + 30 * 86400000).toISOString();

        const listResp = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?timeMin=${timeMin}&timeMax=${timeMax}&maxResults=100`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        const listData = await listResp.json();
        let imported = 0;

        for (const gcEvent of listData.items || []) {
            const { data: existing } = await supabase
                .from('calendar_events')
                .select('id')
                .eq('google_event_id', gcEvent.id)
                .single();
            if (existing) continue;

            await supabase.from('calendar_events').insert({
                title: gcEvent.summary || '(제목 없음)',
                description: gcEvent.description || null,
                start_date: gcEvent.start?.date || gcEvent.start?.dateTime?.split('T')[0],
                end_date: gcEvent.end?.date || gcEvent.end?.dateTime?.split('T')[0],
                event_type: 'EXTERNAL',
                google_event_id: gcEvent.id,
                sync_status: 'SYNCED',
                synced_at: new Date().toISOString(),
            });
            imported++;
        }

        return new Response(JSON.stringify({ success: true, synced, imported }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    } catch (error) {
        return new Response(JSON.stringify({ success: false, error: String(error) }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
