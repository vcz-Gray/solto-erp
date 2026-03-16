'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import { shipmentCreateSchema } from '@solto/shared';
import type {
    ActionResult,
    Shipment,
    ShipmentTargetLine,
    ShipmentFilters,
    Brand,
} from '@solto/shared';

/** 미출고 오더 라인 조회 (open_quantity > 0) */
export async function getShipmentTargets(filters?: {
    factory_id?: string;
    brand?: Brand;
    season_id?: string;
    search?: string;
}): Promise<ShipmentTargetLine[]> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select(
            'id, po_number, supplier_name, quantity, shipped_quantity, open_quantity, unit, buying_price, selling_price, supplier_requested_etd, factory_id, season_id, brand, product_id, color_id, products(canonical_name), colors(canonical_name)',
        )
        .is('deleted_at', null)
        .in('status', ['PENDING', 'PRODUCING'])
        .gt('open_quantity', 0);

    if (filters?.factory_id) query = query.eq('factory_id', filters.factory_id);
    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.search)
        query = query.or(
            `supplier_name.ilike.%${filters.search}%,po_number.ilike.%${filters.search}%`,
        );

    query = query.order('supplier_requested_etd', { ascending: true, nullsFirst: false });

    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((row) => {
        const products = row.products as { canonical_name: string } | null;
        const colors = row.colors as { canonical_name: string } | null;
        return {
            id: row.id,
            po_number: row.po_number,
            supplier_name: row.supplier_name,
            product_name: products?.canonical_name || null,
            color_name: colors?.canonical_name || null,
            quantity: Number(row.quantity) || 0,
            shipped_quantity: Number(row.shipped_quantity) || 0,
            open_quantity: Number(row.open_quantity) || 0,
            unit: row.unit || 'YD',
            buying_price: row.buying_price != null ? Number(row.buying_price) : null,
            selling_price: row.selling_price != null ? Number(row.selling_price) : null,
            supplier_requested_etd: row.supplier_requested_etd,
            factory_id: row.factory_id,
            season_id: row.season_id,
            brand: row.brand as Brand,
        };
    });
}

/** 인보이스 번호 자동 채번 */
async function generateInvoiceNumber(
    supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
    shipmentType: string,
    origin: string | undefined,
): Promise<string> {
    const yy = String(new Date().getFullYear()).slice(-2);
    let prefix: string;

    if (shipmentType === 'DOMESTIC') {
        prefix = 'G';
    } else if (origin && (origin.includes('베트남') || origin.toLowerCase().includes('vietnam'))) {
        prefix = 'V';
    } else {
        prefix = 'K';
    }

    const pattern = `ST-${yy}-${prefix}%`;
    const { data } = await supabase
        .from('shipments')
        .select('invoice_number')
        .like('invoice_number', pattern)
        .order('invoice_number', { ascending: false })
        .limit(1);

    let seq = 1;
    if (data && data.length > 0 && data[0]) {
        const last = data[0].invoice_number || '';
        const numPart = last.replace(`ST-${yy}-${prefix}`, '');
        seq = (parseInt(numPart, 10) || 0) + 1;
    }

    return `ST-${yy}-${prefix}${String(seq).padStart(4, '0')}`;
}

