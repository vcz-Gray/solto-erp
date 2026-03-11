'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';

export async function getActiveSuppliers() {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('suppliers')
        .select('*')
        .is('deleted_at', null)
        .eq('status', 'ACTIVE')
        .order('name');
    return data || [];
}

export async function getActiveSeasons() {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('seasons')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('year', { ascending: false });
    return data || [];
}
