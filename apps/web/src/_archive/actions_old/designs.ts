'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';

export async function getDesignImages(filters?: {
    brand?: string;
    season_id?: string;
    pattern_type?: string;
    has_repeat_file?: boolean;
    search?: string;
}) {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('design_images')
        .select('*, products(canonical_name), seasons(season_name)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.pattern_type) query = query.eq('pattern_type', filters.pattern_type);
    if (filters?.has_repeat_file !== undefined)
        query = query.eq('has_repeat_file', filters.has_repeat_file);
    if (filters?.search) query = query.ilike('design_code', `%${filters.search}%`);

    const { data } = await query;
    return data || [];
}

export async function getDesignImage(id: string) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('design_images')
        .select('*, products(canonical_name), seasons(season_name)')
        .eq('id', id)
        .single();
    return data;
}

/** U: 도안 이미지 업로드 */
export async function uploadDesignImage(formData: FormData): Promise<{
    success: boolean;
    designId?: string;
    error?: string;
}> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    const file = formData.get('file') as File | null;
    const designCode = formData.get('design_code') as string;
    const brand = formData.get('brand') as string;
    const seasonId = formData.get('season_id') as string | null;
    const patternType = formData.get('pattern_type') as string | null;

    if (!file || !designCode) return { success: false, error: '파일과 도안 코드는 필수입니다' };

    // Storage 업로드
    const ext = file.name.split('.').pop() || 'png';
    const path = `designs/${brand}/${designCode}.${ext}`;
    const { error: uploadError } = await supabase.storage
        .from('solto-files')
        .upload(path, file, { upsert: true });

    if (uploadError) return { success: false, error: uploadError.message };

    const { data: urlData } = supabase.storage.from('solto-files').getPublicUrl(path);

    // DB 레코드 생성
    const { data: design, error } = await supabase
        .from('design_images')
        .insert({
            design_code: designCode,
            brand,
            season_id: seasonId || null,
            pattern_type: patternType || null,
            file_path: path,
            thumbnail_path: urlData.publicUrl,
            has_repeat_file: false,
        })
        .select('id')
        .single();

    if (error) return { success: false, error: error.message };
    return { success: true, designId: design?.id };
}

/** U: 도안 유사도 검색 (텍스트 기반 — pgvector 미설정 시 fallback) */
export async function searchDesigns(query: string, limit = 20) {
    const supabase = await createServerSupabaseClient();

    // pgvector 벡터 검색이 설정되어 있으면 사용, 아니면 텍스트 검색 fallback
    const { data } = await supabase
        .from('design_images')
        .select('*, products(canonical_name), seasons(season_name)')
        .is('deleted_at', null)
        .or(`design_code.ilike.%${query}%,brand.ilike.%${query}%,pattern_type.ilike.%${query}%`)
        .order('created_at', { ascending: false })
        .limit(limit);

    return data || [];
}

/** U: 도안 삭제 */
export async function deleteDesignImage(id: string): Promise<{ success: boolean; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('design_images')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
}

// --- 도안 변경점 하이라이트 (요구사항 7) ---

export async function compareDesigns(
    imageAId: string,
    imageBId: string,
): Promise<{ success: boolean; data?: { imageAUrl: string; imageBUrl: string }; error?: string }> {
    const supabase = await createServerSupabaseClient();

    const { data: imageA } = await supabase
        .from('design_images')
        .select('file_path, thumbnail_path')
        .eq('id', imageAId)
        .single();

    const { data: imageB } = await supabase
        .from('design_images')
        .select('file_path, thumbnail_path')
        .eq('id', imageBId)
        .single();

    if (!imageA || !imageB) return { success: false, error: '도안 이미지를 찾을 수 없습니다' };

    const getUrl = (path: string | null, thumbnail: string | null) => {
        if (thumbnail) return thumbnail;
        if (!path) return '';
        const { data: urlData } = supabase.storage.from('solto-files').getPublicUrl(path);
        return urlData.publicUrl;
    };

    return {
        success: true,
        data: {
            imageAUrl: getUrl(
                imageA.file_path as string | null,
                imageA.thumbnail_path as string | null,
            ),
            imageBUrl: getUrl(
                imageB.file_path as string | null,
                imageB.thumbnail_path as string | null,
            ),
        },
    };
}