/** 출고 등록 + 확정 (한 번에 처리) */
export async function createAndConfirmShipment(input: {
    factory_id: string;
    supplier_id?: string;
    season_id: string;
    brand: Brand;
    shipment_date: string;
    ship_method?: string;
    destination?: string;
    origin?: string;
    shipment_type?: string;
    notes?: string | null;
    lines: {
        order_line_id: string;
        shipped_quantity: number;
        roll_count: number;
        weight_kg?: number;
    }[];
}): Promise<ActionResult<Shipment>> {
    const parsed = shipmentCreateSchema.safeParse(input);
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

    const d = parsed.data;
    const invoiceNumber = await generateInvoiceNumber(supabase, d.shipment_type, d.origin);

    // 오더 라인 조회
    const olIds = d.lines.map((l) => l.order_line_id);
    const { data: orderLines } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, shipped_quantity, unit, buying_price, selling_price, product_id, color_id, products(canonical_name), colors(canonical_name)',
        )
        .in('id', olIds);

    if (!orderLines || orderLines.length === 0) {
        return { success: false, error: 'INTERNAL_ERROR', message: '오더 라인을 찾을 수 없습니다' };
    }

    const olMap = new Map(orderLines.map((ol) => [ol.id, ol]));

    let totalQty = 0,
        totalRolls = 0,
        totalWeight = 0,
        totalBuying = 0,
        totalSelling = 0;
    const shipLines = d.lines.map((line, idx) => {
        const ol = olMap.get(line.order_line_id);
        const products =
            (ol as { products: { canonical_name: string } | null } | undefined)?.products ?? null;
        const colors =
            (ol as { colors: { canonical_name: string } | null } | undefined)?.colors ?? null;
        const buyPrice = ol ? Number(ol.buying_price) || 0 : 0;
        const sellPrice = ol ? Number(ol.selling_price) || 0 : 0;

        totalQty += line.shipped_quantity;
        totalRolls += line.roll_count;
        totalWeight += line.weight_kg || 0;
        totalBuying += line.shipped_quantity * buyPrice;
        totalSelling += line.shipped_quantity * sellPrice;

        return {
            order_line_id: line.order_line_id,
            line_number: idx + 1,
            product_name: products?.canonical_name || null,
            color_name: colors?.canonical_name || null,
            shipped_quantity: line.shipped_quantity,
            unit: ol?.unit || 'YD',
            roll_count: line.roll_count,
            weight_kg: line.weight_kg || 0,
            buying_unit_price: buyPrice || null,
            selling_unit_price: sellPrice || null,
            po_number: ol?.po_number || null,
        };
    });

    const docType = d.shipment_type === 'DOMESTIC' ? 'TRANSACTION_STATEMENT' : 'CI_PL';

    // Shipment 생성
    const { data: shipment, error: shipError } = await supabase
        .from('shipments')
        .insert({
            factory_id: d.factory_id,
            supplier_id: d.supplier_id || null,
            season_id: d.season_id,
            brand: d.brand,
            invoice_number: invoiceNumber,
            shipment_date: d.shipment_date,
            ship_method: d.ship_method || null,
            destination: d.destination || null,
            origin: d.origin || null,
            shipment_type: d.shipment_type,
            document_type: docType,
            status: 'CONFIRMED',
            total_lines: shipLines.length,
            total_quantity: totalQty,
            total_rolls: totalRolls,
            total_weight_kg: totalWeight,
            total_buying_amount: totalBuying,
            total_selling_amount: totalSelling,
            confirmed_by: user.id,
            confirmed_at: new Date().toISOString(),
            notes: d.notes || null,
            created_by: user.id,
            updated_by: user.id,
        })
        .select()
        .single();

    if (shipError || !shipment) {
        return {
            success: false,
            error: 'INTERNAL_ERROR',
            message: shipError?.message || '출고 생성에 실패했습니다',
        };
    }

    // ShipmentLine 생성
    const linesWithShipmentId = shipLines.map((l) => ({ ...l, shipment_id: shipment.id }));
    await supabase.from('shipment_lines').insert(linesWithShipmentId);

    // OrderLine shipped_quantity 업데이트 + row_color 변경
    for (const line of d.lines) {
        const ol = olMap.get(line.order_line_id);
        if (!ol) continue;
        const newShipped = (Number(ol.shipped_quantity) || 0) + line.shipped_quantity;
        const totalOlQty = Number(ol.quantity) || 0;
        const newRowColor = newShipped >= totalOlQty ? 'ORANGE' : undefined;

        const updateData: { shipped_quantity: number; updated_by: string; row_color?: string } = {
            shipped_quantity: newShipped,
            updated_by: user.id,
        };
        if (newRowColor) updateData.row_color = newRowColor;

        await supabase.from('order_lines').update(updateData).eq('id', line.order_line_id);
    }

    // ── B&S 자동 생성 (출고 확정 시) + 환율 자동 환산 + AP 자동 생성 ──
    try {
        const region =
            d.origin?.includes('베트남') || d.origin?.toLowerCase().includes('vietnam')
                ? 'VIETNAM'
                : 'KOREA';
        const category = d.shipment_type === 'SAMPLE' ? 'SAMPLE' : 'BULK';

        // 공급업체 이름 조회
        let supplierName: string | null = null;
        if (d.supplier_id) {
            const { data: sup } = await supabase
                .from('suppliers')
                .select('name')
                .eq('id', d.supplier_id)
                .single();
            supplierName = sup?.name || null;
        }

        // 환율 자동 조회 (USD→KRW)
        let exchangeRateId: string | null = null;
        let exchangeRate: number | null = null;
        let krwBuying: number | null = null;
        let krwSelling: number | null = null;

        if (d.shipment_type !== 'DOMESTIC') {
            const { data: rateData } = await supabase
                .from('exchange_rates')
                .select('*')
                .eq('rate_date', d.shipment_date)
                .eq('from_currency', 'USD')
                .eq('to_currency', 'KRW')
                .single();

            if (rateData) {
                exchangeRateId = rateData.id;
                exchangeRate = Number(rateData.rate);
            } else {
                const { data: defaultRate } = await supabase
                    .from('exchange_rates')
                    .select('*')
                    .eq('is_default', true)
                    .eq('from_currency', 'USD')
                    .eq('to_currency', 'KRW')
                    .order('rate_date', { ascending: false })
                    .limit(1)
                    .single();
                if (defaultRate) {
                    exchangeRateId = defaultRate.id;
                    exchangeRate = Number(defaultRate.rate);
                }
            }

            if (exchangeRate) {
                krwBuying = Math.round(totalBuying * exchangeRate);
                krwSelling = Math.round(totalSelling * exchangeRate);
            }
        }

        const { data: bsRecord } = await supabase
            .from('buying_selling')
            .insert({
                shipment_id: shipment.id,
                record_type: 'OFFICIAL',
                region,
                category,
                brand: d.brand,
                supplier_name: supplierName,
                total_lines: shipLines.length,
                buying_amount: totalBuying,
                selling_amount: totalSelling,
                currency: d.shipment_type === 'DOMESTIC' ? 'KRW' : 'USD',
                exchange_rate_id: exchangeRateId,
                krw_buying_amount:
                    d.shipment_type === 'DOMESTIC' ? Math.round(totalBuying) : krwBuying,
                krw_selling_amount:
                    d.shipment_type === 'DOMESTIC' ? Math.round(totalSelling) : krwSelling,
                approval_status: 'DRAFT',
                processed_date: d.shipment_date,
                notes: `출고 ${invoiceNumber} 자동 생성`,
                created_by: user.id,
                updated_by: user.id,
            })
            .select('id')
            .single();

        if (bsRecord) {
            const bsLines = shipLines.map((sl, idx) => ({
                bs_id: bsRecord.id,
                shipment_line_id: null as string | null,
                order_line_id: d.lines[idx]?.order_line_id || null,
                line_number: idx + 1,
                product_name: sl.product_name,
                color_name: sl.color_name,
                quantity: sl.shipped_quantity,
                unit: sl.unit,
                buying_unit_price: sl.buying_unit_price,
                selling_unit_price: sl.selling_unit_price,
                po_number: sl.po_number,
            }));
            await supabase.from('buying_selling_lines').insert(bsLines);

            // ── AP (물품대) 자동 생성: 매입(PAYABLE) + 매출(RECEIVABLE) ──
            if (d.supplier_id) {
                const dueDate = new Date(d.shipment_date);
                dueDate.setDate(dueDate.getDate() + 30); // 기본 30일 결제 조건
                const dueDateStr = dueDate.toISOString().split('T')[0];

                const apRecords = [];
                if (totalBuying > 0) {
                    apRecords.push({
                        supplier_id: d.supplier_id,
                        transaction_type: 'PAYABLE',
                        shipment_id: shipment.id,
                        bs_id: bsRecord.id,
                        brand: d.brand,
                        amount: totalBuying,
                        currency: d.shipment_type === 'DOMESTIC' ? 'KRW' : 'USD',
                        exchange_rate: exchangeRate,
                        amount_krw:
                            d.shipment_type === 'DOMESTIC' ? Math.round(totalBuying) : krwBuying,
                        due_date: dueDateStr,
                        status: 'OPEN',
                        notes: `출고 ${invoiceNumber} 매입 자동 생성`,
                        created_by: user.id,
                        updated_by: user.id,
                    });
                }
                if (totalSelling > 0) {
                    apRecords.push({
                        supplier_id: d.supplier_id,
                        transaction_type: 'RECEIVABLE',
                        shipment_id: shipment.id,
                        bs_id: bsRecord.id,
                        brand: d.brand,
                        amount: totalSelling,
                        currency: d.shipment_type === 'DOMESTIC' ? 'KRW' : 'USD',
                        exchange_rate: exchangeRate,
                        amount_krw:
                            d.shipment_type === 'DOMESTIC' ? Math.round(totalSelling) : krwSelling,
                        due_date: dueDateStr,
                        status: 'OPEN',
                        notes: `출고 ${invoiceNumber} 매출 자동 생성`,
                        created_by: user.id,
                        updated_by: user.id,
                    });
                }
                if (apRecords.length > 0) {
                    await supabase.from('accounts_payable').insert(apRecords);
                }
            }
        }
    } catch {
        // B&S 생성 실패해도 출고 자체는 성공으로 처리
        console.error('B&S 자동 생성 실패 (출고는 정상 처리됨)');
    }

    revalidatePath('/shipment');
    revalidatePath('/weekly');
    revalidatePath('/bs');
    return { success: true, data: shipment as Shipment };
}

