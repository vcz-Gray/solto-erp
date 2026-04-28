/**
 * Gmail OAuth 콜백 — Google에서 리다이렉트
 * 1. state 검증 (CSRF 방지)
 * 2. authorization_code → token 교환
 * 3. 사용자 이메일 조회
 * 4. user_gmail_credentials에 암호화 저장
 * 5. /profile?gmail=connected 로 리다이렉트
 */

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@solto/supabase/server';
import {
    exchangeCodeForTokens,
    fetchUserEmail,
    saveCredentials,
    GMAIL_OAUTH_SCOPE_STRING,
} from '@/lib/gmail-tokens';

export async function GET(req: NextRequest) {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.redirect(new URL('/login?next=/profile', req.url));
    }

    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const errorParam = url.searchParams.get('error');

    if (errorParam) {
        return NextResponse.redirect(
            new URL(`/profile?gmail_error=${encodeURIComponent(errorParam)}`, req.url),
        );
    }
    if (!code) {
        return NextResponse.redirect(new URL('/profile?gmail_error=missing_code', req.url));
    }

    const storedState = req.cookies.get('gmail_oauth_state')?.value;
    if (!storedState || storedState !== state) {
        return NextResponse.redirect(new URL('/profile?gmail_error=state_mismatch', req.url));
    }

    try {
        const tokens = await exchangeCodeForTokens(code);
        const gmailEmail = await fetchUserEmail(tokens.access_token);

        await saveCredentials({
            user_id: user.id,
            gmail_email: gmailEmail,
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expires_in: tokens.expires_in,
            scopes: tokens.scope ? tokens.scope.split(' ') : GMAIL_OAUTH_SCOPE_STRING.split(' '),
        });

        const res = NextResponse.redirect(new URL('/profile?gmail=connected', req.url));
        res.cookies.delete('gmail_oauth_state');
        return res;
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'unknown';
        console.error('[gmail oauth callback]', msg);
        return NextResponse.redirect(
            new URL(`/profile?gmail_error=${encodeURIComponent(msg.slice(0, 100))}`, req.url),
        );
    }
}
