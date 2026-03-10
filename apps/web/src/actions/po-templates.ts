'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import { parseTemplateCreateSchema } from '@solto/shared';
import type { ActionResult, POParseTemplate, ParseTemplateCreateSchema } from '@solto/shared';

export async function getParseTemplates(supplierId?: string): Promise<POParseTemplate[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('po_parse_templates')
        .select('*')
        .order('created_at', { ascending: false });
    if (supplierId) query = query.eq('supplier_id', supplierId);
    const { data } = await query;
    return (data || []) as unknown as POParseTemplate[];
}

export async function createParseTemplate(
    input: ParseTemplateCreateSchema,
): Promise<ActionResult<POParseTemplate>> {
    const parsed = parseTemplateCreateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    const { data, error } = await supabase
        .from('po_parse_templates')
        .insert({ ...parsed.data, created_by: user.id, updated_by: user.id })
        .select()
        .single();

    if (error || !data) {
        return { success: false, error: 'INTERNAL_ERROR', message: '템플릿 생성에 실패했습니다' };
    }

    revalidatePath('/po/templates');
    return { success: true, data: data as unknown as POParseTemplate };
}

export async function updateParseTemplate(
    id: string,
    input: Partial<ParseTemplateCreateSchema>,
): Promise<ActionResult<POParseTemplate>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    // 버전 증가
    const { data: existing } = await supabase
        .from('po_parse_templates')
        .select('version')
        .eq('id', id)
        .single();

    const { data, error } = await supabase
        .from('po_parse_templates')
        .update({ ...input, version: (existing?.version || 0) + 1, updated_by: user.id })
        .eq('id', id)
        .select()
        .single();

    if (error || !data) {
        return { success: false, error: 'INTERNAL_ERROR', message: '템플릿 수정에 실패했습니다' };
    }

    revalidatePath('/po/templates');
    return { success: true, data: data as unknown as POParseTemplate };
}

export async function toggleTemplateActive(id: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { data: existing } = await supabase
        .from('po_parse_templates')
        .select('is_active')
        .eq('id', id)
        .single();

    if (!existing) {
        return { success: false, error: 'NOT_FOUND', message: '템플릿을 찾을 수 없습니다' };
    }

    const { error } = await supabase
        .from('po_parse_templates')
        .update({ is_active: !existing.is_active })
        .eq('id', id);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: '상태 변경에 실패했습니다' };
    }

    revalidatePath('/po/templates');
    return { success: true, data: undefined };
}