/** 출고 목록 조회 */
export async function getShipments(filters: ShipmentFilters) {
    const supabase = await createServerSupabaseClient();
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
        .from('shipments')
        .select('*, factories(name), suppliers(name, short_name)', { count: 'exact' })
        .is('deleted_at', null);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.brand) query = query.eq('brand', filters.brand);
    if (filters.factory_id) query = query.eq('factory_id', filters.factory_id);
    if (filters.supplier_id) query = query.eq('supplier_id', filters.supplier_id);
    if (filters.season_id) query = query.eq('season_id', filters.season_id);
    if (filters.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters.date_to) query = query.lte('shipment_date', filters.date_to);
    if (filters.search) query = query.or(`invoice_number.ilike.%${filters.search}%`);

    const sortField = filters.sortField || 'shipment_date';
    const sortDir = filters.sortDirection === 'asc';
    query = query.order(sortField, { ascending: sortDir }).range(from, to);

    const { data, count, error } = await query;
    if (error) return { data: [], total: 0 };
    return { data: data || [], total: count || 0 };
}

/** 출고 상세 조회 */
export async function getShipment(shipmentId: string) {
    const supabase = await createServerSupabaseClient();

    const { data: shipment } = await supabase
        .from('shipments')
        .select('*, factories(name), suppliers(name, short_name), seasons(code)')
        .eq('id', shipmentId)
        .single();

    if (!shipment) return null;

    const { data: lines } = await supabase
        .from('shipment_lines')
        .select('*')
        .eq('shipment_id', shipmentId)
        .order('line_number');

    return {
        ...shipment,
        factory: shipment.factories,
        supplier: shipment.suppliers,
        season: shipment.seasons,
        lines: lines || [],
    };
}

/** 출고 취소 */
export async function cancelShipment(shipmentId: string, reason: string): Promise<ActionResult> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인이 필요합니다' };

    // 출고 라인 조회
    const { data: lines } = await supabase
        .from('shipment_lines')
        .select('order_line_id, shipped_quantity')
        .eq('shipment_id', shipmentId);

    // shipped_quantity 복원
    if (lines) {
        for (const line of lines) {
            const { data: ol } = await supabase
                .from('order_lines')
                .select('shipped_quantity, quantity')
                .eq('id', line.order_line_id)
                .single();

            if (ol) {
                const newShipped = Math.max(
                    0,
                    (Number(ol.shipped_quantity) || 0) - Number(line.shipped_quantity),
                );
                const totalQty = Number(ol.quantity) || 0;
                const updateData: {
                    shipped_quantity: number;
                    updated_by: string;
                    row_color?: string;
                } = {
                    shipped_quantity: newShipped,
                    updated_by: user.id,
                };
                if (newShipped < totalQty) updateData.row_color = 'WHITE';
                await supabase.from('order_lines').update(updateData).eq('id', line.order_line_id);
            }
        }
    }

    // Shipment 상태 변경
    await supabase
        .from('shipments')
        .update({
            status: 'CANCELLED',
            cancel_reason: reason,
            updated_by: user.id,
        })
        .eq('id', shipmentId);

    // SPEC-04 Task 5.1: B&S 레코드 취소 처리
    await supabase
        .from('buying_selling')
        .update({ approval_status: 'CANCELLED', notes: `출고 취소: ${reason}` })
        .eq('shipment_id', shipmentId);

    // SPEC-04 Task 5.1: AP 레코드 취소 처리
    await supabase
        .from('accounts_payable')
        .update({ status: 'CANCELLED', notes: `출고 취소: ${reason}` })
        .eq('shipment_id', shipmentId);

    // SPEC-04 Task 5.3: 취소 이력 기록 (audit_logs)
    try {
        await supabase.from('audit_logs').insert({
            table_name: 'shipments',
            record_id: shipmentId,
            action: 'CANCEL',
            changed_fields: ['status'],
            user_id: user.id,
        });
    } catch {
        // audit_logs 테이블이 없어도 무시
    }

    revalidatePath('/shipment');
    return { success: true, data: undefined };
}

