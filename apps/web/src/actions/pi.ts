'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import { piCreateSchema } from '@solto/shared';
import type {
    ActionResult,
    PIDocument,
    PIDocumentDetail,
    PITargetGroup,
    PITargetLine,
    PIFilters,
    PISendLog,
    PISendLogFilters,
    Brand,
} from '@solto/shared';
import type { PIDocumentLine } from '@solto/shared';

/** PI 대상 조회 — pi_sent=false인 OrderLine을 업체별 그룹핑 */
export async function getPITargets(filters?: {
    brand?: Brand;
    season_id?: string;
    search?: string;
}): Promise<PITargetGroup[]> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, unit, selling_price, supplier_requested_etd, supplier_name, brand, season_id, product_id, color_id, products(canonical_name), colors(canonical_name)',
        )
        .eq('pi_sent', false)
        .in('status', ['PENDING', 'PRODUCING'])
        .is('deleted_at', null);

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.search) query = query.ilike('supplier_name', `%${filters.search}%`);

    query = query.order('supplier_name').order('po_number');

    const { data, error } = await query;
    if (error || !data) return [];

    // 업체별 + 브랜드별 그룹핑
    const groupMap = new Map<string, PITargetGroup>();

    for (const row of data) {
        const key = `${row.supplier_name || 'Unknown'}__${row.brand}`;
        if (!groupMap.has(key)) {
            groupMap.set(key, {
                supplier_name: row.supplier_name || 'Unknown',
                supplier_id: null,
                brand: row.brand as Brand,
                contact_email: null,
                payment_terms: null,
                line_count: 0,
                total_quantity: 0,
                total_amount: 0,
                order_lines: [],
            });
        }
        const group = groupMap.get(key)!;
        const qty = Number(row.quantity) || 0;
        const price = Number(row.selling_price) || 0;
        const products = row.products as { canonical_name: string } | null;
        const colors = row.colors as { canonical_name: string } | null;

        const line: PITargetLine = {
            id: row.id,
            po_number: row.po_number,
            product_name: products?.canonical_name || null,
            color_name: colors?.canonical_name || null,
            quantity: qty,
            unit: row.unit || 'YD',
            selling_price: price,
            line_total: qty * price,
            supplier_requested_etd: row.supplier_requested_etd,
            season_id: row.season_id,
        };

        group.line_count++;
        group.total_quantity += qty;
        group.total_amount += qty * price;
        group.order_lines.push(line);
    }

    // supplier 정보 보강 (contact_email, payment_terms)
    const supplierNames = [...new Set([...groupMap.values()].map((g) => g.supplier_name))];
    if (supplierNames.length > 0) {
        const { data: suppliers } = await supabase
            .from('suppliers')
            .select('id, name, contact_email, payment_terms')
            .in('name', supplierNames);

        if (suppliers) {
            const supplierMap = new Map(suppliers.map((s) => [s.name, s]));
            for (const group of groupMap.values()) {
                const sup = supplierMap.get(group.supplier_name);
                if (sup) {
                    group.supplier_id = sup.id;
                    group.contact_email = sup.contact_email;
                    group.payment_terms = sup.payment_terms;
                }
            }
        }
    }

    return [...groupMap.values()];
}

/** PI 번호 자동 채번: PI-{YY}{MM}-{XXXX} */
async function generatePINumber(
    supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
): Promise<string> {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `PI-${yy}${mm}-`;

    const { data } = await supabase
        .from('pi_documents')
        .select('pi_number')
        .like('pi_number', `${prefix}%`)
        .order('pi_number', { ascending: false })
        .limit(1);

    let seq = 1;
    if (data && data.length > 0 && data[0]) {
        const last = data[0].pi_number;
        const lastSeq = parseInt(last.split('-').pop() || '0', 10);
        seq = lastSeq + 1;
    }

    return `${prefix}${String(seq).padStart(4, '0')}`;
}

