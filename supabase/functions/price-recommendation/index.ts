// SPEC-10 Task 8: AI 단가 추천 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { product_id, color_id, supplier_id, quantity } = await req.json();
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );

        // 유사 거래 검색
        let query = supabase
            .from('order_lines')
            .select('buying_price, selling_price, quantity, created_at')
            .is('deleted_at', null)
            .not('buying_price', 'is', null)
            .not('selling_price', 'is', null)
            .order('created_at', { ascending: false })
            .limit(50);

        if (product_id) query = query.eq('product_id', product_id);
        if (color_id) query = query.eq('color_id', color_id);

        const { data: similar } = await query;
        const rows = (similar || []) as Array<{
            buying_price: number;
            selling_price: number;
            quantity: number;
            created_at: string;
        }>;

        if (rows.length === 0) {
            return new Response(
                JSON.stringify({
                    success: true,
                    has_recommendation: false,
                    message: '유사 거래 데이터가 없어 추천할 수 없습니다',
                }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
            );
        }

        // 가중 평균 (최근 거래에 더 높은 가중치)
        let totalWeight = 0,
            weightedBuying = 0,
            weightedSelling = 0;
        const now = Date.now();
        for (const row of rows) {
            const age = (now - new Date(row.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30); // months
            const weight = Math.max(0.1, 1 - age * 0.1); // 최근일수록 높은 가중치
            weightedBuying += row.buying_price * weight;
            weightedSelling += row.selling_price * weight;
            totalWeight += weight;
        }

        const avgBuying = Math.round((weightedBuying / totalWeight) * 100) / 100;
        const avgSelling = Math.round((weightedSelling / totalWeight) * 100) / 100;
        const margin = avgSelling - avgBuying;
        const marginRate = avgSelling > 0 ? Math.round((margin / avgSelling) * 10000) / 100 : 0;
        const confidence = Math.min(95, 50 + rows.length * 2);

        // 역마진 경고
        const warnings: string[] = [];
        if (margin < 0) warnings.push('역마진 주의: Buying이 Selling보다 높습니다');
        if (marginRate < 5) warnings.push('마진율이 5% 미만입니다');

        return new Response(
            JSON.stringify({
                success: true,
                has_recommendation: true,
                recommended_buying: avgBuying,
                recommended_selling: avgSelling,
                margin,
                margin_rate: marginRate,
                confidence,
                based_on: rows.length,
                warnings,
                recent_prices: rows.slice(0, 5).map((r) => ({
                    buying: r.buying_price,
                    selling: r.selling_price,
                    date: r.created_at.split('T')[0],
                })),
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
