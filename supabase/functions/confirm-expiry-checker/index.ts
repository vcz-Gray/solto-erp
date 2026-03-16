// Task 6.2: 컨펌 만료 체커 — pg_cron 매일 09:00 KST
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async () => {
    const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const now = new Date();
    const alerts = [7, 3]; // D-7, D-3

    const { data: orderLines } = await supabase
        .from('order_lines')
        .select('id, po_number, item_code, supplier_name, confirm_expiry_date, purchase_order_id')
        .not('confirm_expiry_date', 'is', null)
        .is('deleted_at', null);

    let created = 0;

    for (const ol of orderLines || []) {
        const expiryDate = new Date(ol.confirm_expiry_date);
        const diffDays = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        // Already expired — no notification, just for display
        if (diffDays < 0) continue;

        for (const alertDay of alerts) {
            if (diffDays !== alertDay) continue;

            // Check for duplicate
            const { data: existing } = await supabase
                .from('notifications')
                .select('id')
                .eq('entity_type', 'order_line')
                .eq('entity_id', ol.id)
                .eq('type', 'CONFIRM_EXPIRY_ALERT')
                .ilike('title', `%D-${alertDay}%`)
                .limit(1);

            if (existing && existing.length > 0) continue;

            await supabase.from('notifications').insert({
                type: 'CONFIRM_EXPIRY_ALERT',
                title: `컨펌 만료 예정 D-${alertDay}`,
                message: `${ol.po_number || ''} ${ol.item_code || ''} — 만료일: ${ol.confirm_expiry_date}`,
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