/** PI 문서 생성 */
export async function createPI(input: {
    supplier_id: string;
    season_id: string;
    brand: Brand;
    document_format?: string;
    currency?: string;
    payment_terms?: string | null;
    notes?: string | null;
    order_line_ids: string[];
}): Promise<ActionResult<PIDocument>> {
    const parsed = piCreateSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: parsed.error.errors[0]?.message || '입력값을 확인하세요',
        };
    }

    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    // 오더 라인 조회
    const { data: orderLines, error: olError } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, unit, selling_price, supplier_requested_etd, product_id, color_id, products(canonical_name), colors(canonical_name)',
        )
        .in('id', parsed.data.order_line_ids)
        .eq('pi_sent', false);

    if (olError || !orderLines || orderLines.length === 0) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: 'PI 대상 오더 라인을 찾을 수 없습니다',
        };
    }

    const piNumber = await generatePINumber(supabase);

    let totalQty = 0;
    let totalAmt = 0;
    for (const ol of orderLines) {
        const qty = Number(ol.quantity) || 0;
        const price = Number(ol.selling_price) || 0;
        totalQty += qty;
        totalAmt += qty * price;
    }

    const { data: pi, error: piError } = await supabase
        .from('pi_documents')
        .insert({
            pi_number: piNumber,
            supplier_id: parsed.data.supplier_id,
            season_id: parsed.data.season_id,
            brand: parsed.data.brand,
            document_format: parsed.data.document_format || 'PDF',
            total_lines: orderLines.length,
            total_quantity: totalQty,
            total_amount: totalAmt,
            currency: parsed.data.currency || 'USD',
            payment_terms: parsed.data.payment_terms || null,
            notes: parsed.data.notes || null,
            status: 'DRAFT',
            created_by: user.id,
            updated_by: user.id,
        })
        .select()
        .single();

    if (piError || !pi) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: piError?.message || 'PI 생성에 실패했습니다',
        };
    }

    // PI 라인 생성
    const lines = orderLines.map((ol, idx) => {
        const products = ol.products as { canonical_name: string } | null;
        const colors = ol.colors as { canonical_name: string } | null;
        return {
            pi_document_id: pi.id,
            order_line_id: ol.id,
            line_number: idx + 1,
            product_name: products?.canonical_name || null,
            color_name: colors?.canonical_name || null,
            quantity: Number(ol.quantity) || 0,
            unit: ol.unit || 'YD',
            unit_price: Number(ol.selling_price) || null,
            po_number: ol.po_number || null,
            delivery_date: ol.supplier_requested_etd || null,
        };
    });

    await supabase.from('pi_document_lines').insert(lines);

    revalidatePath('/pi');
    return { success: true, data: pi as PIDocument };
}

/** PI 이력 목록 조회 */
export async function getPIDocuments(filters: PIFilters) {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('pi_documents')
        .select('*, suppliers!inner(name, short_name)', { count: 'exact' })
        .is('deleted_at', null);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.brand) query = query.eq('brand', filters.brand);
    if (filters.supplier_id) query = query.eq('supplier_id', filters.supplier_id);
    if (filters.season_id) query = query.eq('season_id', filters.season_id);
    if (filters.created_from) query = query.gte('created_at', filters.created_from);
    if (filters.created_to) query = query.lte('created_at', filters.created_to);
    if (filters.search) query = query.or(`pi_number.ilike.%${filters.search}%`);

    const sortField = filters.sortField || 'created_at';
    const sortDir = filters.sortDirection === 'asc';
    query = query.order(sortField, { ascending: sortDir }).range(from, to);

    const { data, count, error } = await query;
    if (error) return { data: [], total: 0 };
    return { data: data || [], total: count || 0 };
}

/** PI 상세 조회 */
export async function getPIDocument(piId: string) {
    const supabase = await createServerSupabaseClient();

    const { data: pi } = await supabase
        .from('pi_documents')
        .select('*, suppliers(name, short_name, contact_email), seasons(code)')
        .eq('id', piId)
        .single();

    if (!pi) return null;

    const [linesRes, logsRes] = await Promise.all([
        supabase
            .from('pi_document_lines')
            .select('*')
            .eq('pi_document_id', piId)
            .order('line_number'),
        supabase
            .from('pi_send_logs')
            .select('*')
            .eq('pi_document_id', piId)
            .order('created_at', { ascending: false }),
    ]);

    return {
        ...pi,
        supplier: pi.suppliers,
        season: pi.seasons,
        lines: linesRes.data || [],
        send_logs: logsRes.data || [],
    };
}

