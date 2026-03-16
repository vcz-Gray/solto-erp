'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type {
    ActionResult,
    TransferPaper,
    TransferOrder,
    TransferFilters,
    TransferOrderFilters,
    TransferOrderStatus,
} from '@solto/shared';

export async function getTransferPapers(filters?: TransferFilters): Promise<TransferPaper[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('transfer_papers')
        .select('*, products(canonical_name), colors(canonical_name), transfer_groups(group_name)')
        .is('deleted_at', null)
        .order('updated_at', { ascending: false });

    if (filters?.is_core_color) query = query.eq('is_core_color', true);
    if (filters?.group_id) query = query.eq('group_id', filters.group_id);
    if (filters?.search) {
        query = query.or(`roll_number.ilike.%${filters.search}%,p_code.ilike.%${filters.search}%`);
    }

    const { data } = await query;
    let results = data || [];
    if (filters?.low_stock) {
        results = results.filter(
            (r) =>
                r.fg_stock <= (r.min_threshold_fg || 0) ||
                r.film_stock <= (r.min_threshold_film || 0),
        );
    }
    return results as TransferPaper[];
}

export async function getCorePapers() {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('transfer_papers')
        .select('*, products(canonical_name), colors(canonical_name)')
        .eq('is_core_color', true)
        .is('deleted_at', null)
        .order('roll_number');
    return data || [];
}

export async function getTransferOrders(filters?: TransferOrderFilters) {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('transfer_orders')
        .select('*, products(canonical_name), colors(canonical_name), transfer_papers(roll_number)')
        .is('deleted_at', null)
        .order('ordered_at', { ascending: false });

    if (filters?.order_status) query = query.eq('order_status', filters.order_status);
    if (filters?.from_date) query = query.gte('ordered_at', filters.from_date);
    if (filters?.to_date) query = query.lte('ordered_at', filters.to_date);

    const { data } = await query;
    return data || [];
}

export async function updateOrderStatus(
    id: string,
    status: TransferOrderStatus,
): Promise<ActionResult<TransferOrder>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const updateData: Record<string, unknown> = { order_status: status, updated_by: user.id };
    if (status === 'COMPLETED') updateData.completed_at = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
        .from('transfer_orders')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    // 완료 시 재고 증가
    if (status === 'COMPLETED' && data) {
        if (data.transfer_paper_id) {
            const { data: paper } = await supabase
                .from('transfer_papers')
                .select('fg_stock')
                .eq('id', data.transfer_paper_id)
                .single();
            if (paper) {
                await supabase
                    .from('transfer_papers')
                    .update({ fg_stock: (paper.fg_stock as number) + data.quantity })
                    .eq('id', data.transfer_paper_id);
            }
        }
    }

    revalidatePath('/transfer/orders');
    return { success: true, data: data as TransferOrder };
}

export async function getTransferShipments() {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('transfer_shipments')
        .select('*, factories(name)')
        .is('deleted_at', null)
        .order('shipment_date', { ascending: false });
    return data || [];
}

/** 전사지 발주 생성 */
export async function createTransferOrder(input: {
    transfer_paper_id?: string;
    product_id?: string;
    color_id?: string;
    p_code?: string;
    quantity: number;
    plate_count?: number;
    separation_count?: number;
    expected_completion_date?: string;
    notes?: string;
}): Promise<ActionResult<TransferOrder>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 발주번호 자동 채번
    const yy = String(new Date().getFullYear()).slice(-2);
    const mm = String(new Date().getMonth() + 1).padStart(2, '0');
    const pattern = `TO-${yy}${mm}%`;
    const { data: lastOrder } = await supabase
        .from('transfer_orders')
        .select('order_number')
        .like('order_number', pattern)
        .order('order_number', { ascending: false })
        .limit(1);

    let seq = 1;
    if (lastOrder && lastOrder.length > 0 && lastOrder[0]) {
        const numPart = lastOrder[0].order_number.replace(`TO-${yy}${mm}`, '');
        seq = (parseInt(numPart, 10) || 0) + 1;
    }
    const orderNumber = `TO-${yy}${mm}${String(seq).padStart(4, '0')}`;

    const { data, error } = await supabase
        .from('transfer_orders')
        .insert({
            order_number: orderNumber,
            transfer_paper_id: input.transfer_paper_id || null,
            product_id: input.product_id || null,
            color_id: input.color_id || null,
            p_code: input.p_code || null,
            quantity: input.quantity,
            plate_count: input.plate_count || null,
            separation_count: input.separation_count || null,
            order_status: 'ORDERED',
            ordered_at: new Date().toISOString().split('T')[0],
            expected_completion_date: input.expected_completion_date || null,
            notes: input.notes || null,
            created_by: user.id,
            updated_by: user.id,
        })
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/transfer/orders');
    return { success: true, data: data as TransferOrder };
}