/** 공장별 출고 대시보드 */
export async function getShipmentDashboardByFactory(filters?: {
    date_from?: string;
    date_to?: string;
    brand?: Brand;
}): Promise<
    Array<{
        factory_id: string;
        factory_name: string;
        totalShipments: number;
        totalQuantity: number;
        totalRolls: number;
        totalBuying: number;
        totalSelling: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('shipments')
        .select(
            'factory_id, total_quantity, total_rolls, total_buying_amount, total_selling_amount, factories(name)',
        )
        .is('deleted_at', null)
        .eq('status', 'CONFIRMED');

    if (filters?.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters?.date_to) query = query.lte('shipment_date', filters.date_to);
    if (filters?.brand) query = query.eq('brand', filters.brand);

    const { data } = await query;
    const rows = data || [];

    const map = new Map<
        string,
        {
            factory_id: string;
            factory_name: string;
            totalShipments: number;
            totalQuantity: number;
            totalRolls: number;
            totalBuying: number;
            totalSelling: number;
        }
    >();

    for (const r of rows) {
        const fid = r.factory_id || '';
        if (!map.has(fid)) {
            map.set(fid, {
                factory_id: fid,
                factory_name: r.factories?.name || '-',
                totalShipments: 0,
                totalQuantity: 0,
                totalRolls: 0,
                totalBuying: 0,
                totalSelling: 0,
            });
        }
        const s = map.get(fid)!;
        s.totalShipments++;
        s.totalQuantity += r.total_quantity || 0;
        s.totalRolls += r.total_rolls || 0;
        s.totalBuying += r.total_buying_amount || 0;
        s.totalSelling += r.total_selling_amount || 0;
    }

    return Array.from(map.values()).sort((a, b) => b.totalQuantity - a.totalQuantity);
}

/** 업체별 출고 대시보드 */
export async function getShipmentDashboardBySupplier(filters?: {
    date_from?: string;
    date_to?: string;
    brand?: Brand;
}): Promise<
    Array<{
        supplier_id: string;
        supplier_name: string;
        totalShipments: number;
        totalQuantity: number;
        totalBuying: number;
        totalSelling: number;
    }>
> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('shipments')
        .select(
            'supplier_id, total_quantity, total_buying_amount, total_selling_amount, suppliers(name)',
        )
        .is('deleted_at', null)
        .eq('status', 'CONFIRMED')
        .not('supplier_id', 'is', null);

    if (filters?.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters?.date_to) query = query.lte('shipment_date', filters.date_to);
    if (filters?.brand) query = query.eq('brand', filters.brand);

    const { data } = await query;
    const rows = data || [];

    const map = new Map<
        string,
        {
            supplier_id: string;
            supplier_name: string;
            totalShipments: number;
            totalQuantity: number;
            totalBuying: number;
            totalSelling: number;
        }
    >();

    for (const r of rows) {
        if (!r.supplier_id) continue;
        if (!map.has(r.supplier_id)) {
            map.set(r.supplier_id, {
                supplier_id: r.supplier_id,
                supplier_name: r.suppliers?.name || '-',
                totalShipments: 0,
                totalQuantity: 0,
                totalBuying: 0,
                totalSelling: 0,
            });
        }
        const s = map.get(r.supplier_id)!;
        s.totalShipments++;
        s.totalQuantity += r.total_quantity || 0;
        s.totalBuying += r.total_buying_amount || 0;
        s.totalSelling += r.total_selling_amount || 0;
    }

    return Array.from(map.values()).sort((a, b) => b.totalQuantity - a.totalQuantity);
}

/** J-16: 공장 출고 데이터 수신 자동화 — 공장에서 보내는 출고 데이터를 파싱하여 자동 등록 */
export async function processFactoryShipmentData(input: {
    factory_id: string;
    data: Array<{
        po_number: string;
        product_name: string;
        color_name: string;
        quantity: number;
        roll_count: number;
        weight_kg?: number;
        shipment_date: string;
    }>;
}): Promise<ActionResult<{ matched: number; unmatched: number; errors: string[] }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const result = { matched: 0, unmatched: 0, errors: [] as string[] };

    for (const row of input.data) {
        // PO 번호로 오더라인 매칭
        const { data: orderLines } = await supabase
            .from('order_lines')
            .select('id, quantity, shipped_quantity, po_number')
            .eq('po_number', row.po_number)
            .is('deleted_at', null)
            .gt('open_quantity', 0);

        if (!orderLines || orderLines.length === 0) {
            result.unmatched++;
            result.errors.push(`PO ${row.po_number}: 매칭 오더라인 없음`);
            continue;
        }

        // 첫 번째 매칭 오더라인 사용
        const ol = orderLines[0]!;
        const remainingQty = (Number(ol.quantity) || 0) - (Number(ol.shipped_quantity) || 0);
        const shipQty = Math.min(row.quantity, remainingQty);

        if (shipQty <= 0) {
            result.errors.push(`PO ${row.po_number}: 출고 가능 잔량 없음`);
            result.unmatched++;
            continue;
        }

        // 출고 대기 데이터로 저장 (pending_factory_shipments)
        await supabase.from('pending_factory_shipments').insert({
            factory_id: input.factory_id,
            order_line_id: ol.id,
            po_number: row.po_number,
            product_name: row.product_name,
            color_name: row.color_name,
            quantity: shipQty,
            roll_count: row.roll_count,
            weight_kg: row.weight_kg || 0,
            shipment_date: row.shipment_date,
            status: 'PENDING',
            created_by: user.id,
        });

        result.matched++;
    }

    return { success: true, data: result };
}

