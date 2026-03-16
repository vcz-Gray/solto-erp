import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

/**
 * Service role 클라이언트 — RLS를 우회하는 관리자 전용 클라이언트.
 * 서버 사이드(Server Actions / API Routes)에서만 사용할 것.
 */
export function createServiceRoleClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
        throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
    }

    return createSupabaseClient<Database>(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}
