'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult, FileAttachment, FileFilters } from '@solto/shared';

export async function uploadFile(formData: FormData): Promise<ActionResult<FileAttachment>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    const file = formData.get('file') as File;
    const entityType = formData.get('entity_type') as string;
    const entityId = formData.get('entity_id') as string;

    if (!file || file.size === 0) {
        return { success: false, error: 'VALIDATION_ERROR', message: '파일을 선택하세요' };
    }
    if (file.size > 50 * 1024 * 1024) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: '파일 크기가 50MB를 초과합니다',
        };
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const timestamp = now.getTime();
    const folder = entityType === 'purchase_order' ? 'po' : entityType;
    const storagePath = `${folder}/${year}/${month}/${timestamp}_${file.name}`;

    const { error: uploadError } = await supabase.storage
        .from('solto-files')
        .upload(storagePath, file);

    if (uploadError) {
        return { success: false, error: 'INTERNAL_ERROR', message: '파일 업로드에 실패했습니다' };
    }

    const { data: attachment, error } = await supabase
        .from('file_attachments')
        .insert({
            entity_type: entityType,
            entity_id: entityId,
            storage_path: storagePath,
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type || 'application/octet-stream',
            uploaded_by: user.id,
        })
        .select()
        .single();

    if (error || !attachment) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: '파일 메타데이터 저장에 실패했습니다',
        };
    }

    return { success: true, data: attachment as FileAttachment };
}

export async function getFiles(
    filters: FileFilters,
): Promise<{ data: FileAttachment[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('file_attachments')
        .select('*', { count: 'exact' })
        .is('deleted_at', null);

    if (filters.entity_type) query = query.eq('entity_type', filters.entity_type);
    if (filters.file_name) query = query.ilike('file_name', `%${filters.file_name}%`);
    if (filters.mime_type) query = query.eq('mime_type', filters.mime_type);
    if (filters.uploaded_from) query = query.gte('uploaded_at', filters.uploaded_from);
    if (filters.uploaded_to) query = query.lte('uploaded_at', filters.uploaded_to);

    query = query.order('uploaded_at', { ascending: false }).range(from, to);

    const { data, count } = await query;
    return { data: (data || []) as FileAttachment[], total: count || 0 };
}

export async function getEntityFiles(
    entityType: string,
    entityId: string,
): Promise<FileAttachment[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('file_attachments')
        .select('*')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .is('deleted_at', null)
        .order('uploaded_at', { ascending: false });
    return (data || []) as FileAttachment[];
}

export async function deleteFile(fileId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
        .from('file_attachments')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', fileId);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: '파일 삭제에 실패했습니다' };
    }
    return { success: true, data: undefined };
}

export async function getFileDownloadUrl(storagePath: string): Promise<string> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase.storage.from('solto-files').createSignedUrl(storagePath, 3600);
    return data?.signedUrl || '';
}

// --- AI 파일 추천 (요구사항 8) ---

type FileRecommendation = {
    file_id: string;
    file_name: string;
    relevance_score: number;
    entity_type: string;
    uploaded_at: string;
};

export async function getFileRecommendations(
    entityType: string,
    entityId: string,
): Promise<ActionResult<FileRecommendation[]>> {
    const supabase = await createServerSupabaseClient();

    // Get the entity's key identifiers
    let productId: string | null = null;
    let colorId: string | null = null;
    let seasonId: string | null = null;

    if (entityType === 'order_line') {
        const { data } = await supabase
            .from('order_lines')
            .select('product_id, color_id, season_id')
            .eq('id', entityId)
            .single();
        productId = data?.product_id as string | null;
        colorId = data?.color_id as string | null;
        seasonId = data?.season_id as string | null;
    } else if (entityType === 'development_record') {
        const { data } = await supabase
            .from('development_records')
            .select('product_id, color_id, season_id')
            .eq('id', entityId)
            .single();
        productId = data?.product_id as string | null;
        colorId = data?.color_id as string | null;
        seasonId = data?.season_id as string | null;
    } else if (entityType === 'product') {
        productId = entityId;
    }

    if (!productId && !colorId && !seasonId) {
        return { success: true, data: [] };
    }

    // Find related files
    const { data: files } = await supabase
        .from('file_attachments')
        .select('id, file_name, entity_type, entity_id, uploaded_at')
        .is('deleted_at', null)
        .neq('entity_id', entityId)
        .order('uploaded_at', { ascending: false })
        .limit(200);

    if (!files || files.length === 0) return { success: true, data: [] };

    // Score each file based on shared attributes
    const recommendations: FileRecommendation[] = [];

    for (const file of files) {
        let score = 0;
        const fileEntityType = file.entity_type as string;
        const fileEntityId = file.entity_id as string;

        // Check if the file's entity shares product/color/season
        if (fileEntityType === 'order_line') {
            const { data: ol } = await supabase
                .from('order_lines')
                .select('product_id, color_id, season_id')
                .eq('id', fileEntityId)
                .single();
            if (ol) {
                if (productId && ol.product_id === productId) score += 0.9;
                if (colorId && ol.color_id === colorId) score += 0.8;
                if (seasonId && ol.season_id === seasonId) score += 0.6;
            }
        } else if (fileEntityType === 'development_record') {
            const { data: dr } = await supabase
                .from('development_records')
                .select('product_id, color_id, season_id')
                .eq('id', fileEntityId)
                .single();
            if (dr) {
                if (productId && dr.product_id === productId) score += 0.9;
                if (colorId && dr.color_id === colorId) score += 0.8;
                if (seasonId && dr.season_id === seasonId) score += 0.6;
            }
        }

        if (score >= 0.7) {
            recommendations.push({
                file_id: file.id,
                file_name: file.file_name as string,
                relevance_score: Math.min(score, 1),
                entity_type: fileEntityType,
                uploaded_at: file.uploaded_at as string,
            });
        }
    }

    recommendations.sort((a, b) => b.relevance_score - a.relevance_score);
    return { success: true, data: recommendations.slice(0, 20) };
}
