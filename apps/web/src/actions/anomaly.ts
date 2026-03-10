'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult, AnomalyLog, AnomalyFilters } from '@solto/shared';

export async function getAnomalyLogs(filters?: AnomalyFilters): Promise<AnomalyLog[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase.from('anomaly_logs').select('*').order('created_at', { ascending: false });

    if (filters?.rule_type) query = query.eq('rule_type', filters.rule_type);
    if (filters?.severity) query = query.eq('severity', filters.severity);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.assigned_to) query = query.eq('assigned_to', filters.assigned_to);
    if (filters?.from_date) query = query.gte('created_at', filters.from_date);
    if (filters?.to_date) query = query.lte('created_at', filters.to_date);

    const { data } = await query;
    return (data || []) as unknown as AnomalyLog[];
}

export async function resolveAnomaly(
    id: string,
    status: 'CONFIRMED' | 'FIXED' | 'IGNORED',
    note?: string,
): Promise<ActionResult<AnomalyLog>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data, error } = await supabase
        .from('anomaly_logs')
        .update({
            status,
            resolved_by: user.id,
            resolved_at: new Date().toISOString(),
            resolution_note: note || null,
        })
        .eq('id', id)
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    revalidatePath('/anomaly');
    return { success: true, data: data as unknown as AnomalyLog };
}

