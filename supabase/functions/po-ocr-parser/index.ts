// SPEC-02 Task 6: OCR 파싱 — 이미지 PO (Google Vision API)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function extractTextFromImage(imageBase64: string, apiKey: string): Promise<string> {
    const resp = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            requests: [
                {
                    image: { content: imageBase64 },
                    features: [{ type: 'DOCUMENT_TEXT_DETECTION', maxResults: 1 }],
                },
            ],
        }),
    });
    const data = await resp.json();
    return data.responses?.[0]?.fullTextAnnotation?.text || '';
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { po_id, storage_path } = await req.json();
        if (!po_id || !storage_path) {
            return new Response(JSON.stringify({ error: 'po_id and storage_path required' }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const visionApiKey = Deno.env.get('GOOGLE_VISION_API_KEY');
        if (!visionApiKey) throw new Error('GOOGLE_VISION_API_KEY not configured');

        // 파일 다운로드
        const { data: fileData, error: dlError } = await supabase.storage
            .from('solto-files')
            .download(storage_path);
        if (dlError || !fileData) throw new Error('File download failed');

        // 이미지 → Base64
        const arrayBuffer = await fileData.arrayBuffer();
        const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

        // OCR 텍스트 추출
        const extractedText = await extractTextFromImage(base64, visionApiKey);
        if (!extractedText) {
            return new Response(
                JSON.stringify({ success: false, error: 'No text extracted from image' }),
                {
                    status: 400,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                },
            );
        }

        // LLM 파서로 전달하여 구조화
        const llmUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/po-llm-parser`;
        const llmResp = await fetch(llmUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            },
            body: JSON.stringify({ po_id, text_content: extractedText }),
        });
        const llmResult = await llmResp.json();

        // parse_method를 OCR로 업데이트
        await supabase.from('purchase_orders').update({ parse_method: 'OCR' }).eq('id', po_id);

        return new Response(
            JSON.stringify({
                success: true,
                extracted_text_length: extractedText.length,
                ...llmResult,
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