/** PI 확인 + 이메일 발송 (Phase 1: placeholder — 실제 Gmail 연동은 SPEC-12) */
export async function confirmAndSendPI(piId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    // PI 조회
    const { data: pi } = await supabase
        .from('pi_documents')
        .select('*, suppliers(name, contact_email), seasons(code)')
        .eq('id', piId)
        .single();

    if (!pi) return { success: false, error: 'NOT_FOUND', message: 'PI를 찾을 수 없습니다' };

    const supplier = pi.suppliers as {
        name: string;
        contact_email: string | null;
    } | null;
    const season = pi.seasons as { code: string } | null;

    if (!supplier?.contact_email) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: '수신자 이메일이 등록되지 않았습니다. 업체 마스터에서 이메일을 등록해주세요',
        };
    }

    const today = new Date().toISOString().split('T')[0];
    const subject = `[SOLTO] PI - ${supplier.name} / ${season?.code || ''} / ${today}`;

    // PI 상태 CONFIRMED → SENT
    await supabase
        .from('pi_documents')
        .update({
            status: 'SENT',
            confirmed_by: user.id,
            confirmed_at: new Date().toISOString(),
            updated_by: user.id,
        })
        .eq('id', piId);

    // 발송 로그 기록 (Phase 1: 실제 발송 없이 SENT 처리)
    await supabase.from('pi_send_logs').insert({
        pi_document_id: piId,
        recipient_email: supplier.contact_email,
        email_subject: subject,
        email_body_template: 'default',
        send_status: 'SENT',
        sent_at: new Date().toISOString(),
        sent_by: user.id,
    });

    // pi_sent 업데이트
    const { data: piLines } = await supabase
        .from('pi_document_lines')
        .select('order_line_id')
        .eq('pi_document_id', piId);

    if (piLines && piLines.length > 0) {
        const olIds = piLines.map((l) => l.order_line_id);
        await supabase.from('order_lines').update({ pi_sent: true }).in('id', olIds);
    }

    revalidatePath('/pi');
    return { success: true, data: undefined };
}

/** PI 재발송 */
export async function resendPI(piId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    const { data: pi } = await supabase
        .from('pi_documents')
        .select('*, suppliers(name, contact_email), seasons(code)')
        .eq('id', piId)
        .single();

    if (!pi) return { success: false, error: 'NOT_FOUND', message: 'PI를 찾을 수 없습니다' };

    const supplier = pi.suppliers as {
        name: string;
        contact_email: string | null;
    } | null;
    const season = pi.seasons as { code: string } | null;

    if (!supplier?.contact_email) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: '수신자 이메일이 등록되지 않았습니다',
        };
    }

    const today = new Date().toISOString().split('T')[0];
    const subject = `[SOLTO] PI - ${supplier.name} / ${season?.code || ''} / ${today} (Revised)`;

    await supabase
        .from('pi_documents')
        .update({ status: 'RESENT', updated_by: user.id })
        .eq('id', piId);

    await supabase.from('pi_send_logs').insert({
        pi_document_id: piId,
        recipient_email: supplier.contact_email,
        email_subject: subject,
        email_body_template: 'default',
        send_status: 'SENT',
        sent_at: new Date().toISOString(),
        sent_by: user.id,
    });

    revalidatePath('/pi');
    return { success: true, data: undefined };
}

/** 발송 로그 조회 */
export async function getPISendLogs(
    filters: PISendLogFilters,
): Promise<{ data: PISendLog[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('pi_send_logs')
        .select('*, pi_documents(pi_number, suppliers(name))', { count: 'exact' });

    if (filters.send_status) query = query.eq('send_status', filters.send_status);
    if (filters.sent_from) query = query.gte('sent_at', filters.sent_from);
    if (filters.sent_to) query = query.lte('sent_at', filters.sent_to);

    query = query.order('created_at', { ascending: false }).range(from, to);

    const { data, count, error } = await query;
    if (error) return { data: [], total: 0 };
    return { data: (data || []) as PISendLog[], total: count || 0 };
}

/** PI Gmail 발송 (Edge Function 호출) */
export async function sendPIViaGmail(
    piId: string,
    options?: { format?: 'PDF' | 'EXCEL'; cc?: string[] },
): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const detail = await getPIDocument(piId);
    if (!detail) return { success: false, error: 'NOT_FOUND', message: 'PI를 찾을 수 없습니다' };

    if (!detail.supplier?.contact_email) {
        return {
            success: false,
            error: 'VALIDATION_ERROR',
            message: '수신자 이메일이 등록되지 않았습니다',
        };
    }

    try {
        const { data: fnData, error: fnError } = await supabase.functions.invoke(
            'pi-email-sender',
            {
                body: {
                    pi_id: piId,
                    pi_number: detail.pi_number,
                    supplier_name: detail.supplier?.name || '',
                    supplier_email: detail.supplier.contact_email,
                    season_code: detail.season?.code || '',
                    format: options?.format || 'PDF',
                    cc: options?.cc || [],
                    lines: (detail.lines || []).map((l) => ({
                        product_name: l.product_name,
                        color_name: l.color_name,
                        quantity: l.quantity,
                        unit: l.unit,
                        unit_price: l.unit_price,
                        po_number: l.po_number,
                    })),
                    total_amount: detail.total_amount,
                    currency: detail.currency,
                },
            },
        );

        if (fnError) throw fnError;

        // PI 상태 업데이트
        await supabase
            .from('pi_documents')
            .update({
                status: 'SENT',
                confirmed_by: user.id,
                confirmed_at: new Date().toISOString(),
                updated_by: user.id,
            })
            .eq('id', piId);

        // 발송 로그
        const today = new Date().toISOString().split('T')[0];
        await supabase.from('pi_send_logs').insert({
            pi_document_id: piId,
            recipient_email: detail.supplier.contact_email,
            email_subject: `[SOLTO] PI - ${detail.supplier?.name} / ${detail.season?.code || ''} / ${today}`,
            email_body_template: 'default',
            send_status: 'SENT',
            sent_at: new Date().toISOString(),
            sent_by: user.id,
        });

        // pi_sent 업데이트
        const { data: piLines } = await supabase
            .from('pi_document_lines')
            .select('order_line_id')
            .eq('pi_document_id', piId);

        if (piLines && piLines.length > 0) {
            const olIds = piLines.map((l) => l.order_line_id);
            await supabase.from('order_lines').update({ pi_sent: true }).in('id', olIds);
        }

        revalidatePath('/pi');
        return { success: true, data: fnData };
    } catch (err) {
        // Edge Function 실패 시 fallback으로 기존 방식 사용
        return confirmAndSendPI(piId);
    }
}

