'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import { purchaseOrderCreateSchema, parseLineUpdateSchema } from '@solto/shared';
import type {
    ActionResult,
    PurchaseOrder,
    POParseLine,
    POFilters,
    FieldMapping,
    SpecialRules,
} from '@solto/shared';

export async function uploadPO(formData: FormData): Promise<ActionResult<PurchaseOrder>> {
    const raw = {
        po_number: formData.get('po_number') as string,
        supplier_id: formData.get('supplier_id') as string,
        season_id: formData.get('season_id') as string,
        brand: formData.get('brand') as string,
        received_date: formData.get('received_date') as string,
        po_date: (formData.get('po_date') as string) || null,
        currency: (formData.get('currency') as string) || 'USD',
        notes: (formData.get('notes') as string) || null,
    };

    const parsed = purchaseOrderCreateSchema.safeParse(raw);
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

    // 파일 업로드 처리
    const file = formData.get('file') as File | null;
    let storagePath: string | null = null;

    if (file && file.size > 0) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const timestamp = now.getTime();
        const ext = file.name.split('.').pop() || 'bin';
        storagePath = `po/${year}/${month}/${parsed.data.po_number}_${timestamp}.${ext}`;

        const { error: uploadError } = await supabase.storage
            .from('solto-files')
            .upload(storagePath, file);

        if (uploadError) {
            return {
                success: false,
                error: 'INTERNAL_ERROR',
                message: '파일 업로드에 실패했습니다',
            };
        }
    }

    const { data: po, error } = await supabase
        .from('purchase_orders')
        .insert({
            ...parsed.data,
            source_type: 'UPLOAD' as const,
            status: 'RECEIVED' as const,
            created_by: user.id,
            updated_by: user.id,
        })
        .select()
        .single();

    if (error || !po) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: error?.message || 'PO 생성에 실패했습니다',
        };
    }

    // 파일 메타데이터 저장
    if (storagePath && file) {
        await supabase.from('file_attachments').insert({
            entity_type: 'purchase_order',
            entity_id: po.id,
            storage_path: storagePath,
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type || 'application/octet-stream',
            uploaded_by: user.id,
        });
    }

    revalidatePath('/po');
    return { success: true, data: po as PurchaseOrder };
}

export async function getPurchaseOrders(
    filters: POFilters,
): Promise<{ data: PurchaseOrder[]; total: number }> {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('purchase_orders')
        .select('*, suppliers!inner(name, short_name)', { count: 'exact' })
        .is('deleted_at', null);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.brand) query = query.eq('brand', filters.brand);
    if (filters.supplier_id) query = query.eq('supplier_id', filters.supplier_id);
    if (filters.season_id) query = query.eq('season_id', filters.season_id);
    if (filters.parse_method) query = query.eq('parse_method', filters.parse_method);
    if (filters.received_date_from) query = query.gte('received_date', filters.received_date_from);
    if (filters.received_date_to) query = query.lte('received_date', filters.received_date_to);
    if (filters.search) {
        query = query.or(`po_number.ilike.%${filters.search}%`);
    }

    const sortField = filters.sortField || 'received_date';
    const sortDir = filters.sortDirection === 'asc';
    query = query.order(sortField, { ascending: sortDir }).range(from, to);

    const { data, count, error } = await query;
    if (error) return { data: [], total: 0 };
    return { data: (data || []) as PurchaseOrder[], total: count || 0 };
}

export async function getPurchaseOrder(poId: string) {
    const supabase = await createServerSupabaseClient();

    const { data: po } = await supabase
        .from('purchase_orders')
        .select('*, suppliers(name, short_name), seasons(code)')
        .eq('id', poId)
        .single();

    if (!po) return null;

    const [linesRes, historyRes, filesRes] = await Promise.all([
        supabase
            .from('po_parse_lines')
            .select('*')
            .eq('purchase_order_id', poId)
            .order('line_number'),
        supabase
            .from('po_parse_history')
            .select('*')
            .eq('purchase_order_id', poId)
            .order('performed_at', { ascending: false }),
        supabase
            .from('file_attachments')
            .select('*')
            .eq('entity_type', 'purchase_order')
            .eq('entity_id', poId)
            .is('deleted_at', null),
    ]);

    return {
        ...po,
        supplier: po.suppliers,
        season: po.seasons,
        parse_lines: linesRes.data || [],
        parse_history: historyRes.data || [],
        files: filesRes.data || [],
    };
}

