import 'https://esm.sh/@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const GMAIL_CLIENT_ID = Deno.env.get('GMAIL_CLIENT_ID') || '';
const GMAIL_CLIENT_SECRET = Deno.env.get('GMAIL_CLIENT_SECRET') || '';
const GMAIL_REFRESH_TOKEN = Deno.env.get('GMAIL_REFRESH_TOKEN') || '';

interface NotificationEmailRequest {
    notification_id?: string;
    recipient_email: string;
    subject: string;
    body_html: string;
    body_text?: string;
}

async function getGmailAccessToken(): Promise<string> {
    const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: GMAIL_CLIENT_ID,
            client_secret: GMAIL_CLIENT_SECRET,
            refresh_token: GMAIL_REFRESH_TOKEN,
            grant_type: 'refresh_token',
        }),
    });
    const data = await resp.json();
    return data.access_token;
}

function buildMimeMessage(to: string, subject: string, htmlBody: string): string {
    const boundary = 'boundary_' + Date.now();
    const lines = [
        `To: ${to}`,
        `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        btoa(unescape(encodeURIComponent(htmlBody))),
        `--${boundary}--`,
    ];
    return lines.join('\r\n');
}

function buildNotificationHtml(subject: string, body: string): string {
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:20px">
  <div style="background:#f8f9fa;border-radius:8px;padding:24px">
    <h2 style="color:#1a1a1a;margin:0 0 16px">${subject}</h2>
    <div style="color:#4a4a4a;line-height:1.6">${body}</div>
    <hr style="border:none;border-top:1px solid #e0e0e0;margin:20px 0">
    <p style="color:#999;font-size:12px">솔토 ERP 알림 시스템</p>
  </div>
</body></html>`;
}

Deno.serve(async (req: Request) => {
    try {
        const payload: NotificationEmailRequest = await req.json();
        const { recipient_email, subject, body_html, body_text } = payload;

        if (!recipient_email || !subject) {
            return new Response(JSON.stringify({ error: 'recipient_email and subject required' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const html = body_html || buildNotificationHtml(subject, body_text || '');

        // Gmail API로 발송
        const accessToken = await getGmailAccessToken();
        const mimeMessage = buildMimeMessage(recipient_email, subject, html);
        const encodedMessage = btoa(unescape(encodeURIComponent(mimeMessage)))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');

        const sendResp = await fetch(
            'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ raw: encodedMessage }),
            },
        );

        const sendResult = await sendResp.json();

        // 발송 결과 기록
        if (payload.notification_id) {
            const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
            await supabase
                .from('notifications')
                .update({
                    email_sent: true,
                    email_sent_at: new Date().toISOString(),
                })
                .eq('id', payload.notification_id);
        }

        return new Response(
            JSON.stringify({
                success: sendResp.ok,
                message_id: sendResult.id || null,
            }),
            { headers: { 'Content-Type': 'application/json' } },
        );
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
    }
});