/** 전사지 출고 생성 */
export async function createTransferShipment(input: {
    destination_factory_id?: string;
    destination_type: 'EXPORT' | 'DOMESTIC';
    shipment_date: string;
    ship_method?: string;
    lines: Array<{ transfer_paper_id: string; quantity: number; stock_type: 'FG' | 'FILM' }>;
    notes?: string;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 출고번호 자동 채번
    const yy = String(new Date().getFullYear()).slice(-2);
    const mm = String(new Date().getMonth() + 1).padStart(2, '0');
    const prefix = input.destination_type === 'DOMESTIC' ? 'TS-D' : 'TS-E';
    const pattern = `${prefix}-${yy}${mm}%`;
    const { data: lastShip } = await supabase
        .from('transfer_shipments')
        .select('shipment_number')
        .like('shipment_number', pattern)
        .order('shipment_number', { ascending: false })
        .limit(1);

    let seq = 1;
    if (lastShip && lastShip.length > 0 && lastShip[0]) {
        const numPart = lastShip[0].shipment_number.replace(`${prefix}-${yy}${mm}`, '');
        seq = (parseInt(numPart, 10) || 0) + 1;
    }
    const shipmentNumber = `${prefix}-${yy}${mm}${String(seq).padStart(4, '0')}`;

    const totalRolls = input.lines.length;
    const totalQty = input.lines.reduce((s, l) => s + l.quantity, 0);

    const { data: shipment, error: shipErr } = await supabase
        .from('transfer_shipments')
        .insert({
            shipment_number: shipmentNumber,
            destination_factory_id: input.destination_factory_id || null,
            destination_type: input.destination_type,
            shipment_date: input.shipment_date,
            ship_method: input.ship_method || null,
            total_rolls: totalRolls,
            total_quantity: totalQty,
            document_type:
                input.destination_type === 'DOMESTIC' ? 'TRANSACTION_STATEMENT' : 'INVOICE',
            status: 'CONFIRMED',
            confirmed_by: user.id,
            confirmed_at: new Date().toISOString(),
            notes: input.notes || null,
            created_by: user.id,
            updated_by: user.id,
        })
        .select('id')
        .single();

    if (shipErr || !shipment)
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: shipErr?.message || '생성 실패',
        };

    // 출고 라인 생성 + 재고 차감
    for (const line of input.lines) {
        await supabase.from('transfer_shipment_lines').insert({
            transfer_shipment_id: shipment.id,
            transfer_paper_id: line.transfer_paper_id,
            quantity: line.quantity,
            stock_type: line.stock_type,
        });

        // 재고 차감
        const stockField = line.stock_type === 'FG' ? 'fg_stock' : 'film_stock';
        const { data: paper } = await supabase
            .from('transfer_papers')
            .select(stockField)
            .eq('id', line.transfer_paper_id)
            .single();
        if (paper) {
            const currentStock = (paper as Record<string, number>)[stockField] || 0;
            await supabase
                .from('transfer_papers')
                .update({ [stockField]: Math.max(0, currentStock - line.quantity) })
                .eq('id', line.transfer_paper_id);
        }
    }

    revalidatePath('/transfer');
    return { success: true, data: undefined };
}

