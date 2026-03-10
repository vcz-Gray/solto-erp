// SPEC-02 Task 4: Gmail API PO 자동 수집 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GmailMessage {
    id: string;
    threadId: string;
    labelIds: string[];
    snippet: string;
    payload: {
        headers: Array<{ name: string; value: string }>;
        parts?: Array<{
            filename: string;
            mimeType: string;
            body: { attachmentId?: string; size: number; data?: string };
        }>;
    };
}

// PO 관련 이메일 패턴
const PO_SUBJECT_PATTERNS = [
    /purchase\s*order/i,
    /\bPO\b/i,
    /발주/i,
    /order\s*confirm/i,
    /RMPO/i,
    /RMS.*confirm/i,
    /주문서/i,
];
const PO_SENDER_PATTERNS = [
    /@tapestry\.com$/i,
    /@coach\.com$/i,
    /@michaelkors\.com$/i,
    /@capri\.com$/i,
];
const PO_FILE_EXTENSIONS = ['.pdf', '.xls', '.xlsx', '.xlsm', '.csv', '.jpg', '.jpeg', '.png'];

async function getGmailAccessToken(): Promise<string> {
    const clientId = Deno.env.get('GMAIL_CLIENT_ID');
    const clientSecret = Deno.env.get('GMAIL_CLIENT_SECRET');
    const refreshToken = Deno.env.get('GMAIL_REFRESH_TOKEN');
    if (!clientId || !clientSecret || !refreshToken)
        throw new Error('Gmail OAuth credentials not configured');

    const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token',
        }),
    });
    const data = await resp.json();
    if (!data.access_token) throw new Error('Failed to get Gmail access token');
    return data.access_token;
}

function isPOEmail(subject: string, from: string): boolean {
    return (
        PO_SUBJECT_PATTERNS.some((p) => p.test(subject)) ||
        PO_SENDER_PATTERNS.some((p) => p.test(from))
    );
}

function isPOAttachment(filename: string): boolean {
    const lower = filename.toLowerCase();
    return PO_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const supabase = createClient(supabaseUrl, supabaseKey);
        const accessToken = await getGmailAccessToken();

        // 최근 5분 이내 이메일 조회
        const after = Math.floor((Date.now() - 5 * 60 * 1000) / 1000);
        const query = `after:${after} has:attachment`;
        const listResp = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}&maxResults=20`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        const listData = await listResp.json();
        const messages: Array<{ id: string }> = listData.messages || [];

        let collected = 0;
        for (const msg of messages) {
            // 중복 체크
            const { data: existing } = await supabase
                .from('email_logs')
                .select('id')
                .eq('gmail_message_id', msg.id)
                .single();
            if (existing) continue;

            // 메일 상세 조회
            const detailResp = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
                { headers: { Authorization: `Bearer ${accessToken}` } },
            );
            const detail: GmailMessage = await detailResp.json();
            const headers = detail.payload.headers;
            const subject = headers.find((h) => h.name.toLowerCase() === 'subject')?.value || '';
            const from = headers.find((h) => h.name.toLowerCase() === 'from')?.value || '';
            const date = headers.find((h) => h.name.toLowerCase() === 'date')?.value || '';

            if (!isPOEmail(subject, from)) continue;

            // 이메일 로그 저장
            const { data: emailLog } = await supabase
                .from('email_logs')
                .insert({
                    gmail_message_id: msg.id,
                    subject,
                    from_address: from,
                    received_at: new Date(date).toISOString(),
                    category: 'PO',
                    is_processed: false,
                })
                .select('id')
                .single();
            if (!emailLog) continue;

            // 첨부파일 처리
            const parts = detail.payload.parts || [];
            const attachments: string[] = [];
            for (const part of parts) {
                if (!part.filename || !part.body.attachmentId || !isPOAttachment(part.filename))
                    continue;
                const attResp = await fetch(
                    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}/attachments/${part.body.attachmentId}`,
                    { headers: { Authorization: `Bearer ${accessToken}` } },
                );
                const attData = await attResp.json();
                if (!attData.data) continue;

                // Base64 → Uint8Array
                const binary = Uint8Array.from(
                    atob(attData.data.replace(/-/g, '+').replace(/_/g, '/')),
                    (c) => c.charCodeAt(0),
                );
                const now = new Date();
                const storagePath = `po/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${msg.id}_${part.filename}`;

                await supabase.storage
                    .from('solto-files')
                    .upload(storagePath, binary, { contentType: part.mimeType });
                attachments.push(storagePath);

                await supabase.from('file_attachments').insert({
                    entity_type: 'email',
                    entity_id: emailLog.id,
                    storage_path: storagePath,
                    file_name: part.filename,
                    file_size: part.body.size,
                    mime_type: part.mimeType,
                });
            }

            // PO 레코드 자동 생성
            if (attachments.length > 0) {
                // 업체 매칭
                const domain = from.match(/@([^>]+)/)?.[1] || '';
                const { data: supplier } = await supabase
                    .from('suppliers')
                    .select('id, name')
                    .ilike('email', `%${domain}%`)
                    .limit(1)
                    .single();

                const { data: po } = await supabase
                    .from('purchase_orders')
                    .insert({
                        po_number: `EMAIL-${msg.id.slice(0, 8)}`,
                        supplier_id: supplier?.id || null,
                        supplier_name: supplier?.name || from,
                        brand: from.toLowerCase().includes('coach') ? 'COACH' : 'MK',
                        source_type: 'EMAIL',
                        status: 'RECEIVED',
                        received_date: new Date(date).toISOString().split('T')[0],
                        notes: `Gmail 자동 수집: ${subject}`,
                    })
                    .select('id')
                    .single();

                if (po) {
                    // 파일을 PO에 연결
                    for (const path of attachments) {
                        await supabase
                            .from('file_attachments')
                            .update({ entity_type: 'purchase_order', entity_id: po.id })
                            .eq('storage_path', path);
                    }
                    await supabase
                        .from('email_logs')
                        .update({ is_processed: true, reference_id: po.id })
                        .eq('id', emailLog.id);
                }
                collected++;
            }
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
