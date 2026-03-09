import { createMiddlewareClient } from '@solto/supabase/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Rate limiting: IP별 요청 카운트 (메모리 기반, Edge 인스턴스별)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 60; // 분당 60회
const RATE_WINDOW = 60_000; // 1분

// 인증 불필요 경로
const PUBLIC_PATHS = ['/login', '/register', '/pending', '/api/health'];

// 역할별 접근 가능 경로 매핑
const ROLE_ROUTES: Record<string, string[]> = {
    admin: ['*'],
    executive: ['*'],
    mk_order: ['/weekly/mk', '/master', '/normalization'],
    coach_order: ['/weekly/coach', '/master', '/normalization'],
    mk_dev: ['/weekly/mk', '/master'],
    coach_dev: ['/weekly/coach', '/master'],
    shipping: ['/weekly'],
    accounting: ['/weekly'],
    factory_vn: ['/weekly'],
    viewer: ['/weekly', '/master'],
};

function isPublicPath(pathname: string): boolean {
    return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

function checkRateLimit(ip: string): boolean {
    const now = Date.now();
    const entry = rateLimitMap.get(ip);

    if (!entry || now > entry.resetAt) {
        rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW });
        return true;
    }

    entry.count++;
    return entry.count <= RATE_LIMIT;
}

function hasRouteAccess(role: string, pathname: string): boolean {
    const allowed = ROLE_ROUTES[role];
    if (!allowed) return false;
    if (allowed.includes('*')) return true;
    return allowed.some((route) => pathname.startsWith(route));
}

export async function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    // 1. Rate Limiting
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkRateLimit(ip)) {
        return new NextResponse('Too Many Requests', { status: 429 });
    }

    // 2. 공개 경로는 인증 불필요
    if (isPublicPath(pathname)) {
        const response = NextResponse.next();
        const supabase = createMiddlewareClient(req, response);
        await supabase.auth.getSession();
        return response;
    }

    // 3. Supabase Auth 세션 검증
    const response = NextResponse.next();
    const supabase = createMiddlewareClient(req, response);
    const {
        data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
        const loginUrl = new URL('/login', req.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
    }

    // 4. is_active 확인
    const role = session.user.app_metadata?.role as string | undefined;
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('is_active')
        .eq('id', session.user.id)
        .single();

    if (!profile?.is_active) {
        return NextResponse.redirect(new URL('/pending', req.url));
    }

    // 5. 역할 기반 접근 제어
    const userRole = role || 'viewer';
    if (!hasRouteAccess(userRole, pathname)) {
        return new NextResponse('Forbidden', { status: 403 });
    }

    return response;
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|api/health).*)'],
};
