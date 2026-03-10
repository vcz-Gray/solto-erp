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
    let results = (data || []) as unknown as TransferPaper[];
    if (filters?.low_stock) {
        results = results.filter(
            (r) => r.fg_stock <= r.min_threshold_fg || r.film_stock <= r.min_threshold_film,
        );
    }
    return results;
}

export async function getCorePapers(): Promise<TransferPaper[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('transfer_papers')
        .select('*, products(canonical_name), colors(canonical_name)')
        .eq('is_core_color', true)
        .is('deleted_at', null)
        .order('roll_number');
    return (data || []) as unknown as TransferPaper[];
}

export async function getTransferOrders(filters?: TransferOrderFilters): Promise<TransferOrder[]> {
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
    return (data || []) as unknown as TransferOrder[];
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
        const order = data as unknown as TransferOrder;
        if (order.transfer_paper_id) {
            const { data: paper } = await supabase
                .from('transfer_papers')
                .select('fg_stock')
                .eq('id', order.transfer_paper_id)
                .single();
            if (paper) {
                await supabase
                    .from('transfer_papers')
                    .update({ fg_stock: (paper.fg_stock as number) + order.quantity })
                    .eq('id', order.transfer_paper_id);
            }
        }
    }

    revalidatePath('/transfer/orders');
    return { success: true, data: data as unknown as TransferOrder };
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
    return { success: true, data: data as unknown as TransferOrder };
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
export async function getLowStockTransferPapers(): Promise<TransferPaper[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('transfer_papers')
        .select('*, products(canonical_name), colors(canonical_name)')
        .is('deleted_at', null);

    const all = (data || []) as unknown as TransferPaper[];
    return all.filter(
        (p) => p.fg_stock <= p.min_threshold_fg || p.film_stock <= p.min_threshold_film,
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
    await (
        supabase.from('transfer_stock_transactions') as unknown as {
            insert: (v: Record<string, unknown>) => Promise<unknown>;
        }
    ).insert({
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

    const papers = (data || []) as unknown as Array<{
        fg_stock: number;
        film_stock: number;
        min_threshold_fg: number;
        min_threshold_film: number;
        is_core_color: boolean;
    }>;

    return {
        totalPapers: papers.length,
        totalFgStock: papers.reduce((s, p) => s + (p.fg_stock || 0), 0),
        totalFilmStock: papers.reduce((s, p) => s + (p.film_stock || 0), 0),
        lowStockCount: papers.filter(
            (p) => p.fg_stock <= p.min_threshold_fg || p.film_stock <= p.min_threshold_film,
        ).length,
        coreColorCount: papers.filter((p) => p.is_core_color).length,
    };
}
