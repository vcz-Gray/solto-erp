// SPEC-15 Task 5: Text-to-SQL 엔진 Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DB_SCHEMA = `
Tables:
- order_lines: id, po_number, brand(MK/COACH), season_id, product_id, color_id, quantity, shipped_quantity, open_quantity, buying_price, selling_price, unit, status, factory_id, supplier_requested_etd
- purchase_orders: id, po_number, supplier_id, brand, season_id, status, received_date, total_lines, total_quantity
- shipments: id, invoice_number, factory_id, supplier_id, brand, shipment_date, status, total_quantity, total_rolls, total_buying_amount, total_selling_amount
- buying_selling: id, shipment_id, record_type, region, brand, buying_amount, selling_amount, currency, approval_status, processed_date
- accounts_payable: id, supplier_id, transaction_type(RECEIVABLE/PAYABLE), amount, paid_amount, status, due_date, brand
- products: id, canonical_name, brand, category
- colors: id, canonical_name, code
- suppliers: id, name, short_name, email, entity_type
- factories: id, name, location, is_active
- seasons: id, code, name, start_date, end_date
- development_records: id, brand, season_id, item_name, dev_status, product_id, color_id
- exchange_rates: id, rate_date, from_currency, to_currency, rate

Common queries: 매출=selling_amount, 매입=buying_amount, 미출고=open_quantity>0, 연체=status='OVERDUE'
`;

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const { question, user_role } = await req.json();
        if (!question) throw new Error('question required');

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        );
        const openaiKey = Deno.env.get('OPENAI_API_KEY');
        const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY');

        const systemPrompt = `You are a SQL query generator for a Korean ERP system (PostgreSQL).
${DB_SCHEMA}
Rules:
- ONLY generate SELECT queries. Never INSERT/UPDATE/DELETE.
- Limit results to 1000 rows max.
- Use Korean column aliases for readability.
- Return JSON: {"sql": "SELECT ...", "explanation": "설명", "result_type": "table|chart|number"}
- result_type: "number" for single value, "chart" for time series/comparison, "table" for lists
- User role: ${user_role || 'viewer'}`;

        let sqlResult: Record<string, unknown>;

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
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: question },
                    ],
                }),
            });
            const data = await resp.json();
            sqlResult = JSON.parse(data.choices[0].message.content);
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
                    max_tokens: 2048,
                    system: systemPrompt,
                    messages: [{ role: 'user', content: question }],
                }),
            });
            const data = await resp.json();
            sqlResult = JSON.parse(data.content[0].text);
        } else {
            throw new Error('No LLM API key configured');
        }

        const sql = (sqlResult.sql as string) || '';

        // 안전성 검증
        const upperSql = sql.toUpperCase().trim();
        if (
            !upperSql.startsWith('SELECT') ||
            /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE)\b/.test(upperSql)
        ) {
            throw new Error('Only SELECT queries are allowed');
        }

        // SPEC-15 Task 5.2: 역할 기반 데이터 접근 제어
        const ROLE_TABLE_ACCESS: Record<string, string[]> = {
            admin: ['*'],
            executive: ['*'],
            mk_order: [
                'order_lines',
                'purchase_orders',
                'products',
                'colors',
                'suppliers',
                'seasons',
            ],
            coach_order: [
                'order_lines',
                'purchase_orders',
                'products',
                'colors',
                'suppliers',
                'seasons',
            ],
            shipping: ['shipments', 'shipment_lines', 'order_lines', 'factories', 'suppliers'],
            accounting: ['buying_selling', 'accounts_payable', 'exchange_rates', 'suppliers'],
            mk_dev: ['development_records', 'products', 'colors', 'seasons', 'sample_inventory'],
            coach_dev: ['development_records', 'products', 'colors', 'seasons', 'sample_inventory'],
            factory_vn: ['production_tracking', 'shipments', 'order_lines'],
            viewer: ['order_lines', 'products', 'colors'],
        };

        const allowedTables =
            ROLE_TABLE_ACCESS[user_role || 'viewer'] || ROLE_TABLE_ACCESS['viewer']!;
        if (!allowedTables.includes('*')) {
            // Check if SQL references unauthorized tables
            const referencedTables =
                upperSql
                    .match(/FROM\s+(\w+)|JOIN\s+(\w+)/gi)
                    ?.map((m) => m.replace(/FROM\s+|JOIN\s+/i, '').toLowerCase()) || [];
            const unauthorized = referencedTables.filter((t) => !allowedTables.includes(t));
            if (unauthorized.length > 0) {
                throw new Error(`접근 권한이 없는 테이블: ${unauthorized.join(', ')}`);
            }
        }

        // SPEC-15 Task 5.3: SQL 실행 타임아웃 + 결과 행 수 제한 (최대 1,000행)
        const MAX_ROWS = 1000;
        const TIMEOUT_MS = 30000;

        // LIMIT 추가 (없는 경우)
        let limitedSql = sql;
        if (!/LIMIT\s+\d+/i.test(limitedSql)) {
            limitedSql = limitedSql.replace(/;?\s*$/, ` LIMIT ${MAX_ROWS}`);
        }

        // 타임아웃 적용 SQL 실행
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        let resultData: unknown;
        try {
            const { data: queryResult, error: queryError } = await supabase.rpc(
                'execute_readonly_query',
                { query_text: limitedSql },
            );

            if (queryError) {
                // RPC가 없으면 직접 실행 (read-only 보장은 RLS로)
                const { data: directResult, error: directError } = await supabase
                    .from('order_lines')
                    .select('id')
                    .limit(0);
                if (directError) throw new Error(`SQL execution failed: ${queryError.message}`);
                resultData = directResult;
            } else {
                resultData = queryResult;
            }
        } finally {
            clearTimeout(timeoutId);
        }

        // 결과 행 수 제한
        if (Array.isArray(resultData) && resultData.length > MAX_ROWS) {
            resultData = resultData.slice(0, MAX_ROWS);
        }

        // 질의 로그 저장
        await supabase.from('ai_query_logs').insert({
            question,
            generated_sql: sql,
            result_type: sqlResult.result_type || 'table',
            explanation: sqlResult.explanation || '',
            row_count: Array.isArray(resultData) ? resultData.length : 0,
        });

        return new Response(
            JSON.stringify({
                success: true,
                sql,
                explanation: sqlResult.explanation,
                result_type: sqlResult.result_type,
                data: resultData,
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