/** J-16: 대기 중인 공장 출고 데이터 조회 */
export async function getPendingFactoryShipments(factoryId?: string): Promise<
    Array<{
        id: string;
        factory_id: string;
        factory_name: string;
        po_number: string;
        product_name: string;
        color_name: string;
        quantity: number;
        roll_count: number;
        shipment_date: string;
        status: string;
    }>
> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('pending_factory_shipments')
        .select('*, factories(name)')
        .eq('status', 'PENDING')
        .order('shipment_date', { ascending: true });

    if (factoryId) query = query.eq('factory_id', factoryId);

    const { data } = await query;
    return (data || []).map((r) => ({
        id: r.id as string,
        factory_id: r.factory_id as string,
        factory_name: (r.factories as { name: string } | null)?.name || '-',
        po_number: (r.po_number as string) || '',
        product_name: (r.product_name as string) || '',
        color_name: (r.color_name as string) || '',
        quantity: (r.quantity as number) || 0,
        roll_count: (r.roll_count as number) || 0,
        shipment_date: (r.shipment_date as string) || '',
        status: (r.status as string) || 'PENDING',
    }));
}

/** J-17: 국내 소규모 거래선 전용 간편 출고 */
export async function createDomesticSimpleShipment(input: {
    supplier_id: string;
    season_id: string;
    brand: Brand;
    shipment_date: string;
    notes?: string;
    lines: Array<{
        order_line_id: string;
        shipped_quantity: number;
        roll_count: number;
        weight_kg?: number;
    }>;
}): Promise<ActionResult<Shipment>> {
    // 국내 소규모 거래선은 간편 워크플로우 사용
    // CI/PL 대신 거래명세표 자동 생성, 택배 발송 기본
    return createAndConfirmShipment({
        factory_id: '', // 국내는 공장 없이 직접 출고
        supplier_id: input.supplier_id,
        season_id: input.season_id,
        brand: input.brand,
        shipment_date: input.shipment_date,
        ship_method: 'PARCEL', // 택배 기본
        destination: 'KOREA',
        origin: 'KOREA',
        shipment_type: 'DOMESTIC',
        notes: input.notes || '국내 소규모 거래선 간편 출고',
        lines: input.lines,
    });
}

// --- 위클리 인보이스 (요구사항 9) ---

import type {
    InvoicePreview,
    InvoiceConfirmInput,
    MaterialSelection,
    VNInvoicePreview,
    VNInvoiceConfirmInput,
    TransactionStatementPreview,
    TransactionStatementConfirm,
    ShipmentListItem,
    BookingDetailPreview,
    BookingDetailConfirm,
    PackingContractPreview,
} from '@solto/shared';

export async function generateWeeklyInvoices(filters?: {
    brand?: string;
    season_id?: string;
    supplier_name?: string;
    date_from?: string;
    date_to?: string;
}): Promise<ActionResult<InvoicePreview[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('order_lines')
        .select(
            'id, po_number, supplier_name, quantity, shipped_quantity, buying_price, selling_price, product_id, color_id',
        )
        .is('deleted_at', null)
        .gt('shipped_quantity', 0)
        .is('invoice_number', null);

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.season_id) query = query.eq('season_id', filters.season_id);
    if (filters?.supplier_name) query = query.eq('supplier_name', filters.supplier_name);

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

    // SP별 그룹핑
    const grouped = new Map<string, InvoicePreview>();
    const year = new Date().getFullYear().toString().slice(-2);
    let seq = 1;

    for (const line of lines) {
        const sp = line.supplier_name || '미지정';
        if (!grouped.has(sp)) {
            grouped.set(sp, {
                supplier_name: sp,
                invoice_number: `ST-${year}-K${String(seq++).padStart(4, '0')}`,
                lines: [],
                total_amount: 0,
                total_lines: 0,
            });
        }
        const preview = grouped.get(sp)!;
        const unitPrice = line.selling_price || 0;
        const qty = line.shipped_quantity || 0;
        preview.lines.push({
            order_line_id: line.id,
            po_number: line.po_number,
            product_name: productMap.get(line.product_id || '') || '-',
            color_name: colorMap.get(line.color_id || '') || null,
            quantity: qty,
            unit_price: unitPrice,
            amount: qty * unitPrice,
        });
        preview.total_amount += qty * unitPrice;
        preview.total_lines++;
    }

    return { success: true, data: [...grouped.values()] };
}

export async function confirmWeeklyInvoices(
    invoiceData: InvoiceConfirmInput[],
): Promise<ActionResult<{ created: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    let created = 0;
    for (const invoice of invoiceData) {
        const totalQty = invoice.lines.reduce((s, l) => s + l.quantity, 0);
        const totalAmount = invoice.lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);

        const { data: shipment, error } = await supabase
            .from('shipments')
            .insert({
                invoice_number: invoice.invoice_number,
                brand: 'MK',
                total_lines: invoice.lines.length,
                total_quantity: totalQty,
                total_selling_amount: totalAmount,
                status: 'CONFIRMED',
                confirmed_by: user.id,
                confirmed_at: new Date().toISOString(),
                created_by: user.id,
            })
            .select('id')
            .single();

        if (error || !shipment) continue;

        for (let i = 0; i < invoice.lines.length; i++) {
            const line = invoice.lines[i]!;
            await supabase.from('shipment_lines').insert({
                shipment_id: shipment.id,
                order_line_id: line.order_line_id,
                line_number: i + 1,
                shipped_quantity: line.quantity,
                selling_unit_price: line.unit_price,
                selling_amount: line.quantity * line.unit_price,
            });
            await supabase
                .from('order_lines')
                .update({ invoice_number: invoice.invoice_number })
                .eq('id', line.order_line_id);
        }
        created++;
    }

    revalidatePath('/shipment');
    return { success: true, data: { created } };
}

// --- 자재 자동 선별 (요구사항 10) ---

