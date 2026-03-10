'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Supplier, Season } from '@solto/shared';

export async function getActiveSuppliers(): Promise<Supplier[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('suppliers')
        .select('*')
        .is('deleted_at', null)
        .eq('status', 'ACTIVE')
        .order('name');
    return (data || []) as unknown as Supplier[];
}

export async function getActiveSeasons(): Promise<Season[]> {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('seasons')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('year', { ascending: false });
    return (data || []) as unknown as Season[];
}
