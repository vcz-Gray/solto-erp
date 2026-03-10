'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult, Label, LabelTemplate } from '@solto/shared';

export async function getLabelTemplates(): Promise<LabelTemplate[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('label_templates')
        .select('*')
        .eq('is_active', true)
        .order('brand');
    return (data || []) as unknown as LabelTemplate[];
}

export async function getLabels(filters?: {
    batch_id?: string;
    source_type?: string;
    status?: string;
    from_date?: string;
    to_date?: string;
}): Promise<Label[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('labels')
        .select('*, label_templates(template_name, brand, label_type)')
        .order('created_at', { ascending: false });

    if (filters?.batch_id) query = query.eq('batch_id', filters.batch_id);
    if (filters?.source_type) query = query.eq('source_type', filters.source_type);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.from_date) query = query.gte('created_at', filters.from_date);
    if (filters?.to_date) query = query.lte('created_at', filters.to_date);

    const { data } = await query;
    return (data || []) as unknown as Label[];
}

export async function createLabelBatch(
    templateId: string,
    items: Array<{
        source_type: string;
        source_id: string;
        to_company?: string;
        attn?: string;
        po_number?: string;
        item_name?: string;
        color_name?: string;
        quantity?: number;
    }>,
): Promise<ActionResult<Label[]>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const batchId = crypto.randomUUID();
    const today = new Date().toISOString().split('T')[0];

    const rows = items.map((item) => ({
        label_template_id: templateId,
        batch_id: batchId,
        source_type: item.source_type,
        source_id: item.source_id,
        to_company: item.to_company || null,
        attn: item.attn || null,
        from_company: 'SOLTO',
        po_number: item.po_number || null,
        item_name: item.item_name || null,
        color_name: item.color_name || null,
        quantity: item.quantity || null,
        label_date: today,
        status: 'GENERATED',
        created_by: user.id,
    }));

    const { data, error } = await supabase.from('labels').insert(rows).select();
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    revalidatePath('/labels/history');
    return { success: true, data: (data || []) as unknown as Label[] };
}

/** N: 라벨 템플릿 생성 */
export async function createLabelTemplate(input: {
    template_name: string;
    brand: string;
    label_type: string;
    width_mm: number;
    height_mm: number;
    fields: Array<{ key: string; label: string; x: number; y: number; fontSize: number }>;
}): Promise<ActionResult<LabelTemplate>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data, error } = await supabase
        .from('label_templates')
        .insert({
            template_name: input.template_name,
            brand: input.brand,
            label_type: input.label_type,
            width_mm: input.width_mm,
            height_mm: input.height_mm,
            field_config: input.fields,
            is_active: true,
            created_by: user.id,
        })
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: data as unknown as LabelTemplate };
}

/** N: 라벨 인쇄 상태 업데이트 */
export async function updateLabelStatus(
    labelId: string,
    status: string,
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('labels').update({ status }).eq('id', labelId);
    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** N: 출고 기반 라벨 자동 생성 */
export async function generateLabelsFromShipment(
    shipmentId: string,
    templateId: string,
): Promise<ActionResult<Label[]>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: shipment } = await supabase
        .from('shipments')
        .select('*, shipment_lines(*)')
        .eq('id', shipmentId)
        .single();

    if (!shipment) return { success: false, error: 'NOT_FOUND', message: '출고 정보 없음' };

    const lines = (shipment.shipment_lines || []) as unknown as Array<{
        id: string;
        product_name: string;
        color_name: string;
        shipped_quantity: number;
        po_number: string;
    }>;

    const items = lines.map((l) => ({
        source_type: 'SHIPMENT',
        source_id: l.id,
        po_number: l.po_number || '',
        item_name: l.product_name || '',
        color_name: l.color_name || '',
        quantity: l.shipped_quantity,
    }));

    return createLabelBatch(templateId, items);
}
