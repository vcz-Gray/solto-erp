'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult, AnomalyFilters, AnomalyLog } from '@solto/shared';

export async function getAnomalyLogs(filters?: AnomalyFilters) {
    const supabase = await createServerSupabaseClient();
    let query = supabase.from('anomaly_logs').select('*').order('created_at', { ascending: false });

    if (filters?.rule_type) query = query.eq('rule_type', filters.rule_type);
    if (filters?.severity) query = query.eq('severity', filters.severity);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.assigned_to) query = query.eq('assigned_to', filters.assigned_to);
    if (filters?.from_date) query = query.gte('created_at', filters.from_date);
    if (filters?.to_date) query = query.lte('created_at', filters.to_date);

    const { data } = await query;
    return data || [];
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
    return { success: true, data: data as AnomalyLog };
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
    const { data: _qtyAnomalies } = await supabase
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

    const lines = allLines || [];

    for (const line of lines) {
        // 수량 이상: 출고 > 수주
        if ((line.shipped_quantity || 0) > line.quantity && line.quantity > 0) {
            const deviation =
                (((line.shipped_quantity || 0) - line.quantity) / line.quantity) * 100;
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
    for (const p of poData || []) {
        const key = p.po_number || '';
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
                .eq('field_name', poNumber || '')
                .eq('status', 'PENDING')
                .limit(1);

            if (!existing || existing.length === 0) {
                await supabase.from('anomaly_logs').insert({
                    rule_type: 'DUPLICATE_PO',
                    severity: 'INFO',
                    source_table: 'order_lines',
                    source_id: items[0]!.id,
                    field_name: poNumber || '',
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

    for (const paper of papers || []) {
        if (
            paper.fg_stock <= (paper.min_threshold_fg || 0) ||
            paper.film_stock <= (paper.min_threshold_film || 0)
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
                if (paper.fg_stock <= (paper.min_threshold_fg || 0))
                    shortages.push(`FG: ${paper.fg_stock}/${paper.min_threshold_fg}`);
                if (paper.film_stock <= (paper.min_threshold_film || 0))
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
    return { success: true, data: data as AnomalyLog };
}

// --- 재고 초과 분석 (요구사항 1) ---

import type { StockExcessItem, StockExcessFilters } from '@solto/shared';

/** PO 단위 재고 초과 분석 */
export async function analyzeStockExcess(poId: string): Promise<ActionResult<StockExcessItem[]>> {
    const supabase = await createServerSupabaseClient();
    const { data: lines, error } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, product_id, color_id, supplier_name, factory_id, season_id',
        )
        .eq('purchase_order_id', poId)
        .is('deleted_at', null);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!lines || lines.length === 0) return { success: true, data: [] };

    const productIds = [...new Set(lines.map((l) => l.product_id).filter((x): x is string => Boolean(x)))];
    const { data: inventory } = await supabase
        .from('sample_inventory')
        .select('product_id, color_id, qty_meters')
        .in('product_id', productIds.length > 0 ? productIds : ['__none__']);

    const invMap = new Map<string, number>();
    for (const inv of inventory || []) {
        const key = `${inv.product_id}_${inv.color_id || ''}`;
        invMap.set(key, (invMap.get(key) || 0) + (inv.qty_meters || 0));
    }

    // 시즌/공장 이름 조회
    const seasonIds = [...new Set(lines.map((l) => l.season_id).filter((x): x is string => Boolean(x)))];
    const factoryIds = [...new Set(lines.map((l) => l.factory_id).filter((x): x is string => Boolean(x)))];
    const { data: seasons } = await supabase
        .from('seasons')
        .select('id, code')
        .in('id', seasonIds.length > 0 ? seasonIds : ['__none__']);
    const { data: factories } = await supabase
        .from('factories')
        .select('id, name')
        .in('id', factoryIds.length > 0 ? factoryIds : ['__none__']);
    const seasonMap = new Map((seasons || []).map((s) => [s.id, s.code]));
    const factoryMap = new Map((factories || []).map((f) => [f.id, f.name]));

    // 제품/칼라 이름 조회
    const colorIds = [...new Set(lines.map((l) => l.color_id).filter((x): x is string => Boolean(x)))];
    const { data: products } = await supabase
        .from('products')
        .select('id, canonical_name')
        .in('id', productIds.length > 0 ? productIds : ['__none__']);
    const { data: colors } = await supabase
        .from('colors')
        .select('id, canonical_name')
        .in('id', colorIds.length > 0 ? colorIds : ['__none__']);
    const productMap = new Map((products || []).map((p) => [p.id, p.canonical_name]));
    const colorMap = new Map((colors || []).map((c) => [c.id, c.canonical_name]));

    const result: StockExcessItem[] = lines.map((line) => {
        const key = `${line.product_id}_${line.color_id || ''}`;
        const stock = invMap.get(key);
        if (stock === undefined) {
            return {
                order_line_id: line.id,
                po_number: line.po_number,
                product_name: productMap.get(line.product_id || '') || line.supplier_name || '-',
                color_name: colorMap.get(line.color_id || '') || null,
                order_quantity: line.quantity,
                current_stock: 0,
                excess_quantity: 0,
                excess_ratio: 0,
                status: 'NO_INVENTORY' as const,
                factory_name: factoryMap.get(line.factory_id || '') || null,
                season_code: seasonMap.get(line.season_id || '') || null,
            };
        }
        const excess = stock - line.quantity;
        const ratio = line.quantity > 0 ? (excess / line.quantity) * 100 : 0;
        return {
            order_line_id: line.id,
            po_number: line.po_number,
            product_name: productMap.get(line.product_id || '') || line.supplier_name || '-',
            color_name: colorMap.get(line.color_id || '') || null,
            order_quantity: line.quantity,
            current_stock: stock,
            excess_quantity: excess,
            excess_ratio: Math.round(ratio * 100) / 100,
            status:
                excess > 0
                    ? ('EXCESS' as const)
                    : excess < 0
                      ? ('SHORTAGE' as const)
                      : ('BALANCED' as const),
            factory_name: factoryMap.get(line.factory_id || '') || null,
            season_code: seasonMap.get(line.season_id || '') || null,
        };
    });

    return { success: true, data: result };
}

/** 전체 재고 초과 리포트 */
export async function getStockExcessReport(
    filters?: StockExcessFilters,
): Promise<ActionResult<StockExcessItem[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, product_id, color_id, supplier_name, factory_id, season_id',
        )
        .is('deleted_at', null)
        .gt('quantity', 0);

    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.factory_id) query = query.eq('factory_id', filters.factory_id);

    const { data: lines, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!lines || lines.length === 0) return { success: true, data: [] };

    const productIds = [...new Set(lines.map((l) => l.product_id).filter((x): x is string => Boolean(x)))];
    const { data: inventory } = await supabase
        .from('sample_inventory')
        .select('product_id, color_id, qty_meters')
        .in('product_id', productIds.length > 0 ? productIds : ['__none__']);

    const invMap = new Map<string, number>();
    for (const inv of inventory || []) {
        const key = `${inv.product_id}_${inv.color_id || ''}`;
        invMap.set(key, (invMap.get(key) || 0) + (inv.qty_meters || 0));
    }

    const seasonIds = [...new Set(lines.map((l) => l.season_id).filter((x): x is string => Boolean(x)))];
    const factoryIds = [...new Set(lines.map((l) => l.factory_id).filter((x): x is string => Boolean(x)))];
    const colorIds = [...new Set(lines.map((l) => l.color_id).filter((x): x is string => Boolean(x)))];
    const { data: seasons } = await supabase
        .from('seasons')
        .select('id, code')
        .in('id', seasonIds.length > 0 ? seasonIds : ['__none__']);
    const { data: factories } = await supabase
        .from('factories')
        .select('id, name')
        .in('id', factoryIds.length > 0 ? factoryIds : ['__none__']);
    const { data: products } = await supabase
        .from('products')
        .select('id, canonical_name')
        .in('id', productIds.length > 0 ? productIds : ['__none__']);
    const { data: colors } = await supabase
        .from('colors')
        .select('id, canonical_name')
        .in('id', colorIds.length > 0 ? colorIds : ['__none__']);
    const seasonMap = new Map((seasons || []).map((s) => [s.id, s.code]));
    const factoryMap = new Map((factories || []).map((f) => [f.id, f.name]));
    const productMap = new Map((products || []).map((p) => [p.id, p.canonical_name]));
    const colorMap = new Map((colors || []).map((c) => [c.id, c.canonical_name]));

    let result: StockExcessItem[] = lines.map((line) => {
        const key = `${line.product_id}_${line.color_id || ''}`;
        const stock = invMap.get(key);
        if (stock === undefined) {
            return {
                order_line_id: line.id,
                po_number: line.po_number,
                product_name: productMap.get(line.product_id || '') || '-',
                color_name: colorMap.get(line.color_id || '') || null,
                order_quantity: line.quantity,
                current_stock: 0,
                excess_quantity: 0,
                excess_ratio: 0,
                status: 'NO_INVENTORY' as const,
                factory_name: factoryMap.get(line.factory_id || '') || null,
                season_code: seasonMap.get(line.season_id || '') || null,
            };
        }
        const excess = stock - line.quantity;
        const ratio = line.quantity > 0 ? (excess / line.quantity) * 100 : 0;
        return {
            order_line_id: line.id,
            po_number: line.po_number,
            product_name: productMap.get(line.product_id || '') || '-',
            color_name: colorMap.get(line.color_id || '') || null,
            order_quantity: line.quantity,
            current_stock: stock,
            excess_quantity: excess,
            excess_ratio: Math.round(ratio * 100) / 100,
            status:
                excess > 0
                    ? ('EXCESS' as const)
                    : excess < 0
                      ? ('SHORTAGE' as const)
                      : ('BALANCED' as const),
            factory_name: factoryMap.get(line.factory_id || '') || null,
            season_code: seasonMap.get(line.season_id || '') || null,
        };
    });

    // 필터: 초과비율 범위
    if (filters?.min_excess_ratio !== undefined) {
        result = result.filter((r) => r.excess_ratio >= (filters.min_excess_ratio || 0));
    }
    if (filters?.max_excess_ratio !== undefined) {
        result = result.filter((r) => r.excess_ratio <= (filters.max_excess_ratio || Infinity));
    }

    result.sort((a, b) => b.excess_ratio - a.excess_ratio);
    return { success: true, data: result };
}
