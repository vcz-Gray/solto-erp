'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { RepeatPattern } from '@solto/shared';

export async function getRepeatPatterns(filters?: {
    status?: string;
    generation_type?: string;
    search?: string;
}): Promise<RepeatPattern[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('repeat_patterns')
        .select('*, design_images(design_code, brand, thumbnail_path, seasons(season_name))')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.generation_type) query = query.eq('generation_type', filters.generation_type);

    const { data } = await query;
    return (data || []) as unknown as RepeatPattern[];
}

/** AA: 리핏 패턴 생성 */
export async function createRepeatPattern(input: {
    design_image_id: string;
    repeat_type: string;
    width_cm: number;
    height_cm: number;
    offset_x?: number;
    offset_y?: number;
    notes?: string;
}): Promise<{ success: boolean; patternId?: string; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const insertData = {
        design_image_id: input.design_image_id,
        original_file_path: `repeats/${input.design_image_id}/${input.repeat_type}`,
        status: 'DRAFT',
        notes: input.notes || null,
        width_cm: input.width_cm,
        height_cm: input.height_cm,
        created_by: user.id,
    };
    const { data, error } = await supabase
        .from('repeat_patterns')
        .insert(
            insertData as typeof insertData & {
                original_file_path: string;
                design_image_id: string;
            },
        )
        .select('id')
        .single();

    if (error) return { success: false, error: error.message };

    // 도안에 리핏 파일 존재 표시
    await supabase
        .from('design_images')
        .update({ has_repeat_file: true })
        .eq('id', input.design_image_id);

    return { success: true, patternId: data?.id };
}

/** AA: 리핏 패턴 상태 업데이트 */
export async function updateRepeatStatus(
    patternId: string,
    status: string,
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('repeat_patterns').update({ status }).eq('id', patternId);
    if (error) return { success: false, error: error.message };
    return { success: true };
}

/** AA: 리핏 패턴 삭제 */
export async function deleteRepeatPattern(
    patternId: string,
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('repeat_patterns')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', patternId);
    if (error) return { success: false, error: error.message };
    return { success: true };
}
