'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type {
    ActionResult,
    SampleInventory,
    InventoryTransaction,
    TransactionType,
} from '@solto/shared';

export async function getSampleInventory(filters?: {
    season_id?: string;
    factory_id?: string;
    search?: string;
}): Promise<SampleInventory[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('sample_inventory')
        .select(
            '*, products(canonical_name), colors(canonical_name), factories(name), seasons(code)',
        )
        .order('updated_at', { ascending: false });

    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.factory_id) query = query.eq('factory_id', filters.factory_id);

    const { data } = await query;
    return (data || []) as SampleInventory[];
}

export async function getInventoryTransactions(inventoryId: string) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('inventory_transactions')
        .select('*')
        .eq('sample_inventory_id', inventoryId)
        .order('transacted_at', { ascending: false });
    return data || [];
}

export async function createInventoryTransaction(input: {
    sample_inventory_id: string;
    transaction_type: TransactionType;
    qty_meters: number;
    notes?: string;
    from_season_id?: string;
    to_season_id?: string;
}): Promise<ActionResult<InventoryTransaction>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data, error } = await supabase
        .from('inventory_transactions')
        .insert({ ...input, transacted_by: user.id })
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    // 재고 수량 직접 업데이트
    const sign = input.transaction_type === 'IN' || input.transaction_type === 'CARRYOVER' ? 1 : -1;
    const { data: current } = await supabase
        .from('sample_inventory')
        .select('qty_meters')
        .eq('id', input.sample_inventory_id)
        .single();
    if (current) {
        await supabase
            .from('sample_inventory')
            .update({ qty_meters: (current.qty_meters as number) + sign * input.qty_meters })
            .eq('id', input.sample_inventory_id);
    }

    revalidatePath('/inventory');
    return { success: true, data: data as InventoryTransaction };
}

/** 시즌 이월 처리 */
export async function carryoverInventory(
    fromSeasonId: string,
    toSeasonId: string,
): Promise<ActionResult<{ carried: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: items } = await supabase
        .from('sample_inventory')
        .select('*')
        .eq('season_id', fromSeasonId)
        .gt('qty_meters', 0);

    let carried = 0;
    for (const item of items || []) {
        // 이월 대상 시즌에 동일 제품/칼라/공장 재고가 있는지 확인
        const { data: existing } = await supabase
            .from('sample_inventory')
            .select('id, qty_meters')
            .eq('season_id', toSeasonId)
            .eq('product_id', item.product_id!)
            .eq('color_id', item.color_id!)
            .eq('factory_id', item.factory_id!)
            .single();

        if (existing) {
            // 기존 재고에 합산
            await supabase
                .from('sample_inventory')
                .update({ qty_meters: (existing.qty_meters as number) + item.qty_meters })
                .eq('id', existing.id);
        } else {
            // 새 재고 생성
            await supabase.from('sample_inventory').insert({
                product_id: item.product_id,
                color_id: item.color_id,
                factory_id: item.factory_id,
                season_id: toSeasonId,
                qty_meters: item.qty_meters,
                min_threshold_meters: item.min_threshold_meters,
            });
        }

        // 이월 트랜잭션 기록 (출고)
        await supabase.from('inventory_transactions').insert({
            sample_inventory_id: item.id,
            transaction_type: 'CARRYOVER',
            qty_meters: item.qty_meters,
            from_season_id: fromSeasonId,
            to_season_id: toSeasonId,
            transacted_by: user.id,
            notes: `시즌 이월: ${fromSeasonId} → ${toSeasonId}`,
        });

        carried++;
    }

    revalidatePath('/inventory');
    return { success: true, data: { carried } };
}

/** 재고 부족 알림 조회 */
export async function getLowStockAlerts(): Promise<
    Array<{
        id: string;
        productName: string;
        colorName: string;
        factoryName: string;
        seasonCode: string;
        currentQty: number;
        threshold: number;
        deficit: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('sample_inventory')
        .select(
            '*, products(canonical_name), colors(canonical_name), factories(name), seasons(code)',
        );

    const items = (data || []).filter((i) => i.qty_meters < (i.min_threshold_meters || 0));

    return items
        .map((i) => ({
            id: i.id,
            productName: i.products?.canonical_name || '-',
            colorName: i.colors?.canonical_name || '-',
            factoryName: i.factories?.name || '-',
            seasonCode: i.seasons?.code || '-',
            currentQty: i.qty_meters,
            threshold: i.min_threshold_meters || 0,
            deficit: (i.min_threshold_meters || 0) - i.qty_meters,
        }))
        .sort((a, b) => b.deficit - a.deficit);
}

// --- 용도별 m 수 체크 (요구사항 18) ---

type UsageSummary = {
    usage_type: string;
    color_name: string;
    total_used: number;
    remaining: number;
    season_code: string | null;
};

export async function trackSampleUsage(data: {
    sample_inventory_id: string;
    usage_type: string;
    usage_meters: number;
}): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // Check stock
    const { data: inv } = await supabase
        .from('sample_inventory')
        .select('qty_meters')
        .eq('id', data.sample_inventory_id)
        .single();

    if (!inv) return { success: false, error: 'NOT_FOUND', message: '재고를 찾을 수 없습니다' };
    if ((inv.qty_meters as number) < data.usage_meters) {
        return { success: false, error: 'VALIDATION_ERROR', message: '재고가 부족합니다' };
    }

    await supabase.from('inventory_transactions').insert({
        sample_inventory_id: data.sample_inventory_id,
        transaction_type: 'OUT',
        qty_meters: data.usage_meters,
        notes: `용도: ${data.usage_type}`,
        transacted_by: user.id,
    });

    await supabase
        .from('sample_inventory')
        .update({ qty_meters: (inv.qty_meters as number) - data.usage_meters })
        .eq('id', data.sample_inventory_id);

    revalidatePath('/inventory');
    return { success: true, data: undefined };
}

export async function getSampleUsageSummary(filters?: {
    usage_type?: string;
    season_id?: string;
}): Promise<ActionResult<UsageSummary[]>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('inventory_transactions')
        .select(
            'sample_inventory_id, qty_meters, notes, sample_inventory(qty_meters, color_id, season_id, colors(canonical_name), seasons(code))',
        )
        .eq('transaction_type', 'OUT');

    if (filters?.usage_type) query = query.ilike('notes', `%${filters.usage_type}%`);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const grouped = new Map<string, UsageSummary>();
    for (const row of data || []) {
        const inv = row.sample_inventory as {
            qty_meters: number;
            colors: { canonical_name: string } | null;
            seasons: { code: string } | null;
        } | null;
        const colorName = inv?.colors?.canonical_name || '-';
        const usageType = ((row.notes as string) || '').replace('용도: ', '') || '기타';
        const key = `${usageType}_${colorName}`;

        const existing = grouped.get(key);
        if (existing) {
            existing.total_used += row.qty_meters as number;
        } else {
            grouped.set(key, {
                usage_type: usageType,
                color_name: colorName,
                total_used: row.qty_meters as number,
                remaining: inv?.qty_meters || 0,
                season_code: inv?.seasons?.code || null,
            });
        }
    }

    return { success: true, data: [...grouped.values()] };
}