export async function updateParseLine(
    lineId: string,
    data: Record<string, unknown>,
): Promise<ActionResult<POParseLine>> {
    const parsed = parseLineUpdateSchema.safeParse(data);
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

    const { data: line, error } = await supabase
        .from('po_parse_lines')
        .update({
            ...parsed.data,
            line_status: 'MODIFIED',
            modified_by: user.id,
            modified_at: new Date().toISOString(),
        })
        .eq('id', lineId)
        .select()
        .single();

    if (error || !line) {
        return { success: false, error: 'INTERNAL_ERROR', message: '라인 수정에 실패했습니다' };
    }

    return { success: true, data: line as POParseLine };
}

export async function approveAllLines(
    poId: string,
): Promise<ActionResult<{ orderLinesCreated: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    // 모든 파싱 라인 승인
    const { data: lines, error: updateError } = await supabase
        .from('po_parse_lines')
        .update({ line_status: 'APPROVED' })
        .eq('purchase_order_id', poId)
        .in('line_status', ['PARSED', 'MODIFIED'])
        .select();

    if (updateError) {
        return { success: false, error: 'INTERNAL_ERROR', message: '승인 처리에 실패했습니다' };
    }

    // PO 상태 업데이트
    const { data: po } = await supabase
        .from('purchase_orders')
        .select('po_number, brand, season_id')
        .eq('id', poId)
        .single();

    // OrderLine 생성
    let created = 0;
    if (lines && po && po.season_id) {
        for (const line of lines) {
            const { error: olError } = await supabase.from('order_lines').insert({
                po_number: po.po_number,
                brand: po.brand,
                season_id: po.season_id as string,
                product_id: line.matched_product_id,
                color_id: line.matched_color_id,
                quantity: line.parsed_quantity ?? 0,
                selling_price: line.parsed_unit_price,
                unit: line.parsed_unit || 'YD',
                supplier_requested_etd: line.parsed_delivery_date,
                destination: line.parsed_destination,
                item_code: line.parsed_item_code,
                comments: line.parsed_description,
                created_by: user.id,
                updated_by: user.id,
            });
            if (!olError) created++;
        }
    }

    // PO 상태 CONFIRMED
    await supabase
        .from('purchase_orders')
        .update({
            status: 'CONFIRMED',
            confirmed_by: user.id,
            confirmed_at: new Date().toISOString(),
            updated_by: user.id,
        })
        .eq('id', poId);

    // 이력 기록
    await supabase.from('po_parse_history').insert({
        purchase_order_id: poId,
        action: 'APPROVED',
        total_lines: lines?.length || 0,
        performed_by: user.id,
    });

    revalidatePath('/po');
    return { success: true, data: { orderLinesCreated: created } };
}

export async function approveSelectedLines(
    poId: string,
    lineIds: string[],
): Promise<ActionResult<{ orderLinesCreated: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    const { error } = await supabase
        .from('po_parse_lines')
        .update({ line_status: 'APPROVED' })
        .in('id', lineIds);

    if (error) {
        return { success: false, error: 'INTERNAL_ERROR', message: '선택 승인에 실패했습니다' };
    }

    revalidatePath('/po');
    return { success: true, data: { orderLinesCreated: lineIds.length } };
}

export async function rejectAndReparse(poId: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    // 기존 파싱 라인 삭제
    await supabase.from('po_parse_lines').delete().eq('purchase_order_id', poId);

    // PO 상태 되돌리기
    await supabase
        .from('purchase_orders')
        .update({
            status: 'RECEIVED',
            parse_method: null,
            parse_confidence: null,
            updated_by: user.id,
        })
        .eq('id', poId);

    // 이력 기록
    await supabase.from('po_parse_history').insert({
        purchase_order_id: poId,
        action: 'REJECTED',
        performed_by: user.id,
    });

    revalidatePath('/po');
    return { success: true, data: undefined };
}

export async function getPOParseHistory(poId: string) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
        .from('po_parse_history')
        .select('*')
        .eq('purchase_order_id', poId)
        .order('performed_at', { ascending: false });
    return data || [];
}

