// Task 6.1: 납기 알림 스케줄러 — pg_cron 매일 09:00 KST
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async () => {
    const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const now = new Date();
    const alerts = [7, 3, 1]; // D-7, D-3, D-1

    const { data: orderLines } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, item_code, supplier_name, supplier_requested_etd, purchase_order_id',
        )
        .not('supplier_requested_etd', 'is', null)
        .in('status', ['PENDING', 'PRODUCING'])
        .is('deleted_at', null);

    let created = 0;

    for (const ol of orderLines || []) {
        const etd = new Date(ol.supplier_requested_etd);
        const diffDays = Math.ceil((etd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        for (const alertDay of alerts) {
            if (diffDays !== alertDay) continue;

            // Check for duplicate
            const { data: existing } = await supabase
                .from('notifications')
                .select('id')
                .eq('entity_type', 'order_line')
                .eq('entity_id', ol.id)
                .eq('type', 'DEADLINE_ALERT')
                .ilike('title', `%D-${alertDay}%`)
                .limit(1);

            if (existing && existing.length > 0) continue;

            await supabase.from('notifications').insert({
                type: 'DEADLINE_ALERT',
                title: `${ol.item_code || 'N/A'} 납기 D-${alertDay}`,
                message: `${ol.po_number || ''} ${ol.supplier_name || ''} — 납기일: ${ol.supplier_requested_etd}`,
                entity_type: 'order_line',
                entity_id: ol.id,
                deep_link: `/po/${ol.purchase_order_id || ''}`,
                is_read: false,
            });
            created++;
        }
    }

    return new Response(JSON.stringify({ created }), {
        headers: { 'Content-Type': 'application/json' },
    });
});
