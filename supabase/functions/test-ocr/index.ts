// SPEC-14 Task 6: 테스트 결과 PDF OCR Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { storage_path, test_type, development_record_id } = await req.json();
        if (!storage_path) throw new Error('storage_path required');

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const visionKey = Deno.env.get('GOOGLE_VISION_API_KEY');
        if (!visionKey) throw new Error('GOOGLE_VISION_API_KEY not configured');

        // 파일 다운로드
        const { data: fileData } = await supabase.storage
            .from('solto-files')
            .download(storage_path);
        if (!fileData) throw new Error('File download failed');

        const arrayBuffer = await fileData.arrayBuffer();
        const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

        // Google Vision OCR
        const ocrResp = await fetch(
            `https://vision.googleapis.com/v1/images:annotate?key=${visionKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    requests: [
                        {
                            image: { content: base64 },
                            features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
                        },
                    ],
                }),
            },
        );
        const ocrData = await ocrResp.json();
        const extractedText = ocrData.responses?.[0]?.fullTextAnnotation?.text || '';

        // LLM으로 테스트 결과 구조화
        const openaiKey = Deno.env.get('OPENAI_API_KEY');
        let testItems: Array<Record<string, unknown>> = [];

        if (openaiKey && extractedText) {
            const llmResp = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${openaiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o',
                    temperature: 0,
                    messages: [
                        {
                            role: 'system',
                            content:
                                'Extract test results from fabric test report. Return JSON array: [{item_name, standard, actual_value, unit, result: "PASS"|"FAIL"}]. Grade 3+ = PASS.',
                        },
                        { role: 'user', content: extractedText },
                    ],
                }),
            });
            const llmData = await llmResp.json();
            try {
                testItems = JSON.parse(llmData.choices[0].message.content);
            } catch {
                /* parse error */
            }
        }

        const passCount = testItems.filter((i) => i.result === 'PASS').length;
        const overallResult =
            testItems.length > 0 && passCount === testItems.length
                ? 'PASS'
                : testItems.length > 0
                  ? 'FAIL'
                  : 'UNKNOWN';

        // 테스트 결과 저장
        if (development_record_id) {
            await supabase.from('test_results').insert({
                development_record_id,
                test_type: test_type || 'PHYSICAL',
                overall_result: overallResult,
                test_items: testItems,
                extracted_text: extractedText,
                source_file: storage_path,
                ocr_confidence: extractedText.length > 100 ? 0.85 : 0.5,
            });
        }

        return new Response(
            JSON.stringify({
                success: true,
                test_type,
                overall_result: overallResult,
                items_count: testItems.length,
                pass_count: passCount,
                extracted_text_length: extractedText.length,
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