/** 템플릿 기반 PO 파싱 실행 */
export async function parsePOWithTemplate(
    poId: string,
    templateId: string,
): Promise<ActionResult<{ total_lines: number; confidence: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    const startTime = Date.now();

    // PO 조회
    const { data: po } = await supabase.from('purchase_orders').select('*').eq('id', poId).single();
    if (!po) return { success: false, error: 'NOT_FOUND', message: 'PO를 찾을 수 없습니다' };

    // 템플릿 조회
    const { data: template } = await supabase
        .from('po_parse_templates')
        .select('*')
        .eq('id', templateId)
        .single();
    if (!template)
        return { success: false, error: 'NOT_FOUND', message: '템플릿을 찾을 수 없습니다' };

    // 첨부 파일 조회
    const { data: files } = await supabase
        .from('file_attachments')
        .select('*')
        .eq('entity_type', 'purchase_order')
        .eq('entity_id', poId)
        .is('deleted_at', null)
        .order('uploaded_at', { ascending: false })
        .limit(1);

    if (!files || files.length === 0) {
        return { success: false, error: 'NOT_FOUND', message: '첨부 파일이 없습니다' };
    }

    const fileRecord = files[0]!;

    // 파일 다운로드
    const { data: fileData, error: dlError } = await supabase.storage
        .from('solto-files')
        .download(fileRecord.storage_path);

    if (dlError || !fileData) {
        return { success: false, error: 'INTERNAL_ERROR', message: '파일 다운로드 실패' };
    }

    // 상태 업데이트: PARSING
    await supabase
        .from('purchase_orders')
        .update({ status: 'PARSING', parse_method: 'TEMPLATE', updated_by: user.id })
        .eq('id', poId);

    try {
        // Excel 파싱
        const { read, utils } = await import('xlsx');
        const arrayBuffer = await fileData.arrayBuffer();
        const workbook = read(arrayBuffer, { type: 'array' });

        const tpl = template;
        const specialRules = (tpl.special_rules || {}) as SpecialRules;

        // 시트 선택
        let sheetNames = workbook.SheetNames;
        if (specialRules.multi_sheet?.mode === 'specific' && specialRules.multi_sheet.sheets) {
            sheetNames = sheetNames.filter((n) => specialRules.multi_sheet!.sheets!.includes(n));
        }

        const { parseSheetWithTemplate } = await import('@solto/shared/utils/po-parser');
        type ParsedLine = Awaited<ReturnType<typeof parseSheetWithTemplate>>['lines'][number];

        let allLines: ParsedLine[] = [];
        let poNumber: string | null = null;
        let totalConfidence = 0;
        let sheetCount = 0;

        for (const sheetName of sheetNames) {
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) continue;

            const sheetData = utils.sheet_to_json<(string | number | null)[]>(sheet, {
                header: 1,
                defval: null,
            });

            const result = parseSheetWithTemplate(
                sheetData,
                tpl.field_mapping as FieldMapping,
                tpl.data_start_row,
                tpl.header_row,
                specialRules,
            );

            if (result.po_number && !poNumber) poNumber = result.po_number;

            // 라인 번호 연속 처리
            const offset = allLines.length;
            for (const line of result.lines) {
                line.line_number = offset + line.line_number;
            }
            allLines = allLines.concat(result.lines);
            totalConfidence += result.confidence;
            sheetCount++;
        }

        const avgConfidence = sheetCount > 0 ? Math.round(totalConfidence / sheetCount) : 0;

        // 기존 파싱 라인 삭제
        await supabase.from('po_parse_lines').delete().eq('purchase_order_id', poId);

        // 파싱 라인 저장
        if (allLines.length > 0) {
            const dbLines = allLines.map((l) => ({
                purchase_order_id: poId,
                line_number: l.line_number,
                raw_description: l.raw_description,
                raw_color: l.raw_color,
                raw_quantity: l.raw_quantity,
                raw_unit_price: l.raw_unit_price,
                raw_unit: l.raw_unit,
                raw_delivery_date: l.raw_delivery_date,
                raw_destination: l.raw_destination,
                raw_item_code: l.raw_item_code,
                parsed_description: l.parsed_description,
                parsed_color: l.parsed_color,
                parsed_quantity: l.parsed_quantity,
                parsed_unit_price: l.parsed_unit_price,
                parsed_unit: l.parsed_unit,
                parsed_delivery_date: l.parsed_delivery_date,
                parsed_destination: l.parsed_destination,
                parsed_item_code: l.parsed_item_code,
                line_status: 'PARSED',
            }));
            await supabase.from('po_parse_lines').insert(dbLines);
        }

        const totalQty = allLines.reduce((s, l) => s + (l.parsed_quantity || 0), 0);
        const duration = Date.now() - startTime;

        // PO 상태 업데이트
        await supabase
            .from('purchase_orders')
            .update({
                status: 'PARSED',
                parse_method: 'TEMPLATE',
                parse_confidence: avgConfidence,
                total_lines: allLines.length,
                total_quantity: totalQty,
                updated_by: user.id,
            })
            .eq('id', poId);

        // 파싱 이력 기록
        await supabase.from('po_parse_history').insert({
            purchase_order_id: poId,
            action: 'PARSED',
            parse_method: 'TEMPLATE',
            parse_duration_ms: duration,
            total_lines: allLines.length,
            confidence_avg: avgConfidence,
            performed_by: user.id,
        });

        revalidatePath('/po');
        revalidatePath(`/po/${poId}`);
        return {
            success: true,
            data: { total_lines: allLines.length, confidence: avgConfidence },
        };
    } catch (err) {
        // 파싱 실패 시 상태 복원
        await supabase
            .from('purchase_orders')
            .update({ status: 'RECEIVED', updated_by: user.id })
            .eq('id', poId);

        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: `파싱 실패: ${err instanceof Error ? err.message : '알 수 없는 오류'}`,
        };
    }
}

