// SPEC-08 Task 5: 데일리 리포트 자동 생성 + 발송 스케줄러
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const today = new Date().toISOString().split('T')[0]!;

        // 당일 출고 현황
        const { data: shipments } = await supabase
            .from('shipments')
            .select('*')
            .eq('shipment_date', today)
            .eq('status', 'CONFIRMED');
        const totalShipped = (shipments || []).reduce(
            (s: number, r: Record<string, unknown>) => s + (Number(r.total_quantity) || 0),
            0,
        );

        // 미출고 잔량
        const { data: openLines } = await supabase
            .from('order_lines')
            .select('open_quantity')
            .is('deleted_at', null)
            .gt('open_quantity', 0);
        const totalOpen = (openLines || []).reduce(
            (s: number, r: Record<string, unknown>) => s + (Number(r.open_quantity) || 0),
            0,
        );

        // PO 접수 현황
        const { count: poCount } = await supabase
            .from('purchase_orders')
            .select('*', { count: 'exact', head: true })
            .eq('received_date', today);

        // 이상 데이터
        const { count: anomalyCount } = await supabase
            .from('anomaly_logs')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'OPEN');

        // 리포트 데이터 저장
        const reportData = {
            report_date: today,
            report_type: 'DAILY',
            data: {
                shipments: { count: shipments?.length || 0, total_quantity: totalShipped },
                open_orders: { total_open_quantity: totalOpen },
                po_received: { count: poCount || 0 },
                anomalies: { open_count: anomalyCount || 0 },
                generated_at: new Date().toISOString(),
            },
            status: 'GENERATED',
        };

        await supabase
            .from('daily_reports')
            .upsert(reportData, { onConflict: 'report_date,report_type' });

        // 수신자 목록 조회
        const { data: settings } = await supabase
            .from('report_settings')
            .select('*')
            .eq('report_type', 'DAILY')
            .eq('is_active', true);

        // 이메일 발송 (Gmail API)
        const recipients = (settings || [])
            .map((s: Record<string, unknown>) => s.recipient_email as string)
            .filter(Boolean);
        let sentCount = 0;

        if (recipients.length > 0 && Deno.env.get('GMAIL_REFRESH_TOKEN')) {
            const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: Deno.env.get('GMAIL_CLIENT_ID')!,
                    client_secret: Deno.env.get('GMAIL_CLIENT_SECRET')!,
                    refresh_token: Deno.env.get('GMAIL_REFRESH_TOKEN')!,
                    grant_type: 'refresh_token',
                }),
            });
            const tokenData = await tokenResp.json();

            if (tokenData.access_token) {
                const subject = `[SOLTO] 데일리 리포트 - ${today}`;
                const body = `
          <h2>SOLTO 데일리 리포트 (${today})</h2>
          <table border="1" cellpadding="6" style="border-collapse:collapse">
            <tr><td>당일 출고</td><td>${shipments?.length || 0}건 / ${totalShipped.toLocaleString()} YD</td></tr>
            <tr><td>미출고 잔량</td><td>${totalOpen.toLocaleString()} YD</td></tr>
            <tr><td>PO 접수</td><td>${poCount || 0}건</td></tr>
            <tr><td>이상 데이터</td><td>${anomalyCount || 0}건</td></tr>
          </table>
        `;

                for (const email of recipients) {
                    const raw = btoa(
                        unescape(
                            encodeURIComponent(
                                `To: ${email}\r\nSubject: ${subject}\r\nContent-Type: text/html; charset=utf-8\r\n\r\n${body}`,
                            ),
                        ),
                    )
                        .replace(/\+/g, '-')
                        .replace(/\//g, '_')
                        .replace(/=+$/, '');

                    const sendResp = await fetch(
                        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
                        {
                            method: 'POST',
                            headers: {
                                Authorization: `Bearer ${tokenData.access_token}`,
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({ raw }),
                        },
                    );
                    if ((await sendResp.json()).id) sentCount++;
                }
            }
        }

        return new Response(
            JSON.stringify({
                success: true,
                report_date: today,
                sent_to: sentCount,
                summary: {
                    shipped: totalShipped,
                    open: totalOpen,
                    po: poCount,
                    anomalies: anomalyCount,
                },
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    } catch (error) {
        return new Response(JSON.stringify({ success: false, error: String(error) }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