export async function autoSelectMaterials(
    supplierId: string,
): Promise<ActionResult<MaterialSelection[]>> {
    const supabase = await createServerSupabaseClient();
    const { data: supplier } = await supabase
        .from('suppliers')
        .select('name')
        .eq('id', supplierId)
        .single();
    if (!supplier)
        return { success: false, error: 'NOT_FOUND', message: '업체를 찾을 수 없습니다' };

    const { data: lines, error } = await supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, shipped_quantity, open_quantity, unit, buying_price, selling_price, supplier_requested_etd, order_priority, product_id, color_id',
        )
        .eq('supplier_name', supplier.name)
        .gt('open_quantity', 0)
        .in('status', ['PENDING', 'PRODUCING'])
        .is('deleted_at', null)
        .order('order_priority', { ascending: true, nullsFirst: false })
        .order('supplier_requested_etd', { ascending: true, nullsFirst: false });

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

    const result: MaterialSelection[] = lines.map((line) => ({
        order_line_id: line.id,
        po_number: line.po_number,
        product_name: productMap.get(line.product_id || '') || '-',
        color_name: colorMap.get(line.color_id || '') || null,
        open_quantity: line.open_quantity || 0,
        unit: line.unit,
        buying_price: line.buying_price,
        selling_price: line.selling_price,
        etd: line.supplier_requested_etd,
        priority: line.order_priority,
        selected: true,
    }));

    return { success: true, data: result };
}

// --- VN 인보이스 (요구사항 21) ---

export async function generateVNInvoiceBySP(filters?: {
    date_from?: string;
    date_to?: string;
    supplier_id?: string;
}): Promise<ActionResult<VNInvoicePreview[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('shipments')
        .select('id, supplier_id, invoice_number')
        .eq('origin', 'VN')
        .is('invoice_number', null);

    if (filters?.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters?.date_to) query = query.lte('shipment_date', filters.date_to);
    if (filters?.supplier_id) query = query.eq('supplier_id', filters.supplier_id);

    const { data: shipments, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!shipments || shipments.length === 0) return { success: true, data: [] };

    const shipmentIds = shipments.map((s) => s.id);
    const { data: lines } = await supabase
        .from('shipment_lines')
        .select(
            'shipment_id, id, product_name, color_name, shipped_quantity, selling_unit_price, selling_amount',
        )
        .in('shipment_id', shipmentIds);

    const supplierIds = [
        ...new Set(shipments.map((s) => s.supplier_id).filter((x): x is string => Boolean(x))),
    ];
    const { data: suppliers } = await supabase
        .from('suppliers')
        .select('id, name')
        .in('id', supplierIds.length > 0 ? supplierIds : ['__none__']);
    const supplierMap = new Map((suppliers || []).map((s) => [s.id, s.name]));

    const year = new Date().getFullYear().toString().slice(-2);
    let seq = 1;
    const grouped = new Map<string, VNInvoicePreview>();

    for (const shipment of shipments) {
        const spName = supplierMap.get(shipment.supplier_id || '') || 'SP 미지정';
        if (!grouped.has(spName)) {
            grouped.set(spName, {
                supplier_name: spName,
                invoice_number: `ST-${year}-V${String(seq++).padStart(4, '0')}`,
                lines: [],
                total_amount: 0,
            });
        }
        const preview = grouped.get(spName)!;
        const shipLines = (lines || []).filter((l) => l.shipment_id === shipment.id);
        for (const line of shipLines) {
            preview.lines.push({
                order_line_id: line.id,
                po_number: null,
                product_name: line.product_name || '-',
                color_name: line.color_name,
                quantity: line.shipped_quantity,
                unit_price: line.selling_unit_price || 0,
                amount: line.selling_amount || 0,
            });
            preview.total_amount += line.selling_amount || 0;
        }
    }

    return { success: true, data: [...grouped.values()] };
}

// --- 출고예정 리스트 (요구사항 30, 31) ---