/** PO 라인 Description 정규화 자동 연동 */
export async function normalizePoDescriptions(poId: string): Promise<
    ActionResult<{
        normalized: number;
        matched: number;
        unmatched: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: lines } = await supabase
        .from('po_parse_lines')
        .select('id, raw_description, matched_product_id, matched_color_id')
        .eq('purchase_order_id', poId);

    if (!lines || lines.length === 0) {
        return { success: false, error: 'NOT_FOUND', message: '파싱 라인이 없습니다' };
    }

    let normalized = 0,
        matched = 0,
        unmatched = 0;

    for (const line of lines) {
        const rawDesc = (line.raw_description as string) || '';
        if (!rawDesc) continue;

        // 토큰 사전에서 매칭 시도
        const tokens = rawDesc.split(/[\s,/]+/).filter(Boolean);
        let productId: string | null = null;
        let colorId: string | null = null;

        for (const token of tokens) {
            // 제품 매칭
            if (!productId) {
                const { data: productMatch } = await supabase
                    .from('product_aliases')
                    .select('product_id')
                    .ilike('alias', token)
                    .limit(1);
                if (productMatch && productMatch.length > 0) {
                    productId = productMatch[0]!.product_id;
                }
            }
            // 칼라 매칭
            if (!colorId) {
                const { data: colorMatch } = await supabase
                    .from('color_aliases')
                    .select('color_id')
                    .ilike('alias', token)
                    .limit(1);
                if (colorMatch && colorMatch.length > 0) {
                    colorId = colorMatch[0]!.color_id;
                }
            }
        }

        const updateData: Record<string, unknown> = {};
        if (productId) updateData.matched_product_id = productId;
        if (colorId) updateData.matched_color_id = colorId;

        if (Object.keys(updateData).length > 0) {
            await supabase.from('po_parse_lines').update(updateData).eq('id', line.id);
            matched++;
        } else {
            unmatched++;
        }
        normalized++;
    }

    return { success: true, data: { normalized, matched, unmatched } };
}

/** 신규/기존 제품 자동 분류 */
export async function classifyPoProducts(poId: string): Promise<
    ActionResult<{
        existing: Array<{ lineId: string; productName: string; productId: string }>;
        newProducts: Array<{ lineId: string; rawDescription: string }>;
    }>
