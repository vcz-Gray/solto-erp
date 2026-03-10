// SPEC-03 Task 4: PI 자동 이메일 발송 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    if (!data.access_token) throw new Error('Gmail auth failed');
    return data.access_token;
}

function createMimeMessage(
    to: string,
    subject: string,
    body: string,
    pdfBase64: string,
    pdfName: string,
): string {
    const boundary = `boundary_${Date.now()}`;
    const lines = [
        `To: ${to}`,
        `Subject: ${subject}`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/mixed; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        'Content-Type: text/html; charset=utf-8',
        '',
        body,
        `--${boundary}`,
        `Content-Type: application/pdf; name="${pdfName}"`,
        'Content-Transfer-Encoding: base64',
        `Content-Disposition: attachment; filename="${pdfName}"`,
        '',
        pdfBase64,
        `--${boundary}--`,
    ];
    return btoa(unescape(encodeURIComponent(lines.join('\r\n'))))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { pi_id, pdf_base64, recipient_email } = await req.json();
        if (!pi_id) throw new Error('pi_id required');

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );

        // PI 문서 조회
        const { data: pi } = await supabase
            .from('pi_documents')
            .select('*, suppliers(name, email)')
            .eq('id', pi_id)
            .single();
        if (!pi) throw new Error('PI not found');

        const supplier = pi.suppliers as { name: string; email: string } | null;
        const toEmail = recipient_email || supplier?.email;
        if (!toEmail) throw new Error('Recipient email not found');

        const season = pi.season_code || '';
        const date = new Date().toISOString().split('T')[0];
        const subject = `[SOLTO] PI - ${supplier?.name || 'Unknown'} / ${season} / ${date}`;
        const body = `
      <h2>Proforma Invoice</h2>
      <p>Dear ${supplier?.name || 'Partner'},</p>
      <p>Please find attached the Proforma Invoice for your reference.</p>
      <p>Supplier: ${supplier?.name || '-'}<br/>Season: ${season}<br/>Date: ${date}</p>
      <p>Best regards,<br/>SOLTO Team</p>
    `;

        const accessToken = await getGmailAccessToken();
        const pdfName = `PI_${supplier?.name || 'doc'}_${date}.pdf`;
        const raw = createMimeMessage(toEmail, subject, body, pdf_base64 || '', pdfName);

        const sendResp = await fetch(
            'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ raw }),
            },
        );
        const sendResult = await sendResp.json();

        if (!sendResult.id) throw new Error('Email send failed');

        // PI 발송 완료 처리
        await supabase
            .from('pi_documents')
            .update({ status: 'SENT', sent_at: new Date().toISOString() })
            .eq('id', pi_id);

        // 발송 로그 기록
        await supabase.from('pi_send_logs').insert({
            pi_document_id: pi_id,
            recipient_email: toEmail,
            subject,
            status: 'SENT',
            gmail_message_id: sendResult.id,
        });

        // 관련 오더라인 pi_sent 업데이트
        const { data: piLines } = await supabase
            .from('pi_document_lines')
            .select('order_line_id')
            .eq('pi_document_id', pi_id);
        if (piLines && piLines.length > 0) {
            const olIds = piLines.map((l) => l.order_line_id).filter(Boolean);
            if (olIds.length > 0) {
                await supabase.from('order_lines').update({ pi_sent: true }).in('id', olIds);
            }
        }

        return new Response(JSON.stringify({ success: true, gmail_message_id: sendResult.id }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    } catch (error) {
        return new Response(JSON.stringify({ success: false, error: String(error) }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