/** 전사지 재고 부족 알림 조회 */
export async function getLowStockTransferPapers() {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('transfer_papers')
        .select('*, products(canonical_name), colors(canonical_name)')
        .is('deleted_at', null);

    const all = data || [];
    return all.filter(
        (p) =>
            p.fg_stock <= (p.min_threshold_fg ?? 0) || p.film_stock <= (p.min_threshold_film ?? 0),
    );
}

/** M: 전사지 재고 입고 처리 */
export async function receiveTransferStock(input: {
    transfer_paper_id: string;
    stock_type: 'FG' | 'FILM';
    quantity: number;
    order_id?: string;
    notes?: string;
}): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const stockField = input.stock_type === 'FG' ? 'fg_stock' : 'film_stock';
    const { data: paper } = await supabase
        .from('transfer_papers')
        .select(stockField)
        .eq('id', input.transfer_paper_id)
        .single();

    if (!paper) return { success: false, error: '전사지 없음' };

    const currentStock = (paper as Record<string, number>)[stockField] || 0;
    const { error } = await supabase
        .from('transfer_papers')
        .update({ [stockField]: currentStock + input.quantity })
        .eq('id', input.transfer_paper_id);

    if (error) return { success: false, error: error.message };

    // 입고 이력 기록
    await supabase.from('transfer_stock_transactions').insert({
        transfer_paper_id: input.transfer_paper_id,
        transaction_type: 'IN',
        stock_type: input.stock_type,
        quantity: input.quantity,
        order_id: input.order_id || null,
        notes: input.notes || null,
        transacted_by: user.id,
    });

    revalidatePath('/transfer');
    return { success: true };
}

/** SPEC-07 Task 5.2: PSD 추출 결과 전사지 레코드에 자동 반영 */
export async function applyPsdExtractionToTransfer(input: {
    transfer_paper_id: string;
    separation_count: number;
    plate_count: number;
    color_count: number;
    metadata?: Record<string, unknown>;
}): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { error } = await supabase
        .from('transfer_papers')
        .update({
            separation_count: input.separation_count,
            plate_count: input.plate_count,
            color_count: input.color_count,
            psd_metadata: input.metadata || null,
            updated_by: user.id,
        })
        .eq('id', input.transfer_paper_id);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/transfer');
    return { success: true, data: undefined };
}

/** M: 전사지 재고 현황 요약 */
export async function getTransferStockSummary(): Promise<{
    totalPapers: number;
    totalFgStock: number;
    totalFilmStock: number;
    lowStockCount: number;
    coreColorCount: number;
}> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('transfer_papers')
        .select('fg_stock, film_stock, min_threshold_fg, min_threshold_film, is_core_color')
        .is('deleted_at', null);

    const papers = data || [];

    return {
        totalPapers: papers.length,
        totalFgStock: papers.reduce((s, p) => s + (p.fg_stock || 0), 0),
        totalFilmStock: papers.reduce((s, p) => s + (p.film_stock || 0), 0),
        lowStockCount: papers.filter(
            (p) =>
                p.fg_stock <= (p.min_threshold_fg || 0) ||
                p.film_stock <= (p.min_threshold_film || 0),
        ).length,
        coreColorCount: papers.filter((p) => p.is_core_color).length,
    };
}

// --- PSD 추출 엑셀 (요구사항 20) ---

import type {
    PSDExportData,
    TransferQuantityItem,
    VNStockImportResult,
    WeeklyTransferPreview,
} from '@solto/shared';

export async function exportPSDResults(
    transferPaperIds: string[],
): Promise<ActionResult<PSDExportData[]>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('transfer_papers')
        .select(
            'id, roll_number, item_name, color_name, plate_count, separation_count, psd_parsed_data',
        )
        .in('id', transferPaperIds);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const result: PSDExportData[] = (data || []).map((d) => ({
        transfer_paper_id: d.id,
        roll_number: d.roll_number,
        product_name: d.item_name || null,
        color_name: d.color_name || null,
        plate_count: d.plate_count || null,
        separation_count: d.separation_count || null,
        psd_parsed_data: d.psd_parsed_data as Record<string, unknown> | null,
        extracted_at: null,
    }));

    return { success: true, data: result };
}