> {
    const supabase = await createServerSupabaseClient();

    const { data: lines } = await supabase
        .from('po_parse_lines')
        .select('id, raw_description, matched_product_id, matched_color_id')
        .eq('purchase_order_id', poId);

    if (!lines) return { success: false, error: 'NOT_FOUND', message: '파싱 라인이 없습니다' };

    const existing: Array<{ lineId: string; productName: string; productId: string }> = [];
    const newProducts: Array<{ lineId: string; rawDescription: string }> = [];

    for (const line of lines) {
        if (line.matched_product_id) {
            const { data: product } = await supabase
                .from('products')
                .select('canonical_name')
                .eq('id', line.matched_product_id)
                .single();
            existing.push({
                lineId: line.id,
                productName: (product?.canonical_name as string) || '-',
                productId: line.matched_product_id as string,
            });
        } else {
            newProducts.push({
                lineId: line.id,
                rawDescription: (line.raw_description as string) || '',
            });
        }
    }

    return { success: true, data: { existing, newProducts } };
}

/** G-07: Coach RMS 연동 — Coach RMS 시스템에서 PO 데이터 가져오기 */
export async function importFromCoachRMS(input: {
    rms_data: Array<{
        rms_po_number: string;
        style_number: string;
        color_code: string;
        color_name: string;
        quantity: number;
        unit: string;
        unit_price: number;
        delivery_date: string;
        factory_name?: string;
    }>;
    season_id: string;
}): Promise<ActionResult<{ imported: number; errors: string[] }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const result = { imported: 0, errors: [] as string[] };

    // Coach 업체 조회
    const { data: coachSupplier } = await supabase
        .from('suppliers')
        .select('id, name')
        .ilike('name', '%coach%')
        .limit(1)
        .single();

    for (const row of input.rms_data) {
        try {
            // 제품 매칭
            const { data: product } = await supabase
                .from('products')
                .select('id')
                .or(`canonical_name.ilike.%${row.style_number}%,aliases.cs.{${row.style_number}}`)
                .limit(1)
                .single();

            // 칼라 매칭
            const { data: color } = await supabase
                .from('colors')
                .select('id')
                .or(`canonical_name.ilike.%${row.color_name}%,code.eq.${row.color_code}`)
                .limit(1)
                .single();

            // PO 생성 또는 기존 PO에 라인 추가
            let poId: string;
            const { data: existingPO } = await supabase
                .from('purchase_orders')
                .select('id')
                .eq('po_number', row.rms_po_number)
                .single();

            if (existingPO) {
                poId = existingPO.id;
            } else {
                const { data: newPO, error: poError } = await supabase
                    .from('purchase_orders')
                    .insert({
                        po_number: row.rms_po_number,
                        supplier_id: coachSupplier?.id || null,
                        brand: 'COACH',
                        season_id: input.season_id,
                        source_type: 'RMS',
                        status: 'PARSED',
                        total_lines: 0,
                        created_by: user.id,
                    })
                    .select('id')
                    .single();

                if (poError || !newPO) {
                    result.errors.push(`PO ${row.rms_po_number}: 생성 실패`);
                    continue;
                }
                poId = newPO.id;
            }

            // 파싱 라인 생성
            const { count: existingCount } = await supabase
                .from('po_parse_lines')
                .select('*', { count: 'exact', head: true })
                .eq('purchase_order_id', poId);

            await supabase.from('po_parse_lines').insert({
                purchase_order_id: poId,
                line_number: (existingCount || 0) + 1,
                raw_description: `${row.style_number} / ${row.color_name}`,
                matched_product_id: product?.id || null,
                matched_color_id: color?.id || null,
                parsed_quantity: row.quantity,
                parsed_unit: row.unit,
                parsed_unit_price: row.unit_price,
                parsed_delivery_date: row.delivery_date,
                line_status: product && color ? 'MATCHED' : 'REVIEW',
            });

            // PO total_lines 업데이트
            const { count } = await supabase
                .from('po_parse_lines')
                .select('*', { count: 'exact', head: true })
                .eq('purchase_order_id', poId);
            await supabase
                .from('purchase_orders')
                .update({ total_lines: count || 0 })
                .eq('id', poId);

            result.imported++;
        } catch {
            result.errors.push(`RMS PO ${row.rms_po_number}: 처리 오류`);
        }
    }

    revalidatePath('/po');
    return { success: true, data: result };
}

