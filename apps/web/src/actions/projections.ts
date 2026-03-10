'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Projection, ProjectionFilters } from '@solto/shared';

export async function getProjections(filters?: ProjectionFilters): Promise<Projection[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('projections')
        .select(
            '*, seasons(code), suppliers(short_name), products(canonical_name), colors(canonical_name)',
        )
        .is('deleted_at', null)
        .order('updated_at', { ascending: false });

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.supplier_id) query = query.eq('supplier_id', filters.supplier_id);
    if (filters?.product_id) query = query.eq('product_id', filters.product_id);
    if (filters?.projection_type) query = query.eq('projection_type', filters.projection_type);

    const { data } = await query;
    return (data || []) as unknown as Projection[];
}

export async function getProjectionComparison(brand: string, seasonId: string) {
    const supabase = await createServerSupabaseClient();

    // Projection 데이터
    const { data: projections } = await supabase
        .from('projections')
        .select('*, products(canonical_name), colors(canonical_name), suppliers(short_name)')
        .eq('brand', brand)
        .eq('season_id', seasonId)
        .is('deleted_at', null)
        .order('projection_type');

    // 실제 오더 데이터 (비교용)
    const { data: orders } = await supabase
        .from('order_lines')
        .select('product_id, color_id, quantity, shipped_quantity, open_quantity')
        .eq('brand', brand)
        .eq('season_id', seasonId)
        .is('deleted_at', null);

    const totalProjected = (projections || []).reduce(
        (s: number, p: Record<string, unknown>) => s + ((p.projected_quantity as number) || 0),
        0,
    );
    const totalOrdered = (orders || []).reduce(
        (s: number, o: Record<string, unknown>) => s + ((o.quantity as number) || 0),
        0,
    );
    const totalShipped = (orders || []).reduce(
        (s: number, o: Record<string, unknown>) => s + ((o.shipped_quantity as number) || 0),
        0,
    );

    return {
        projections: (projections || []) as unknown as Projection[],
        summary: { totalProjected, totalOrdered, totalShipped },
    };
}

/** Projection vs Actual 상세 비교 (제품별) */
export async function getProjectionVsActual(
    brand: string,
    seasonId: string,
): Promise<
    Array<{
        productName: string;
        colorName: string;
        projected: number;
        ordered: number;
        shipped: number;
        gap: number;
        gapPercent: number;
    }>
> {
    const supabase = await createServerSupabaseClient();

    const { data: projections } = await supabase
        .from('projections')
        .select(
            'product_id, color_id, projected_quantity, products(canonical_name), colors(canonical_name)',
        )
        .eq('brand', brand)
        .eq('season_id', seasonId)
        .is('deleted_at', null);

    const { data: orders } = await supabase
        .from('order_lines')
        .select('product_id, color_id, quantity, shipped_quantity')
        .eq('brand', brand)
        .eq('season_id', seasonId)
        .is('deleted_at', null);

    // 제품+칼라별 집계
    const map = new Map<
        string,
        {
            productName: string;
            colorName: string;
            projected: number;
            ordered: number;
            shipped: number;
        }
    >();

    for (const p of projections || []) {
        const pr = p as Record<string, unknown>;
        const product = pr.products as Record<string, string> | null;
        const color = pr.colors as Record<string, string> | null;
        const key = `${p.product_id}_${p.color_id}`;
        if (!map.has(key)) {
            map.set(key, {
                productName: product?.canonical_name || '-',
                colorName: color?.canonical_name || '-',
                projected: 0,
                ordered: 0,
                shipped: 0,
            });
        }
        map.get(key)!.projected += p.projected_quantity || 0;
    }

    for (const o of orders || []) {
        const key = `${o.product_id}_${o.color_id}`;
        if (!map.has(key)) {
            map.set(key, {
                productName: '-',
                colorName: '-',
                projected: 0,
                ordered: 0,
                shipped: 0,
            });
        }
        const s = map.get(key)!;
        s.ordered += (o.quantity as number) || 0;
        s.shipped += (o.shipped_quantity as number) || 0;
    }

    return Array.from(map.values()).map((v) => ({
        ...v,
        gap: v.ordered - v.projected,
        gapPercent: v.projected > 0 ? ((v.ordered - v.projected) / v.projected) * 100 : 0,
    }));
}

/** Projection 생성/업데이트 */
export async function upsertProjection(input: {
    id?: string;
    brand: string;
    season_id: string;
    supplier_id?: string;
    product_id?: string;
    color_id?: string;
    projection_type?: string;
    projected_quantity: number;
    projected_amount?: number;
    plan_month?: string;
    notes?: string;
}): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    if (input.id) {
        const { error } = await supabase
            .from('projections')
            .update({
                projected_quantity: input.projected_quantity,
                projected_amount: input.projected_amount || null,
                plan_month: input.plan_month || null,
                notes: input.notes || null,
                updated_by: user.id,
            })
            .eq('id', input.id);
        if (error) return { success: false, error: error.message };
    } else {
        const { error } = await supabase.from('projections').insert({
            brand: input.brand,
            season_id: input.season_id,
            supplier_id: input.supplier_id || null,
            product_id: input.product_id || null,
            color_id: input.color_id || null,
            projection_type: input.projection_type || null,
            projected_quantity: input.projected_quantity,
            projected_amount: input.projected_amount || null,
            plan_month: input.plan_month || null,
            notes: input.notes || null,
            created_by: user.id,
            updated_by: user.id,
        });
        if (error) return { success: false, error: error.message };
    }

    return { success: true };
}
