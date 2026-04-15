import { createServerSupabaseClient } from '@solto/supabase/server';
import type { Brand } from '@solto/shared';

/** 역할별 접근 가능 브랜드 매핑 */
const ROLE_BRAND_ACCESS: Record<string, Brand[]> = {
    admin: ['MK', 'COACH', 'KS'],
    executive: ['MK', 'COACH', 'KS'],
    mk_order: ['MK'],
    mk_dev: ['MK'],
    coach_order: ['COACH', 'KS'],
    coach_dev: ['COACH', 'KS'],
    shipping: ['MK', 'COACH', 'KS'],
    accounting: ['MK', 'COACH', 'KS'],
    factory_vn: ['MK', 'COACH', 'KS'],
    viewer: ['MK', 'COACH', 'KS'],
};

export interface UserContext {
    userId: string;
    role: string;
    allowedBrands: Brand[];
}

/** 현재 사용자의 역할과 접근 가능 브랜드를 반환 */
export async function getUserContext(): Promise<UserContext | null> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
        .from('user_profiles')
        .select('role, is_active')
        .eq('id', user.id)
        .single();

    if (!profile || !profile.is_active) return null;

    const role = profile.role;
    const allowedBrands = ROLE_BRAND_ACCESS[role] ?? [];

    return { userId: user.id, role, allowedBrands };
}

/** 특정 브랜드에 대한 접근 권한 확인 */
export function canAccessBrand(ctx: UserContext, brand: Brand): boolean {
    return ctx.allowedBrands.includes(brand);
}

/** 쿼리에 브랜드 필터를 적용 (admin/executive 등 전체 접근 역할은 필터 없음) */
export function getBrandFilter(ctx: UserContext): Brand[] | null {
    // 모든 브랜드 접근 가능하면 필터 불필요
    if (ctx.allowedBrands.length >= 3) return null;
    return ctx.allowedBrands;
}
