// SPEC-12 Task 4: 이메일 자동 수집 + 분류 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const CATEGORY_RULES: Array<{
    category: string;
    subjectPatterns: RegExp[];
    senderPatterns: RegExp[];
}> = [
    {
        category: 'PO',
        subjectPatterns: [/purchase\s*order/i, /\bPO\b/, /발주/i, /RMPO/i],
        senderPatterns: [/@tapestry\.com$/i, /@coach\.com$/i],
    },
    {
        category: 'COLOR_COMMENT',
        subjectPatterns: [/color\s*comment/i, /칼라\s*코멘트/i, /color\s*approval/i],
        senderPatterns: [],
    },
    {
        category: 'DELIVERY_REQUEST',
        subjectPatterns: [/delivery/i, /납기/i, /ETD/i, /shipment\s*date/i],
        senderPatterns: [],
    },
    {
        category: 'CALLOUT',
        subjectPatterns: [/callout/i, /콜아웃/i, /call\s*out/i],
        senderPatterns: [],
    },
];

function classifyEmail(subject: string, from: string): string {
    for (const rule of CATEGORY_RULES) {
        if (rule.subjectPatterns.some((p) => p.test(subject))) return rule.category;
        if (rule.senderPatterns.some((p) => p.test(from))) return rule.category;
    }
    return 'GENERAL';
}

async function getGmailAccessToken(): Promise<string> {
    const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: Deno.env.get('GMAIL_CLIENT_ID')!,
            client_secret: Deno.env.get('GMAIL_CLIENT_SECRET')!,
            refresh_token: Deno.env.get('GMAIL_REFRESH_TOKEN')!,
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
        const accessToken = await getGmailAccessToken();

        const after = Math.floor((Date.now() - 5 * 60 * 1000) / 1000);
        const listResp = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=after:${after}&maxResults=50`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        const listData = await listResp.json();
        const messages: Array<{ id: string }> = listData.messages || [];

        let collected = 0;
        for (const msg of messages) {
            const { data: existing } = await supabase
                .from('email_logs')
                .select('id')
                .eq('gmail_message_id', msg.id)
                .single();
            if (existing) continue;

            const detailResp = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
                { headers: { Authorization: `Bearer ${accessToken}` } },
            );
            const detail = await detailResp.json();
            const headers = detail.payload?.headers || [];
            const subject =
                headers.find((h: Record<string, string>) => h.name === 'Subject')?.value || '';
            const from =
                headers.find((h: Record<string, string>) => h.name === 'From')?.value || '';
            const date =
                headers.find((h: Record<string, string>) => h.name === 'Date')?.value || '';

            const category = classifyEmail(subject, from);

            await supabase.from('email_logs').insert({
                gmail_message_id: msg.id,
                subject,
                from_address: from,
                received_at: new Date(date).toISOString(),
                category,
                is_processed: false,
                has_attachment:
                    detail.payload?.parts?.some((p: Record<string, string>) => p.filename) || false,
            });
            collected++;
        }

        return new Response(JSON.stringify({ success: true, collected }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    } catch (error) {
        return new Response(JSON.stringify({ success: false, error: String(error) }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
