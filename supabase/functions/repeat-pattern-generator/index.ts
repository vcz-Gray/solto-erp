import 'https://esm.sh/@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY') || '';

interface RepeatPatternRequest {
    design_image_id: string;
    image_url: string;
    repeat_type?: 'HALF_DROP' | 'FULL_DROP' | 'BRICK' | 'MIRROR';
    width_cm?: number;
    height_cm?: number;
}

Deno.serve(async (req: Request) => {
    try {
        const payload: RepeatPatternRequest = await req.json();
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

        // 1. 도안 이미지 분석 — 리핏 가능성 판단
        const analysisResp = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: [
                    {
                        role: 'system',
                        content: `You are a textile pattern analysis expert. Analyze the design image and determine:
1. Whether it can be made into a seamless repeat pattern
2. The recommended repeat type (HALF_DROP, FULL_DROP, BRICK, MIRROR)
3. Boundary matching points for seamless tiling
4. Any issues that would prevent seamless repetition

Respond in JSON: {"repeatable": boolean, "recommended_type": string, "confidence": 0-1, "issues": string[], "boundary_analysis": string}`,
                    },
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'text',
                                text: 'Analyze this textile design for repeat pattern creation:',
                            },
                            { type: 'image_url', image_url: { url: payload.image_url } },
                        ],
                    },
                ],
                max_tokens: 500,
            }),
        });

        const analysisData = await analysisResp.json();
        const analysisText = analysisData.choices?.[0]?.message?.content || '{}';

        let analysis;
        try {
            const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
            analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { repeatable: false };
        } catch {
            analysis = { repeatable: false, issues: ['분석 실패'] };
        }

        // 2. 리핏 패턴 레코드 생성
        const { data: pattern, error } = await supabase
            .from('repeat_patterns')
            .insert({
                design_image_id: payload.design_image_id,
                repeat_type: payload.repeat_type || analysis.recommended_type || 'FULL_DROP',
                width_cm: payload.width_cm || null,
                height_cm: payload.height_cm || null,
                is_repeatable: analysis.repeatable ?? false,
                ai_confidence: analysis.confidence ?? 0,
                ai_analysis: analysis,
                status: analysis.repeatable ? 'GENERATED' : 'FAILED',
                generation_method: 'AI',
            })
            .select()
            .single();

        if (error) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        return new Response(
            JSON.stringify({
                success: true,
                pattern_id: pattern.id,
                repeatable: analysis.repeatable,
                recommended_type: analysis.recommended_type,
                confidence: analysis.confidence,
                issues: analysis.issues || [],
                boundary_analysis: analysis.boundary_analysis || '',
            }),
            { headers: { 'Content-Type': 'application/json' } },
        );
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
        );
    }
});
