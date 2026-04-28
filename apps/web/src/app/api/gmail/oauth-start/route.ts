/**
 * Gmail OAuth 시작 — 사용자가 [Gmail 연동] 클릭 시 진입
 * 1. CSRF state 생성 (signed cookie)
 * 2. Google 동의 화면으로 리다이렉트
 */

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { buildOAuthAuthorizeUrl } from '@/lib/gmail-tokens';
import { createServerSupabaseClient } from '@solto/supabase/server';
import { randomBytes } from 'node:crypto';

export async function GET(req: NextRequest) {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.redirect(new URL('/login?next=/profile', req.url));
    }

    const state = randomBytes(24).toString('hex');
    const url = buildOAuthAuthorizeUrl(state);

    const res = NextResponse.redirect(url);
    // 5분 유효 state 쿠키 (httpOnly)
    res.cookies.set('gmail_oauth_state', state, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 300,
    });
    return res;
}
