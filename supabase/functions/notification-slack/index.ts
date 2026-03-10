import 'https://esm.sh/@supabase/functions-js/edge-runtime.d.ts';

interface SlackNotificationRequest {
    channel?: string;
    webhook_url?: string;
    title: string;
    message: string;
    color?: string;
    fields?: Array<{ title: string; value: string; short?: boolean }>;
    link?: string;
}

const DEFAULT_WEBHOOK_URL = Deno.env.get('SLACK_WEBHOOK_URL') || '';

const CHANNEL_WEBHOOKS: Record<string, string> = {
    'mk-order': Deno.env.get('SLACK_WEBHOOK_MK_ORDER') || DEFAULT_WEBHOOK_URL,
    'coach-order': Deno.env.get('SLACK_WEBHOOK_COACH_ORDER') || DEFAULT_WEBHOOK_URL,
    shipping: Deno.env.get('SLACK_WEBHOOK_SHIPPING') || DEFAULT_WEBHOOK_URL,
    accounting: Deno.env.get('SLACK_WEBHOOK_ACCOUNTING') || DEFAULT_WEBHOOK_URL,
    general: DEFAULT_WEBHOOK_URL,
};

Deno.serve(async (req: Request) => {
    try {
        const payload: SlackNotificationRequest = await req.json();
        const webhookUrl =
            payload.webhook_url ||
            CHANNEL_WEBHOOKS[payload.channel || 'general'] ||
            DEFAULT_WEBHOOK_URL;

        if (!webhookUrl) {
            return new Response(JSON.stringify({ error: 'Slack webhook URL not configured' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const slackPayload = {
            attachments: [
                {
                    color: payload.color || '#3b82f6',
                    title: payload.title,
                    title_link: payload.link || undefined,
                    text: payload.message,
                    fields: payload.fields?.map((f) => ({
                        title: f.title,
                        value: f.value,
                        short: f.short ?? true,
                    })),
                    footer: '솔토 ERP',
                    ts: Math.floor(Date.now() / 1000),
                },
            ],
        };

        const resp = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(slackPayload),
        });

        return new Response(JSON.stringify({ success: resp.ok, status: resp.status }), {
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
    }
});
