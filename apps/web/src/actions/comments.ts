'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type { ActionResult, Comment } from '@solto/shared';

export async function getComments(entityType: string, entityId: string): Promise<Comment[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('comments')
        .select('*, user_profiles(full_name)')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .is('deleted_at', null)
        .order('created_at', { ascending: true });
    return (data || []) as unknown as Comment[];
}

export async function createComment(
    entityType: string,
    entityId: string,
    content: string,
    parentId?: string,
): Promise<ActionResult<Comment>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // @멘션 추출
    const mentions = content.match(/@(\w+)/g)?.map((m) => m.slice(1)) || [];

    const { data, error } = await supabase
        .from('comments')
        .insert({
            entity_type: entityType,
            entity_id: entityId,
            user_id: user.id,
            content,
            parent_id: parentId || null,
            mentions: mentions.length > 0 ? mentions : null,
        } as any)
        .select()
        .single();

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    revalidatePath('/');
    return { success: true, data: data as unknown as Comment };
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { error } = await supabase
        .from('comments')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', commentId)
        .eq('user_id', user.id);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: undefined };
}

export async function pinComment(commentId: string, pinned: boolean): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('comments').update({ pinned }).eq('id', commentId);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: undefined };
}

export async function searchComments(
    query: string,
    options?: { entity_type?: string; mentioned_user?: string },
): Promise<Comment[]> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    let q = supabase
        .from('comments')
        .select('*, user_profiles(full_name)')
        .is('deleted_at', null)
        .ilike('content', `%${query}%`)
        .order('created_at', { ascending: false })
        .limit(50);

    if (options?.entity_type) q = q.eq('entity_type', options.entity_type);
    if (options?.mentioned_user) q = q.contains('mentions', [options.mentioned_user]);

    const { data } = await q;
    return (data || []) as unknown as Comment[];
}

export async function getMyMentions(): Promise<Comment[]> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: profile } = await supabase
        .from('user_profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();

    const name = profile?.full_name || user.email?.split('@')[0] || '';
    if (!name) return [];

    const { data } = await supabase
        .from('comments')
        .select('*, user_profiles(full_name)')
        .is('deleted_at', null)
        .contains('mentions', [name])
        .order('created_at', { ascending: false })
        .limit(50);

    return (data || []) as unknown as Comment[];
}
