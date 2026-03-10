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
    const ext = file.name.split('.').pop() || 'bin';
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

    return { success: true, data: attachment as unknown as FileAttachment };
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
    return { data: (data || []) as unknown as FileAttachment[], total: count || 0 };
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
    return (data || []) as unknown as FileAttachment[];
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