/** 이상 데이터 감지 규칙 엔진 실행 */
export async function runAnomalyDetection(): Promise<ActionResult<{ detected: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let detected = 0;

    // 1. 수량 이상 감지: shipped > quantity
    const { data: qtyAnomalies } = await supabase
        .from('order_lines')
        .select('id, po_number, quantity, shipped_quantity, supplier_name')
        .is('deleted_at', null)
        .filter('shipped_quantity', 'gt', 'quantity');

    // Supabase doesn't support column comparison directly, so filter in JS
    const { data: allLines } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, shipped_quantity, supplier_name, buying_price, selling_price, open_quantity',
        )
        .is('deleted_at', null);

    const lines = (allLines || []) as unknown as Array<{
        id: string;
        po_number: string | null;
        quantity: number;
        shipped_quantity: number;
        supplier_name: string | null;
        buying_price: number | null;
        selling_price: number | null;
        open_quantity: number;
    }>;

    for (const line of lines) {
        // 수량 이상: 출고 > 수주
        if (line.shipped_quantity > line.quantity && line.quantity > 0) {
            const deviation = ((line.shipped_quantity - line.quantity) / line.quantity) * 100;
            const { data: existing } = await supabase
                .from('anomaly_logs')
                .select('id')
                .eq('source_table', 'order_lines')
                .eq('source_id', line.id)
                .eq('rule_type', 'QUANTITY')
                .eq('status', 'PENDING')
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('anomaly_logs').insert({
                    rule_type: 'QUANTITY',
                    severity: deviation > 20 ? 'CRITICAL' : 'WARNING',
                    source_table: 'order_lines',
                    source_id: line.id,
                    field_name: 'shipped_quantity',
                    expected_value: String(line.quantity),
                    actual_value: String(line.shipped_quantity),
                    deviation_percent: Math.round(deviation),
                    message: `${line.po_number || 'N/A'} (${line.supplier_name || '-'}): 출고수량(${line.shipped_quantity})이 수주수량(${line.quantity})을 초과`,
                    status: 'PENDING',
                    created_by: user.id,
                });
                detected++;
            }
        }

        // 단가 이상: buying > selling (마진 역전)
        if (line.buying_price && line.selling_price && line.buying_price > line.selling_price) {
            const { data: existing } = await supabase
                .from('anomaly_logs')
                .select('id')
                .eq('source_table', 'order_lines')
                .eq('source_id', line.id)
                .eq('rule_type', 'PRICE')
                .eq('status', 'PENDING')
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('anomaly_logs').insert({
                    rule_type: 'PRICE',
                    severity: 'WARNING',
                    source_table: 'order_lines',
                    source_id: line.id,
                    field_name: 'buying_price',
                    expected_value: `<= ${line.selling_price}`,
                    actual_value: String(line.buying_price),
                    message: `${line.po_number || 'N/A'}: 매입가(${line.buying_price})가 매출가(${line.selling_price})보다 높음 (마진 역전)`,
                    status: 'PENDING',
                    created_by: user.id,
                });
                detected++;
            }
        }
    }

    // 2. 중복 PO 감지
    const { data: poData } = await supabase
        .from('order_lines')
        .select('po_number, supplier_name, id')
        .is('deleted_at', null)
        .not('po_number', 'is', null);

    const poMap = new Map<string, Array<{ id: string; supplier_name: string | null }>>();
    for (const p of (poData || []) as unknown as Array<{
        po_number: string;
        supplier_name: string | null;
        id: string;
    }>) {
        const key = p.po_number;
        if (!poMap.has(key)) poMap.set(key, []);
        poMap.get(key)!.push({ id: p.id, supplier_name: p.supplier_name });
    }

    for (const [poNumber, items] of poMap) {
        const uniqueSuppliers = new Set(items.map((i) => i.supplier_name));
        if (uniqueSuppliers.size > 1) {
            const { data: existing } = await supabase
                .from('anomaly_logs')
                .select('id')
                .eq('rule_type', 'DUPLICATE_PO')
                .eq('field_name', poNumber)
                .eq('status', 'PENDING')
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('anomaly_logs').insert({
                    rule_type: 'DUPLICATE_PO',
                    severity: 'INFO',
                    source_table: 'order_lines',
                    source_id: items[0]!.id,
                    field_name: poNumber,
                    message: `PO ${poNumber}: 동일 PO번호가 다른 업체(${Array.from(uniqueSuppliers).join(', ')})에서 사용됨`,
                    status: 'PENDING',
                    created_by: user.id,
                });
                detected++;
            }
        }
    }

    // 3. 재고 부족 감지 (전사지)
    const { data: papers } = await supabase
        .from('transfer_papers')
        .select('id, roll_number, fg_stock, film_stock, min_threshold_fg, min_threshold_film')
        .is('deleted_at', null);

    for (const paper of (papers || []) as unknown as Array<{
        id: string;
        roll_number: string;
        fg_stock: number;
        film_stock: number;
        min_threshold_fg: number;
        min_threshold_film: number;
    }>) {
        if (
            paper.fg_stock <= paper.min_threshold_fg ||
            paper.film_stock <= paper.min_threshold_film
        ) {
            const { data: existing } = await supabase
                .from('anomaly_logs')
                .select('id')
                .eq('source_table', 'transfer_papers')
                .eq('source_id', paper.id)
                .eq('rule_type', 'STOCK_SHORTAGE')
                .eq('status', 'PENDING')
                .limit(1);

            if (!existing || existing.length === 0) {
                const shortages: string[] = [];
                if (paper.fg_stock <= paper.min_threshold_fg)
                    shortages.push(`FG: ${paper.fg_stock}/${paper.min_threshold_fg}`);
                if (paper.film_stock <= paper.min_threshold_film)
                    shortages.push(`Film: ${paper.film_stock}/${paper.min_threshold_film}`);

                await supabase.from('anomaly_logs').insert({
                    rule_type: 'STOCK_SHORTAGE',
                    severity: 'WARNING',
                    source_table: 'transfer_papers',
                    source_id: paper.id,
                    field_name: 'stock',
                    message: `전사지 ${paper.roll_number}: 재고 부족 (${shortages.join(', ')})`,
                    status: 'PENDING',
                    created_by: user.id,
                });
                detected++;
            }
        }
    }

    revalidatePath('/anomaly');
    return { success: true, data: { detected } };
}

/** 이상 데이터 담당자 배정 */
export async function assignAnomaly(
    id: string,
    assignedTo: string,
): Promise<ActionResult<AnomalyLog>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('anomaly_logs')
        .update({ assigned_to: assignedTo })
        .eq('id', id)
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/anomaly');
    return { success: true, data: data as unknown as AnomalyLog };
}
