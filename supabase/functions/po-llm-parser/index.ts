// SPEC-02 Task 5: LLM 기반 동적 PO 파싱 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are a PO (Purchase Order) parser for a synthetic leather fabric trade company.
Extract structured data from the given text. The PO may be in English, Chinese, or Korean.
Return JSON array of line items with these fields:
- line_number (integer)
- description (product description)
- color (color name/code)
- quantity (number)
- unit (YD/M/PC etc)
- unit_price (number)
- delivery_date (YYYY-MM-DD or null)
- destination (shipping destination or null)
- item_code (style/item code or null)
Also extract: po_number, supplier_name, po_date, currency
Return valid JSON only, no markdown.`;

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { po_id, text_content } = await req.json();
        if (!po_id || !text_content) {
            return new Response(JSON.stringify({ error: 'po_id and text_content required' }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const openaiKey = Deno.env.get('OPENAI_API_KEY');
        const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY');

        let parsedResult: Record<string, unknown>;

        if (openaiKey) {
            const resp = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${openaiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o',
                    temperature: 0,
                    messages: [
                        { role: 'system', content: SYSTEM_PROMPT },
                        { role: 'user', content: `Parse this PO text:\n\n${text_content}` },
                    ],
                }),
            });
            const data = await resp.json();
            parsedResult = JSON.parse(data.choices[0].message.content);
        } else if (anthropicKey) {
            const resp = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': anthropicKey,
                    'anthropic-version': '2023-06-01',
                },
                body: JSON.stringify({
                    model: 'claude-sonnet-4-20250514',
                    max_tokens: 4096,
                    system: SYSTEM_PROMPT,
                    messages: [{ role: 'user', content: `Parse this PO text:\n\n${text_content}` }],
                }),
            });
            const data = await resp.json();
            parsedResult = JSON.parse(data.content[0].text);
        } else {
            throw new Error('No LLM API key configured (OPENAI_API_KEY or ANTHROPIC_API_KEY)');
        }

        const lines =
            ((parsedResult as Record<string, unknown>).lines as Array<Record<string, unknown>>) ||
            [];
        const confidence = lines.length > 0 ? Math.min(95, 60 + lines.length * 5) : 0;

        // 기존 파싱 라인 삭제 후 새로 저장
        await supabase.from('po_parse_lines').delete().eq('purchase_order_id', po_id);
        if (lines.length > 0) {
            const dbLines = lines.map((l, i) => ({
                purchase_order_id: po_id,
                line_number: l.line_number || i + 1,
                raw_description: l.description,
                parsed_description: l.description,
                raw_color: l.color,
                parsed_color: l.color,
                raw_quantity: l.quantity,
                parsed_quantity: Number(l.quantity) || 0,
                raw_unit_price: l.unit_price,
                parsed_unit_price: Number(l.unit_price) || 0,
                raw_unit: l.unit,
                parsed_unit: l.unit || 'YD',
                raw_delivery_date: l.delivery_date,
                parsed_delivery_date: l.delivery_date,
                parsed_destination: l.destination,
                parsed_item_code: l.item_code,
                line_status: 'PARSED',
            }));
            await supabase.from('po_parse_lines').insert(dbLines);
        }

        // PO 상태 업데이트
        await supabase
            .from('purchase_orders')
            .update({
                status: 'PARSED',
                parse_method: 'LLM',
                parse_confidence: confidence,
                total_lines: lines.length,
            })
            .eq('id', po_id);

        await supabase.from('po_parse_history').insert({
            purchase_order_id: po_id,
            action: 'PARSED',
            parse_method: 'LLM',
            total_lines: lines.length,
            confidence_avg: confidence,
        });

        return new Response(
            JSON.stringify({
                success: true,
                total_lines: lines.length,
                confidence,
                po_number: (parsedResult as Record<string, unknown>).po_number,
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