// --- 전사지 수량 정리 (요구사항 25) ---

export async function getTransferQuantityByType(
    planType: string,
): Promise<ActionResult<TransferQuantityItem[]>> {
    const supabase = await createServerSupabaseClient();

    const { data: papers, error } = await supabase
        .from('transfer_papers')
        .select(
            'id, roll_number, item_name, color_name, fg_stock, film_stock, product_id, color_id',
        )
        .is('deleted_at', null);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    // Get order lines matching plan type
    let olQuery = supabase
        .from('order_lines')
        .select('product_id, color_id, open_quantity')
        .is('deleted_at', null)
        .gt('open_quantity', 0);

    if (planType !== 'ALL') olQuery = olQuery.eq('plan_stage', planType);

    const { data: orderLines } = await olQuery;

    // Aggregate needed qty by product+color
    const neededMap = new Map<string, number>();
    for (const ol of orderLines || []) {
        if (!ol.product_id) continue;
        const key = `${ol.product_id}_${ol.color_id || ''}`;
        neededMap.set(key, (neededMap.get(key) || 0) + (ol.open_quantity || 0));
    }

    const result: TransferQuantityItem[] = (papers || []).map((p) => {
        const key = `${p.product_id || ''}_${p.color_id || ''}`;
        const needed = neededMap.get(key) || 0;
        const current = (p.fg_stock || 0) + (p.film_stock || 0);
        return {
            transfer_paper_id: p.id,
            roll_number: p.roll_number,
            product_name: p.item_name || '-',
            color_name: p.color_name || null,
            needed_qty: needed,
            current_stock: current,
            shortage: Math.max(0, needed - current),
            order_line_ids: [],
        };
    });

    result.sort((a, b) => b.shortage - a.shortage);
    return { success: true, data: result };
}

// --- 베트남 재고 입력 (요구사항 26) ---

export async function importVNStock(
    data: { transfer_paper_id: string; fg_stock?: number; film_stock?: number }[],
): Promise<ActionResult<{ updated: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let updated = 0;
    for (const item of data) {
        const updateData: Record<string, number> = {};
        if (item.fg_stock !== undefined) updateData.fg_stock = item.fg_stock;
        if (item.film_stock !== undefined) updateData.film_stock = item.film_stock;
        if (Object.keys(updateData).length === 0) continue;

        const { error } = await supabase
            .from('transfer_papers')
            .update(updateData)
            .eq('id', item.transfer_paper_id);
        if (!error) updated++;
    }

    revalidatePath('/transfer');
    return { success: true, data: { updated } };
}

// --- 위클리→전사지 자동 입력 (요구사항 27) ---

export async function importWeeklyToTransfer(filters: {
    date_from: string;
    plan_type?: string;
}): Promise<ActionResult<WeeklyTransferPreview[]>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select('id, po_number, product_id, color_id, quantity, open_quantity')
        .is('deleted_at', null)
        .gte('created_at', filters.date_from);

    if (filters.plan_type) query = query.eq('plan_stage', filters.plan_type);

    const { data: orderLines, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!orderLines || orderLines.length === 0) return { success: true, data: [] };

    // Match with transfer papers
    const productIds = [
        ...new Set(orderLines.map((l) => l.product_id).filter((x): x is string => Boolean(x))),
    ];
    const colorIds = [
        ...new Set(orderLines.map((l) => l.color_id).filter((x): x is string => Boolean(x))),
    ];

    const { data: papers } = await supabase
        .from('transfer_papers')
        .select('id, roll_number, product_id, color_id, item_name, color_name')
        .in('product_id', productIds.length > 0 ? productIds : ['__none__']);

    const paperMap = new Map<
        string,
        { id: string; roll_number: string; item_name: string; color_name: string | null }
    >();
    for (const p of papers || []) {
        const key = `${p.product_id}_${p.color_id || ''}`;
        paperMap.set(key, {
            id: p.id,
            roll_number: p.roll_number,
            item_name: p.item_name || '-',
            color_name: p.color_name,
        });
    }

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

    const result: WeeklyTransferPreview[] = orderLines.map((ol) => {
        const key = `${ol.product_id || ''}_${ol.color_id || ''}`;
        const paper = paperMap.get(key);
        return {
            order_line_id: ol.id,
            po_number: ol.po_number,
            transfer_paper_id: paper?.id || null,
            roll_number: paper?.roll_number || null,
            product_name: paper?.item_name || productMap.get(ol.product_id || '') || '-',
            color_name: paper?.color_name || colorMap.get(ol.color_id || '') || null,
            quantity: ol.open_quantity || ol.quantity,
            matched: !!paper,
        };
    });

    return { success: true, data: result };
}