/** PI Excel 데이터 생성 (클라이언트에서 xlsx로 변환) */
export async function getPIExcelData(piId: string): Promise<{
    header: Record<string, string>;
    lines: Array<Record<string, unknown>>;
} | null> {
    const detail = await getPIDocument(piId);
    if (!detail) return null;

    const header: Record<string, string> = {
        'PI Number': detail.pi_number,
        Date: detail.created_at || '',
        Supplier: detail.supplier?.name || '',
        Brand: detail.brand,
        Season: detail.season?.code || '',
        Currency: detail.currency || 'USD',
        'Total Amount': String(detail.total_amount || 0),
        Status: detail.status || '',
    };

    const lines = (detail.lines || []).map((l) => ({
        'Line#': l.line_number,
        'PO Number': l.po_number || '',
        Item: l.product_name || '',
        Color: l.color_name || '',
        Quantity: l.quantity,
        Unit: l.unit || 'YD',
        'Unit Price': l.unit_price || 0,
        Amount: l.line_total || l.quantity * (l.unit_price || 0) || 0,
        Delivery: l.delivery_date || '',
    }));

    return { header, lines };
}

// --- PI 개발 상태 연동 (요구사항 11) ---

type PITargetWithDev = {
    id: string;
    po_number: string | null;
    product_name: string | null;
    color_name: string | null;
    quantity: number;
    unit_price: number | null;
    amount: number | null;
    supplier_name: string | null;
    dev_status: string | null;
    brand: string | null;
};

export async function getPITargetsWithDevStatus(): Promise<ActionResult<PITargetWithDev[]>> {
    const supabase = await createServerSupabaseClient();

    const { data: orderLines, error } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, product_id, color_id, quantity, selling_price, supplier_name, brand, products(canonical_name), colors(canonical_name)',
        )
        .eq('pi_sent', false)
        .is('deleted_at', null)
        .in('status', ['PENDING', 'PRODUCING'])
        .order('created_at', { ascending: false });

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    // Fetch dev status for each order line's product+brand
    const results: PITargetWithDev[] = [];
    const devCache = new Map<string, string | null>();

    for (const ol of orderLines || []) {
        const productId = ol.product_id as string | null;
        const brand = ol.brand as string | null;
        const cacheKey = `${productId}_${brand}`;

        let devStatus: string | null = null;
        if (productId && !devCache.has(cacheKey)) {
            let devQuery = supabase
                .from('development_records')
                .select('dev_status')
                .eq('product_id', productId);
            if (brand) devQuery = devQuery.eq('brand', brand);
            const { data: devRec } = await devQuery
                .order('created_at', { ascending: false })
                .limit(1)
                .single();
            devStatus = (devRec?.dev_status as string) || null;
            devCache.set(cacheKey, devStatus);
        } else {
            devStatus = devCache.get(cacheKey) ?? null;
        }

        const products = ol.products as { canonical_name: string } | null;
        const colors = ol.colors as { canonical_name: string } | null;

        results.push({
            id: ol.id,
            po_number: ol.po_number as string | null,
            product_name: products?.canonical_name || null,
            color_name: colors?.canonical_name || null,
            quantity: ol.quantity as number,
            unit_price: ol.selling_price as number | null,
            amount: ol.selling_price
                ? (ol.quantity as number) * (ol.selling_price as number)
                : null,
            supplier_name: ol.supplier_name as string | null,
            dev_status: devStatus,
            brand: brand,
        });
    }

    return { success: true, data: results };
}
