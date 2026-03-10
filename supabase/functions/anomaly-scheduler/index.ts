import 'https://esm.sh/@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface AnomalyLog {
    rule_type: string;
    severity: string;
    entity_type: string;
    entity_id: string;
    description: string;
    details: Record<string, unknown>;
}

Deno.serve(async (_req: Request) => {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const anomalies: AnomalyLog[] = [];

    try {
        // 1. 수량 이상 감지 (Q'ty > 10,000 또는 Q'ty = 0)
        const { data: qtyAnomalies } = await supabase
            .from('order_lines')
            .select('id, po_number, quantity, product_id')
            .is('deleted_at', null)
            .or('quantity.gt.10000,quantity.eq.0');

        for (const ol of qtyAnomalies || []) {
            anomalies.push({
                rule_type: 'QUANTITY_ANOMALY',
                severity: ol.quantity === 0 ? 'HIGH' : 'MEDIUM',
                entity_type: 'order_line',
                entity_id: ol.id,
                description:
                    ol.quantity === 0
                        ? `PO ${ol.po_number}: 수량 0`
                        : `PO ${ol.po_number}: 수량 ${ol.quantity} (>10,000)`,
                details: { quantity: ol.quantity, po_number: ol.po_number },
            });
        }

        // 2. 단가 이상 감지 (Buying > Selling 역마진)
        const { data: priceAnomalies } = await supabase
            .from('order_lines')
            .select('id, po_number, buying_price, selling_price')
            .is('deleted_at', null)
            .not('buying_price', 'is', null)
            .not('selling_price', 'is', null);

        for (const ol of priceAnomalies || []) {
            if (ol.buying_price > ol.selling_price && ol.selling_price > 0) {
                anomalies.push({
                    rule_type: 'REVERSE_MARGIN',
                    severity: 'HIGH',
                    entity_type: 'order_line',
                    entity_id: ol.id,
                    description: `PO ${ol.po_number}: 역마진 (Buying $${ol.buying_price} > Selling $${ol.selling_price})`,
                    details: { buying: ol.buying_price, selling: ol.selling_price },
                });
            }
        }

        // 3. 납기 이상 감지 (납기 < PO발행일+14일)
        const { data: deadlineAnomalies } = await supabase
            .from('order_lines')
            .select('id, po_number, supplier_requested_etd, created_at')
            .is('deleted_at', null)
            .not('supplier_requested_etd', 'is', null);

        for (const ol of deadlineAnomalies || []) {
            const created = new Date(ol.created_at);
            const etd = new Date(ol.supplier_requested_etd);
            const minDays = 14;
            const diffDays = (etd.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
            if (diffDays < minDays) {
                anomalies.push({
                    rule_type: 'SHORT_DEADLINE',
                    severity: 'MEDIUM',
                    entity_type: 'order_line',
                    entity_id: ol.id,
                    description: `PO ${ol.po_number}: 납기 ${Math.round(diffDays)}일 (최소 ${minDays}일)`,
                    details: { etd: ol.supplier_requested_etd, days: Math.round(diffDays) },
                });
            }
        }

        // 4. 중복 PO 감지
        const { data: allPOs } = await supabase
            .from('purchase_orders')
            .select('id, po_number')
            .is('deleted_at', null);

        const poCountMap = new Map<string, string[]>();
        for (const po of allPOs || []) {
            const ids = poCountMap.get(po.po_number) || [];
            ids.push(po.id);
            poCountMap.set(po.po_number, ids);
        }
        for (const [poNum, ids] of poCountMap) {
            if (ids.length > 1) {
                anomalies.push({
                    rule_type: 'DUPLICATE_PO',
                    severity: 'MEDIUM',
                    entity_type: 'purchase_order',
                    entity_id: ids[0],
                    description: `중복 PO 번호: ${poNum} (${ids.length}건)`,
                    details: { po_number: poNum, count: ids.length, ids },
                });
            }
        }

        // 기존 미처리 이상 데이터와 중복 제거 후 저장
        if (anomalies.length > 0) {
            const { data: existing } = await supabase
                .from('anomaly_logs')
                .select('entity_id, rule_type')
                .eq('status', 'OPEN');

            const existingSet = new Set(
                (existing || []).map((e: any) => `${e.entity_id}_${e.rule_type}`),
            );

            const newAnomalies = anomalies.filter(
                (a) => !existingSet.has(`${a.entity_id}_${a.rule_type}`),
            );

            if (newAnomalies.length > 0) {
                await supabase.from('anomaly_logs').insert(
                    newAnomalies.map((a) => ({
                        ...a,
                        status: 'OPEN',
                        detected_at: new Date().toISOString(),
                    })),
                );
            }

            return new Response(
                JSON.stringify({
                    total_checked: anomalies.length,
                    new_anomalies: newAnomalies.length,
                    skipped_duplicates: anomalies.length - newAnomalies.length,
                }),
                { headers: { 'Content-Type': 'application/json' } },
            );
        }

        return new Response(JSON.stringify({ total_checked: 0, new_anomalies: 0 }), {
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
    }
});