// --- 전사지 수량 확정 (요구사항 25) ---

export async function confirmTransferQuantity(
    items: { transfer_paper_id: string; fg_stock: number; film_stock: number }[],
): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    for (const item of items) {
        await supabase
            .from('transfer_papers')
            .update({ fg_stock: item.fg_stock, film_stock: item.film_stock })
            .eq('id', item.transfer_paper_id);
    }

    revalidatePath('/transfer/quantity-organize');
    return { success: true, data: undefined };
}

// --- 베트남 재고 엑셀 업로드 (요구사항 26) ---

export async function importVNStockFromExcel(
    rows: { roll_number: string; fg_stock?: number; film_stock?: number }[],
): Promise<ActionResult<{ updated: number; notFound: string[] }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let updated = 0;
    const notFound: string[] = [];

    for (const row of rows) {
        const { data: paper } = await supabase
            .from('transfer_papers')
            .select('id')
            .eq('roll_number', row.roll_number)
            .single();

        if (!paper) {
            notFound.push(row.roll_number);
            continue;
        }

        const updateData: Record<string, number> = {};
        if (row.fg_stock !== undefined) updateData.fg_stock = row.fg_stock;
        if (row.film_stock !== undefined) updateData.film_stock = row.film_stock;

        const { error } = await supabase
            .from('transfer_papers')
            .update(updateData)
            .eq('id', paper.id);
        if (!error) updated++;
    }

    revalidatePath('/transfer/vn-stock');
    return { success: true, data: { updated, notFound } };
}

// --- 베트남 재고 입력 이력 (요구사항 26) ---

export async function getVNStockHistory(filters?: {
    date_from?: string;
    date_to?: string;
}): Promise<
    ActionResult<
        Array<{
            id: string;
            roll_number: string;
            fg_stock: number;
            film_stock: number;
            updated_at: string;
        }>
    >
> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('transfer_papers')
        .select('id, roll_number, fg_stock, film_stock, updated_at')
        .is('deleted_at', null)
        .order('updated_at', { ascending: false })
        .limit(200);

    if (filters?.date_from) query = query.gte('updated_at', filters.date_from);
    if (filters?.date_to) query = query.lte('updated_at', filters.date_to);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return {
        success: true,
        data: (data || []) as Array<{
            id: string;
            roll_number: string;
            fg_stock: number;
            film_stock: number;
            updated_at: string;
        }>,
    };
}

// --- 위클리→전사지 확정 (요구사항 27) ---

export async function confirmWeeklyToTransfer(
    items: { order_line_id: string; transfer_paper_id: string; quantity: number }[],
): Promise<ActionResult<{ updated: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let updated = 0;
    for (const item of items) {
        // Create or update transfer_order
        const { error } = await supabase.from('transfer_orders').insert({
            transfer_paper_id: item.transfer_paper_id,
            order_number: `WK-${item.order_line_id.slice(0, 8)}`,
            quantity: item.quantity,
            order_status: 'PENDING',
            created_by: user.id,
        });
        if (!error) updated++;
    }

    revalidatePath('/transfer/weekly-import');
    return { success: true, data: { updated } };
}