/** G-01: Gmail API PO 자동 수집 구조 (실제 Gmail API 연동 시 확장) */
export async function collectPOFromEmail(emailId: string): Promise<ActionResult<{ poId: string }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 이메일 로그에서 첨부파일 정보 조회
    const { data: email } = await supabase
        .from('email_logs')
        .select('id, subject, from_address')
        .eq('id', emailId)
        .single();

    if (!email) return { success: false, error: 'NOT_FOUND', message: '이메일을 찾을 수 없습니다' };

    // 업체 매칭 (발신자 이메일 기반)
    const fromAddr = (email.from_address as string) || '';
    const { data: supplier } = await supabase
        .from('suppliers')
        .select('id, name')
        .ilike('contact_email', `%${fromAddr.split('@')[1] || ''}%`)
        .limit(1)
        .single();

    // PO 레코드 생성
    const { data: po, error } = await supabase
        .from('purchase_orders')
        .insert({
            po_number: `EMAIL-${Date.now()}`,
            supplier_id: supplier?.id || null,
            brand: 'MK',
            source_type: 'EMAIL',
            status: 'RECEIVED',
            total_lines: 0,
            notes: `이메일 수집: ${email.subject || ''}`,
            created_by: user.id,
        })
        .select('id')
        .single();

    if (error || !po) return { success: false, error: 'INTERNAL_ERROR', message: 'PO 생성 실패' };

    // 이메일 처리 완료 표시
    await supabase
        .from('email_logs')
        .update({
            is_processed: true,
            category: 'PO',
            linked_entity_type: 'purchase_order',
            linked_entity_id: po.id,
        })
        .eq('id', emailId);

    revalidatePath('/po');
    return { success: true, data: { poId: po.id } };
}

// --- 발주 필요 리스트 (요구사항 2) ---

import type { ReorderItem, OrderSummaryData, ECVParseResult, ECVUpload } from '@solto/shared';

export async function generateReorderList(filters?: {
    season_id?: string;
    brand?: string;
    factory_id?: string;
}): Promise<ActionResult<ReorderItem[]>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select('id, product_id, color_id, quantity, shipped_quantity, supplier_name')
        .is('deleted_at', null)
        .gt('quantity', 0);

    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.factory_id) query = query.eq('factory_id', filters.factory_id);

    const { data: lines, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!lines || lines.length === 0) return { success: true, data: [] };

    // 제품별 집계
    const productAgg = new Map<
        string,
        { product_id: string; color_id: string | null; total_qty: number }
    >();
    for (const line of lines) {
        if (!line.product_id) continue;
        const key = `${line.product_id}_${line.color_id || ''}`;
        const existing = productAgg.get(key);
        if (existing) {
            existing.total_qty += line.quantity - (line.shipped_quantity || 0);
        } else {
            productAgg.set(key, {
                product_id: line.product_id,
                color_id: line.color_id,
                total_qty: line.quantity - (line.shipped_quantity || 0),
            });
        }
    }

    const productIds = [...new Set([...productAgg.values()].map((p) => p.product_id))];
    const colorIds = [
        ...new Set(
            [...productAgg.values()].map((p) => p.color_id).filter((x): x is string => Boolean(x)),
        ),
    ];

    const { data: products } = await supabase
        .from('products')
        .select('id, canonical_name')
        .in('id', productIds.length > 0 ? productIds : ['__none__']);
    const { data: colors } = await supabase
        .from('colors')
        .select('id, canonical_name')
        .in('id', colorIds.length > 0 ? colorIds : ['__none__']);
    const { data: inventory } = await supabase
        .from('sample_inventory')
        .select('product_id, color_id, qty_meters')
        .in('product_id', productIds.length > 0 ? productIds : ['__none__']);

    const productMap = new Map((products || []).map((p) => [p.id, p.canonical_name]));
    const colorMap = new Map((colors || []).map((c) => [c.id, c.canonical_name]));
    const invMap = new Map<string, number>();
    for (const inv of inventory || []) {
        const key = `${inv.product_id}_${inv.color_id || ''}`;
        invMap.set(key, (invMap.get(key) || 0) + (inv.qty_meters || 0));
    }

    const result: ReorderItem[] = [];
    for (const [key, agg] of productAgg) {
        const stock = invMap.get(key);
        const shortage = stock !== undefined ? Math.max(0, agg.total_qty - stock) : agg.total_qty;
        const recommended = Math.max(shortage, 0); // MOQ not available in current schema

        result.push({
            product_id: agg.product_id,
            product_name: productMap.get(agg.product_id) || '-',
            color_name: colorMap.get(agg.color_id || '') || null,
            order_quantity: agg.total_qty,
            current_stock: stock ?? 0,
            shortage,
            moq: null,
            lead_time_days: null,
            recommended_order_qty: recommended,
            status: stock === undefined ? 'UNVERIFIED' : shortage > 0 ? 'NEEDED' : 'SUFFICIENT',
        });
    }

    result.sort((a, b) => b.shortage - a.shortage);
    return { success: true, data: result };
}

