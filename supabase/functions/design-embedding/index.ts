// SPEC-14 Task 3: 도안 이미지 벡터 임베딩 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { design_id, storage_path } = await req.json();
        if (!design_id || !storage_path) throw new Error('design_id and storage_path required');

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const openaiKey = Deno.env.get('OPENAI_API_KEY');
        if (!openaiKey) throw new Error('OPENAI_API_KEY not configured');

        // 이미지 다운로드
        const { data: fileData } = await supabase.storage
            .from('solto-files')
            .download(storage_path);
        if (!fileData) throw new Error('File download failed');

        const arrayBuffer = await fileData.arrayBuffer();
        const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

        // OpenAI Vision API로 이미지 설명 생성
        const visionResp = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o',
                max_tokens: 300,
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'text',
                                text: 'Describe this fabric/leather design pattern in detail for similarity search. Include: pattern type, colors, texture, style, repeat characteristics.',
                            },
                            {
                                type: 'image_url',
                                image_url: { url: `data:image/jpeg;base64,${base64}` },
                            },
                        ],
                    },
                ],
            }),
        });
        const visionData = await visionResp.json();
        const description = visionData.choices?.[0]?.message?.content || '';

        // 텍스트 임베딩 생성
        const embedResp = await fetch('https://api.openai.com/v1/embeddings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
            body: JSON.stringify({ model: 'text-embedding-3-small', input: description }),
        });
        const embedData = await embedResp.json();
        const embedding = embedData.data?.[0]?.embedding;

        if (!embedding) throw new Error('Embedding generation failed');

        // 벡터 저장
        await supabase
            .from('design_images')
            .update({
                embedding,
                description,
                embedding_model: 'text-embedding-3-small',
                embedded_at: new Date().toISOString(),
            })
            .eq('id', design_id);

        return new Response(
            JSON.stringify({
                success: true,
                design_id,
                description: description.slice(0, 100),
                embedding_dimensions: embedding.length,
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    } catch (error) {
        return new Response(JSON.stringify({ success: false, error: String(error) }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