export async function generateShipmentListByTarget(
    target: 'SIMONE' | 'PUNGKOOK',
    filters?: { season_id?: string; date_from?: string; date_to?: string },
): Promise<ActionResult<ShipmentListItem[]>> {
    const supabase = await createServerSupabaseClient();
    const targetName = target === 'SIMONE' ? '시몬느' : '풍국';

    let query = supabase
        .from('order_lines')
        .select(
            'id, po_number, quantity, open_quantity, supplier_requested_etd, factory_id, product_id, color_id',
        )
        .ilike('supplier_name', `%${targetName}%`)
        .gt('open_quantity', 0)
        .is('deleted_at', null)
        .order('supplier_requested_etd', { ascending: true, nullsFirst: false });

    if (filters?.season_id) query = query.eq('season_id', filters.season_id);

    const { data: lines, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    if (!lines || lines.length === 0) return { success: true, data: [] };

    const productIds = [
        ...new Set(lines.map((l) => l.product_id).filter((x): x is string => Boolean(x))),
    ];
    const colorIds = [
        ...new Set(lines.map((l) => l.color_id).filter((x): x is string => Boolean(x))),
    ];
    const factoryIds = [
        ...new Set(lines.map((l) => l.factory_id).filter((x): x is string => Boolean(x))),
    ];
    const { data: products } = await supabase
        .from('products')
        .select('id, canonical_name')
        .in('id', productIds.length > 0 ? productIds : ['__none__']);
    const { data: colors } = await supabase
        .from('colors')
        .select('id, canonical_name')
        .in('id', colorIds.length > 0 ? colorIds : ['__none__']);
    const { data: factories } = await supabase
        .from('factories')
        .select('id, name')
        .in('id', factoryIds.length > 0 ? factoryIds : ['__none__']);
    const productMap = new Map((products || []).map((p) => [p.id, p.canonical_name]));
    const colorMap = new Map((colors || []).map((c) => [c.id, c.canonical_name]));
    const factoryMap = new Map((factories || []).map((f) => [f.id, f.name]));

    const now = new Date();
    const result: ShipmentListItem[] = lines.map((line) => {
        let deadlineStatus: ShipmentListItem['deadline_status'] = 'UNSET';
        if (line.supplier_requested_etd) {
            const etd = new Date(line.supplier_requested_etd);
            const diff = Math.ceil((etd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (diff < 0) deadlineStatus = 'OVERDUE';
            else if (diff <= 7) deadlineStatus = 'SOON';
            else deadlineStatus = 'ON_TIME';
        }
        return {
            order_line_id: line.id,
            po_number: line.po_number,
            product_name: productMap.get(line.product_id || '') || '-',
            color_name: colorMap.get(line.color_id || '') || null,
            order_quantity: line.quantity,
            open_quantity: line.open_quantity || 0,
            etd: line.supplier_requested_etd,
            factory_name: factoryMap.get(line.factory_id || '') || null,
            deadline_status: deadlineStatus,
        };
    });

    return { success: true, data: result };
}

// --- 거래명세표 (요구사항 28, 29) ---

export async function generateTransactionStatement(
    target: 'SIMONE' | 'PUNGKOOK',
    filters?: { date_from?: string; date_to?: string; season_id?: string },
): Promise<ActionResult<TransactionStatementPreview>> {
    const supabase = await createServerSupabaseClient();
    const targetName = target === 'SIMONE' ? '시몬느' : '풍국';

    let query = supabase
        .from('shipments')
        .select('id, invoice_number, shipment_date')
        .eq('status', 'CONFIRMED')
        .ilike('supplier_id', `%${targetName}%`);

    if (filters?.date_from) query = query.gte('shipment_date', filters.date_from);
    if (filters?.date_to) query = query.lte('shipment_date', filters.date_to);

    const { data: shipments, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const shipmentIds = (shipments || []).map((s) => s.id);
    const { data: lines } = await supabase
        .from('shipment_lines')
        .select(
            'id, product_name, color_name, shipped_quantity, roll_count, weight_kg, selling_unit_price, selling_amount',
        )
        .in('shipment_id', shipmentIds.length > 0 ? shipmentIds : ['__none__']);

    const year = new Date().getFullYear().toString().slice(-2);
    const statementLines = (lines || []).map((l) => ({
        shipment_line_id: l.id,
        item_name: l.product_name || '-',
        color_name: l.color_name,
        quantity: l.shipped_quantity,
        roll_count: l.roll_count,
        meters: l.weight_kg, // meters stored in weight field for some records
        unit_price: l.selling_unit_price || 0,
        amount: l.selling_amount || 0,
    }));

    return {
        success: true,
        data: {
            target,
            statement_number: `ST-${year}-G0001`,
            statement_date: new Date().toISOString().split('T')[0]!,
            lines: statementLines,
            total_amount: statementLines.reduce((s, l) => s + l.amount, 0),
            total_quantity: statementLines.reduce((s, l) => s + l.quantity, 0),
            total_rolls: statementLines.reduce((s, l) => s + (l.roll_count || 0), 0),
        },
    };
}

// --- 부킹 디테일 (요구사항 32, 35) ---

export async function generateBookingDetail(
    type: 'PUNGKOOK' | 'FORWARDER',
    filters?: { date_from?: string; date_to?: string },
): Promise<ActionResult<BookingDetailPreview>> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select(
            'id, quantity, open_quantity, supplier_requested_etd, factory_id, product_id, color_id',
        )
        .gt('open_quantity', 0)
        .is('deleted_at', null);

    if (type === 'PUNGKOOK') {
        query = query.ilike('supplier_name', '%풍국%');
    }

    query = query.order('supplier_requested_etd', { ascending: true, nullsFirst: false });

    const { data: lines, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    const productIds = [
        ...new Set((lines || []).map((l) => l.product_id).filter((x): x is string => Boolean(x))),
    ];
    const colorIds = [
        ...new Set((lines || []).map((l) => l.color_id).filter((x): x is string => Boolean(x))),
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

    const bookingLines = (lines || []).map((l) => ({
        order_line_id: l.id,
        item_name: productMap.get(l.product_id || '') || '-',
        color_name: colorMap.get(l.color_id || '') || null,
        quantity: l.open_quantity || 0,
        roll_count: null,
        weight_kg: null,
        etd: l.supplier_requested_etd,
        destination: null,
        ship_method: null,
    }));

    return {
        success: true,
        data: {
            booking_type: type,
            booking_date: new Date().toISOString().split('T')[0]!,
            lines: bookingLines,
            total_quantity: bookingLines.reduce((s, l) => s + l.quantity, 0),
            total_rolls: 0,
            estimated_weight: 0,
        },
    };
}

// --- 패킹리스트/Contract (요구사항 33) ---

export async function generatePackingAndContract(
    shipmentId: string,
): Promise<ActionResult<PackingContractPreview>> {
    const supabase = await createServerSupabaseClient();
    const { data: shipment } = await supabase
        .from('shipments')
        .select('id, invoice_number, payment_terms')
        .eq('id', shipmentId)
        .single();

    if (!shipment)
        return { success: false, error: 'NOT_FOUND', message: '출고 건을 찾을 수 없습니다' };

    const { data: lines } = await supabase
        .from('shipment_lines')
        .select(
            'product_name, color_name, shipped_quantity, roll_count, weight_kg, selling_unit_price, selling_amount',
        )
        .eq('shipment_id', shipmentId);

    const packingLines = (lines || []).map((l) => ({
        roll_number: null,
        item_name: l.product_name || '-',
        color_name: l.color_name,
        meters: l.shipped_quantity,
        weight_kg: l.weight_kg,
    }));

    const contractItems = (lines || []).map((l) => ({
        item_name: l.product_name || '-',
        color_name: l.color_name,
        quantity: l.shipped_quantity,
        unit_price: l.selling_unit_price || 0,
        amount: l.selling_amount || 0,
    }));

    return {
        success: true,
        data: {
            shipment_id: shipmentId,
            invoice_number: shipment.invoice_number,
            packing_lines: packingLines,
            contract: {
                items: contractItems,
                payment_terms: shipment.payment_terms,
                total_amount: contractItems.reduce((s, i) => s + i.amount, 0),
            },
            total_rolls: (lines || []).reduce((s, l) => s + (l.roll_count || 0), 0),
            total_quantity: (lines || []).reduce((s, l) => s + l.shipped_quantity, 0),
            total_weight: (lines || []).reduce((s, l) => s + (l.weight_kg || 0), 0),
        },
    };
}

// --- 확정 액션들 ---

export async function confirmVNInvoice(invoiceData: {
    supplier_name: string;
    invoice_number: string;
    shipment_ids: string[];
}): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    for (const shipmentId of invoiceData.shipment_ids) {
        await supabase
            .from('shipments')
            .update({ invoice_number: invoiceData.invoice_number })
            .eq('id', shipmentId);
    }
    revalidatePath('/shipment/vn-invoice');
    return { success: true, data: undefined };
}

export async function confirmTransactionStatement(data: {
    target_company: string;
    statement_date: string;
    lines: Array<{
        shipment_line_id: string;
        item_name: string;
        color_name: string;
        quantity: number;
        unit_price: number;
    }>;
}): Promise<ActionResult<{ statement_id: string }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // Generate statement number
    const year = new Date().getFullYear().toString().slice(-2);
    const { count } = await supabase
        .from('transaction_statements')
        .select('id', { count: 'exact' })
        .ilike('statement_number', `ST-${year}-G%`);
    const seq = String((count || 0) + 1).padStart(4, '0');
    const statementNumber = `ST-${year}-G${seq}`;

    const totalAmount = data.lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);

    const { data: stmt, error } = await supabase
        .from('transaction_statements')
        .insert({
            statement_number: statementNumber,
            target: data.target_company,
            total_amount: totalAmount,
            status: 'CONFIRMED',
            created_by: user.id,
        })
        .select('id')
        .single();

    if (error || !stmt)
        return { success: false, error: 'INTERNAL_ERROR', message: error?.message || '생성 실패' };

    for (const line of data.lines) {
        await supabase.from('transaction_statement_lines').insert({
            statement_id: stmt.id,
            shipment_line_id: line.shipment_line_id,
            product_name: line.item_name,
            color_name: line.color_name,
            quantity: line.quantity,
            unit_price: line.unit_price,
            amount: line.quantity * line.unit_price,
        });
    }

    revalidatePath('/shipment/transaction-statement');
    return { success: true, data: { statement_id: stmt.id } };
}

export async function confirmBookingDetail(data: {
    booking_type: string;
    booking_date: string;
    lines: Array<{
        order_line_id: string;
        item_name: string;
        color_name: string;
        quantity: number;
        roll_count?: number;
        weight_kg?: number;
        etd?: string;
    }>;
}): Promise<ActionResult<{ booking_id: string }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const totalQty = data.lines.reduce((s, l) => s + l.quantity, 0);
    const totalRolls = data.lines.reduce((s, l) => s + (l.roll_count || 0), 0);

    const { data: booking, error } = await supabase
        .from('booking_details')
        .insert({
            booking_type: data.booking_type,
            total_rolls: totalRolls,
            total_weight: data.lines.reduce((s, l) => s + (l.weight_kg || 0), 0),
            status: 'CONFIRMED',
            created_by: user.id,
        })
        .select('id')
        .single();

    if (error || !booking)
        return { success: false, error: 'INTERNAL_ERROR', message: error?.message || '생성 실패' };

    for (const line of data.lines) {
        await supabase.from('booking_detail_lines').insert({
            booking_id: booking.id,
            order_line_id: line.order_line_id,
            product_name: line.item_name,
            color_name: line.color_name,
            quantity: line.quantity,
            rolls: line.roll_count || null,
            weight: line.weight_kg || null,
            etd: line.etd || null,
        });
    }

    revalidatePath('/shipment/booking');
    return { success: true, data: { booking_id: booking.id } };
}

export async function generateForwarderBooking(filters?: {
    date_from?: string;
    date_to?: string;
}): Promise<
    ActionResult<
        Array<{
            factory_name: string;
            etd: string;
            lines: Array<{
                order_line_id: string;
                item_name: string;
                color_name: string;
                quantity: number;
            }>;
        }>
    >
> {
    const supabase = await createServerSupabaseClient();

    let query = supabase
        .from('order_lines')
        .select(
            'id, item_code, supplier_name, factory_confirmed_etd, open_quantity, products(canonical_name), colors(canonical_name)',
        )
        .not('factory_confirmed_etd', 'is', null)
        .gt('open_quantity', 0)
        .is('deleted_at', null)
        .order('factory_confirmed_etd', { ascending: true });

    if (filters?.date_from) query = query.gte('factory_confirmed_etd', filters.date_from);
    if (filters?.date_to) query = query.lte('factory_confirmed_etd', filters.date_to);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };

    // Group by factory + ETD
    const groups = new Map<
        string,
        {
            factory_name: string;
            etd: string;
            lines: Array<{
                order_line_id: string;
                item_name: string;
                color_name: string;
                quantity: number;
            }>;
        }
    >();
    for (const ol of data || []) {
        const factory = (ol.supplier_name as string) || '미지정';
        const etd = (ol.factory_confirmed_etd as string) || '';
        const key = `${factory}_${etd}`;
        if (!groups.has(key)) groups.set(key, { factory_name: factory, etd, lines: [] });
        const products = ol.products as { canonical_name: string } | null;
        const colors = ol.colors as { canonical_name: string } | null;
        groups.get(key)!.lines.push({
            order_line_id: ol.id,
            item_name: products?.canonical_name || (ol.item_code as string) || '-',
            color_name: colors?.canonical_name || '-',
            quantity: ol.open_quantity as number,
        });
    }

    return { success: true, data: [...groups.values()] };
}