// --- 오더정리파일 엑셀 (요구사항 17) ---

export async function exportOrderSummary(filters?: {
    season_id?: string;
    plan_stage?: string;
    brand?: string;
}): Promise<ActionResult<OrderSummaryData[]>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, buying_price, supplier_requested_etd, status, plan_stage, product_id, color_id',
        )
        .is('deleted_at', null)
        .eq('brand', filters?.brand || 'COACH');

    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.plan_stage) query = query.eq('plan_stage', filters.plan_stage);

    const { data: lines, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!lines || lines.length === 0) return { success: true, data: [] };

    const productIds = [
        ...new Set(lines.map((l) => l.product_id).filter((x): x is string => Boolean(x))),
    ];
    const colorIds = [
        ...new Set(lines.map((l) => l.color_id).filter((x): x is string => Boolean(x))),
    ];
    const { data: products } = await supabase
        .from('products')
        .select('id, canonical_name')
        .in('id', productIds.length > 0 ? productIds : ['__none__']);
    const { data: colors } = await supabase
        .from('colors')
        .select('id, canonical_name')
        .in('id', colorIds.length > 0 ? colorIds : ['__none__']);
    const productMap = new Map((products || []).map((p) => [p.id, p.canonical_name]));
    const colorMap = new Map((colors || []).map((c) => [c.id, c.canonical_name]));

    const result: OrderSummaryData[] = lines.map((line) => ({
        order_line_id: line.id,
        po_number: line.po_number,
        item_name: productMap.get(line.product_id || '') || '-',
        color_name: colorMap.get(line.color_id || '') || null,
        quantity: line.quantity,
        unit_price: line.buying_price,
        amount: line.buying_price ? line.quantity * line.buying_price : null,
        delivery_date: line.supplier_requested_etd,
        status: line.status,
        plan_stage: line.plan_stage,
    }));

    return { success: true, data: result };
}

// --- ECV 파일 파싱 (요구사항 23) ---

export async function parseECVFile(fileId: string): Promise<ActionResult<ECVParseResult>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: file } = await supabase
        .from('file_attachments')
        .select('storage_path, file_name')
        .eq('id', fileId)
        .single();

    if (!file) return { success: false, error: 'NOT_FOUND', message: '파일을 찾을 수 없습니다' };

    // ecv_uploads에 PENDING 상태로 기록
    const { data: upload, error: insertErr } = await supabase
        .from('ecv_uploads')
        .insert({
            file_name: file.file_name,
            file_path: file.storage_path,
            extracted_count: 0,
            status: 'PENDING',
            created_by: user.id,
        })
        .select()
        .single();

    if (insertErr || !upload)
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: insertErr?.message || 'Insert failed',
        };

    // 실제 파싱은 클라이언트에서 SheetJS로 수행 후 결과를 서버에 저장하는 패턴
    return {
        success: true,
        data: { upload_id: upload.id, extracted_count: 0, data: [] },
    };
}

export async function getECVUploadHistory(): Promise<ActionResult<ECVUpload[]>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('ecv_uploads')
        .select('id, file_name, file_id, status, error_message, created_at, created_by')
        .order('created_at', { ascending: false })
        .limit(50);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: (data || []) as ECVUpload[] };
}

// --- ECV 데이터 내보내기 (요구사항 23) ---

export async function exportECVData(
    uploadId: string,
): Promise<ActionResult<{ extracted_data: Record<string, unknown>[] }>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('ecv_uploads')
        .select('extracted_data')
        .eq('id', uploadId)
        .single();

    if (error || !data)
        return { success: false, error: 'NOT_FOUND', message: 'ECV 데이터를 찾을 수 없습니다' };

    return {
        success: true,
        data: { extracted_data: (data.extracted_data as Record<string, unknown>[]) || [] },
    };
}
