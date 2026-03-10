import 'https://esm.sh/@supabase/functions-js/edge-runtime.d.ts';

const KAKAO_REST_API_KEY = Deno.env.get('KAKAO_REST_API_KEY') || '';
const KAKAO_SENDER_KEY = Deno.env.get('KAKAO_SENDER_KEY') || '';

interface KakaoNotificationRequest {
    phone_number: string;
    template_code: string;
    template_args: Record<string, string>;
}

Deno.serve(async (req: Request) => {
    try {
        const payload: KakaoNotificationRequest = await req.json();

        if (!KAKAO_REST_API_KEY || !KAKAO_SENDER_KEY) {
            return new Response(JSON.stringify({ error: 'KakaoTalk API not configured' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // 카카오 알림톡 API 호출
        const resp = await fetch('https://kapi.kakao.com/v2/api/talk/memo/default/send', {
            method: 'POST',
            headers: {
                Authorization: `KakaoAK ${KAKAO_REST_API_KEY}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                sender_key: KAKAO_SENDER_KEY,
                template_code: payload.template_code,
                receiver_num: payload.phone_number,
                template_object: JSON.stringify({
                    object_type: 'text',
                    text: Object.entries(payload.template_args)
                        .map(([k, v]) => `#{${k}}`.replace(`#{${k}}`, v))
                        .join('\n'),
                    link: { web_url: '', mobile_web_url: '' },
                }),
            }),
        });

        const result = await resp.json();

        return new Response(JSON.stringify({ success: resp.ok, result }), {
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
    }
});
