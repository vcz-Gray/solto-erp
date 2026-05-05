import { createMiddlewareClient } from '@solto/supabase/middleware'
import type { Database } from '@solto/supabase/types'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getDevAuthRole, isDevAuthBypassEnabled } from './src/lib/dev-auth'

// ============================================================
// Rate Limiting (D10 §1.1 Layer 1)
// ============================================================
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 60
const RATE_WINDOW = 60_000

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(ip)
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW })
    return true
  }
  entry.count++
  return entry.count <= RATE_LIMIT
}

// ============================================================
// 경로 분류
// ============================================================
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/pending',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
  '/api/health',
  '/maintenance',
]
// MFA 경로는 인증된 사용자만 접근(미인증→login 리다이렉트), 단 활성/MFA 강제 검사는 우회
const MFA_PATHS = ['/mfa/setup', '/mfa/verify']
const MAINTENANCE_MODE = process.env.MAINTENANCE_MODE === 'true'

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p))
}

// D03 §1.2: 메뉴 접근 권한 (역할별 라우트 제한)
const ROUTE_ACCESS: Record<string, string[]> = {
  '/admin':      ['admin'],
  '/finance':    ['admin', 'executive', 'accounting', 'shipping', 'vn_finance', 'vn_sales'],
  '/quality':    ['admin', 'executive', 'mk_dev', 'coach_dev', 'vn_pdt_test', 'vn_pdt_mk', 'vn_pdt_quality', 'vn_dev'],
}

function hasRouteAccess(role: string, pathname: string): boolean {
  for (const [routePrefix, allowedRoles] of Object.entries(ROUTE_ACCESS)) {
    if (pathname.startsWith(routePrefix)) {
      return allowedRoles.includes(role)
    }
  }
  return true // 명시되지 않은 경로는 인증만 확인
}

// ============================================================
// Middleware 본체
// ============================================================
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const devAuthBypass = isDevAuthBypassEnabled()

  // 0. Maintenance Mode (D10 §26)
  if (MAINTENANCE_MODE && !pathname.startsWith('/maintenance') && !pathname.startsWith('/api/health')) {
    return NextResponse.redirect(new URL('/maintenance', req.url))
  }

  // 1. Rate Limiting
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (!checkRateLimit(ip)) {
    return new NextResponse('Too Many Requests', { status: 429 })
  }

  // 2. 공개 경로
  if (isPublicPath(pathname)) {
    const response = NextResponse.next()
    const supabase = createMiddlewareClient(req, response)
    await supabase.auth.getUser()
    return response
  }

  // 3. 인증 검증
  const response = NextResponse.next()
  const supabase = createMiddlewareClient(req, response)
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // 4. 활성 상태 확인
  type ProfileRow = Pick<
    Database['public']['Tables']['user_profiles']['Row'],
    'is_active' | 'role' | 'locale' | 'timezone' | 'mfa_totp_enabled' | 'mfa_email_enabled' | 'mfa_required' | 'mfa_setup_completed_at'
  >
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('is_active, role, locale, timezone, mfa_totp_enabled, mfa_email_enabled, mfa_required, mfa_setup_completed_at')
    .eq('id', user.id)
    .single<ProfileRow>()

  if (!profile?.is_active && !devAuthBypass) {
    return NextResponse.redirect(new URL('/pending', req.url))
  }

  // 5. MFA 정책
  const mfaEnrolled = Boolean(profile?.mfa_totp_enabled || profile?.mfa_email_enabled)
  const setupCompleted = Boolean(profile?.mfa_setup_completed_at)
  const isMfaPath = MFA_PATHS.some((p) => pathname.startsWith(p))

  if (!devAuthBypass && !isMfaPath) {
    const mfaVerified = req.cookies.get('solto.mfa_verified')?.value === '1'

    // 첫 로그인 — MFA 초기 설정 화면 강제
    if (!setupCompleted && mfaEnrolled) {
      const url = new URL('/mfa/setup', req.url)
      url.searchParams.set('redirect', pathname)
      return NextResponse.redirect(url)
    }

    // 기존 사용자 — 매 로그인 시 검증
    if (mfaEnrolled && !mfaVerified) {
      const url = new URL('/mfa/verify', req.url)
      url.searchParams.set('redirect', pathname)
      return NextResponse.redirect(url)
    }

    if (!mfaEnrolled && profile?.mfa_required) {
      return NextResponse.redirect(new URL('/mfa/setup', req.url))
    }
  }

  // 6. 역할 기반 라우트 접근 제어
  const userRole = getDevAuthRole() || profile?.role || 'viewer'
  if (!hasRouteAccess(userRole, pathname)) {
    return new NextResponse('Forbidden', { status: 403 })
  }

  // 7. 보안 헤더 (D10 §13)
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/health).*)'],
}
