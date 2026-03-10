'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { FactoryAllocation } from '@solto/shared';

export async function getAllocations(filters?: {
    factory_id?: string;
    status?: string;
}): Promise<FactoryAllocation[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('factory_allocations')
        .select('*, order_lines(internal_code, product_id, color_id), factories(name)')
        .order('created_at', { ascending: false });

    if (filters?.factory_id) query = query.eq('factory_id', filters.factory_id);
    if (filters?.status) query = query.eq('status', filters.status);

    const { data } = await query;
    return (data || []) as unknown as FactoryAllocation[];
}

export async function getUnallocatedOrders() {
    const supabase = await createServerSupabaseClient();
    const { data: allocated } = await supabase.from('factory_allocations').select('order_line_id');
    const allocatedIds = (allocated || []).map((a) => a.order_line_id);

    let query = supabase
        .from('order_lines')
        .select(
            'id, internal_code, product_id, color_id, quantity, products(canonical_name), colors(canonical_name)',
        )
        .order('created_at', { ascending: false })
        .limit(200);

    if (allocatedIds.length > 0) {
        query = query.not('id', 'in', `(${allocatedIds.join(',')})`);
    }

    const { data } = await query;
    return data || [];
}

/** I: 공장 배분 생성 */
export async function createAllocation(input: {
    order_line_id: string;
    factory_id: string;
    allocated_quantity: number;
    notes?: string;
}): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const { error } = await supabase.from('factory_allocations').insert({
        order_line_id: input.order_line_id,
        factory_id: input.factory_id,
        allocated_quantity: input.allocated_quantity,
        status: 'ALLOCATED',
        notes: input.notes || null,
        created_by: user.id,
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** I: 공장 배분 일괄 처리 */
export async function bulkAllocate(
    allocations: Array<{
        order_line_id: string;
        factory_id: string;
        allocated_quantity: number;
    }>,
): Promise<{ success: boolean; allocated: number; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, allocated: 0, error: '로그인 필요' };

    const rows = allocations.map((a) => ({
        ...a,
        status: 'ALLOCATED',
        created_by: user.id,
    }));

    const { error } = await supabase.from('factory_allocations').insert(rows);
    if (error) return { success: false, allocated: 0, error: error.message };
    return { success: true, allocated: rows.length };
}

/** I: 배분 상태 업데이트 */
export async function updateAllocationStatus(
    id: string,
    status: string,
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('factory_allocations').update({ status }).eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
}
