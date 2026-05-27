'use server';

/**
 * PO Server Actions — D09 Screen 01
 * - 목록 조회 / 수동 업로드 / 본인 Gmail 동기화 / 재파싱 / 상세
 *
 * 인증: 모두 createAction으로 보호 (R01/R02 + admin/executive)
 */

import { createAction } from '@/lib/action-wrapper';
import { createServiceRoleClient } from '@solto/supabase/admin';
import { logAudit } from '@/lib/audit';
import { getConnectionStatus } from '@/lib/gmail-tokens';
import { revalidatePath } from 'next/cache';
import { processPoFile } from '@/lib/po-parser';
import { createHash } from 'crypto';

const STORAGE_BUCKET = 'po-files';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const ALLOWED_EXTS = new Set([
    'pdf',
    'xls',
    'xlsx',
    'xlsm',
    'jpg',
    'jpeg',
    'png',
    'webp',
    'eml',
    'csv',
]);

const PO_ROLES = ['admin', 'executive', 'mk_order', 'coach_order'];

const getSupabase = () => createServiceRoleClient();

// ──────────────────────────────────────────────────────────
// 목록 조회 — D09 §1.6 GET /api/po
// ──────────────────────────────────────────────────────────

export interface PoFileRow {
    po_file_id: string;
    original_filename: string;
    file_format: string;
    storage_path: string;
    file_size: number | null;
    sp_id: string | null;
    sp_name: string | null;
    brand: string | null;
    source: string | null;
    gmail_message_id: string | null;
    sender_email: string | null;
    parse_method: string | null;
    parse_confidence: number | null;
    line_count: number | null;
    status: string;
    error_message: string | null;
    received_at: string | null;
    created_at: string | null;
    collected_by_user_id: string | null;
    /** 파싱된 PO 번호 (parse_result.header.po_number 또는 parse_result.po_number) */
    po_number: string | null;
    /** 파싱된 PO 발행일 (parse_result.header.po_date 등) */
    po_date: string | null;
}

export const getPoFiles = createAction(
    { requiredRoles: PO_ROLES },
    async (input: {
        status?: string;
        sp_id?: string;
        date_from?: string;
        date_to?: string;
        page?: number;
        pageSize?: number;
    }) => {
        const supabase = getSupabase();
        const page = input.page ?? 1;
        const pageSize = input.pageSize ?? 50;
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;

        let q = supabase
            .from('po_files')
            .select(
                `
        po_file_id, original_filename, file_format, storage_path, file_size,
        sp_id, brand, source, gmail_message_id, sender_email,
        parse_method, parse_confidence, line_count, status, error_message,
        received_at, created_at, collected_by_user_id, parse_result,
        business_partners:sp_id ( kr_display_name, legal_name )
      `,
                { count: 'estimated' },
            )
            .order('received_at', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false })
            .range(from, to);

        if (input.status) q = q.eq('status', input.status);
        if (input.sp_id) q = q.eq('sp_id', input.sp_id);
        if (input.date_from) q = q.gte('received_at', input.date_from);
        if (input.date_to) q = q.lte('received_at', input.date_to);

        const { data, error, count } = await q;
        if (error) throw error;

        type Row = NonNullable<typeof data>[number];
        const items: PoFileRow[] = (data ?? []).map((r: Row) => {
            const bp = r.business_partners as {
                kr_display_name?: string;
                legal_name?: string;
            } | null;
            const pr = (r as { parse_result?: { po_number?: string; header?: { po_number?: string; po_issue_date?: string; po_date?: string; date?: string; sp_name?: string } } | null }).parse_result ?? null;
            const poNum = pr?.po_number ?? pr?.header?.po_number ?? null;
            const poDate = pr?.header?.po_issue_date ?? pr?.header?.po_date ?? pr?.header?.date ?? null;
            // BP 매칭 안 됐을 때 — AI가 추출한 sp_name fallback
            const spNameFinal = bp?.kr_display_name ?? bp?.legal_name ?? pr?.header?.sp_name ?? null;
            return {
                po_file_id: r.po_file_id,
                original_filename: r.original_filename,
                file_format: r.file_format,
                storage_path: r.storage_path,
                file_size: r.file_size,
                sp_id: r.sp_id,
                sp_name: spNameFinal,
                brand: r.brand,
                source: r.source,
                gmail_message_id: r.gmail_message_id,
                sender_email: r.sender_email,
                parse_method: r.parse_method,
                parse_confidence: r.parse_confidence == null ? null : Number(r.parse_confidence),
                line_count: r.line_count,
                status: r.status ?? 'PENDING',
                error_message: r.error_message,
                received_at: r.received_at,
                created_at: r.created_at,
                collected_by_user_id: r.collected_by_user_id,
                po_number: poNum,
                po_date: poDate,
            };
        });
        return { items, total: count ?? items.length, page, pageSize };
    },
);

/** 상태별 카운트 — 헤더 요약 */
export const getPoStatusCounts = createAction({ requiredRoles: PO_ROLES }, async () => {
    const supabase = getSupabase();
    // 카운트 조회 전 stuck reaper 실행 (PENDING/PARSING > 5분 → FAILED)
    try {
        await supabase.rpc('reap_stuck_po_files', { p_timeout_minutes: 5 });
    } catch {
        // 무시 — 카운트 조회는 계속
    }
    const { data, error } = await supabase.from('po_files').select('status');
    if (error) throw error;
    const counts: Record<string, number> = {
        PENDING: 0,
        PARSING: 0,
        PARSED: 0,
        CONFIRMED: 0,
        FAILED: 0,
        CANCELLED: 0,
    };
    for (const r of data ?? []) {
        counts[r.status as string] = (counts[r.status as string] ?? 0) + 1;
    }
    return counts;
});

/** 명시적 stuck 정리 (관리자/cron) */
export const reapStuckPos = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { timeout_minutes?: number }) => {
        const supabase = getSupabase();
        const { data, error } = await supabase.rpc('reap_stuck_po_files', {
            p_timeout_minutes: input.timeout_minutes ?? 5,
        });
        if (error) throw error;
        return { reaped: Number(data ?? 0) };
    },
);

export interface PoLogEntry {
    ts: string;
    stage: string;
    level: 'info' | 'warn' | 'error';
    message: string;
    detail?: Record<string, unknown> | null;
}

/** 처리 로그 조회 */
export const getPoProcessingLog = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { po_file_id: string }) => {
        const supabase = getSupabase();
        const { data, error } = await supabase
            .from('po_files')
            .select(
                'processing_log, error_message, status, parse_started_at, parse_finished_at, parse_method, parse_confidence',
            )
            .eq('po_file_id', input.po_file_id)
            .single();
        if (error) throw error;
        return {
            log: (data.processing_log as PoLogEntry[] | null) ?? [],
            error_message: data.error_message,
            status: data.status,
            parse_started_at: data.parse_started_at,
            parse_finished_at: data.parse_finished_at,
            parse_method: data.parse_method,
            parse_confidence: data.parse_confidence == null ? null : Number(data.parse_confidence),
        };
    },
);

export const getPoFile = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { po_file_id: string }) => {
        const supabase = getSupabase();
        const { data, error } = await supabase
            .from('po_files')
            .select('*')
            .eq('po_file_id', input.po_file_id)
            .single();
        if (error) throw error;
        return data;
    },
);

// PO 번호 → po_file_id 변환 (위클리 PO 셀 클릭 시 라우팅용)
// po_files.po_number 컬럼은 없음 — parse_result JSONB 에 보관되므로 두 경로 OR 매칭.
export const lookupPoFileIdByNumber = createAction(
    { public: true },
    async (input: { po_number: string }) => {
        const supabase = getSupabase();
        const { data, error } = await supabase
            .from('po_files')
            .select('po_file_id, parse_result, created_at')
            .or(
                `parse_result->>po_number.eq.${input.po_number},parse_result->header->>po_number.eq.${input.po_number}`,
            )
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) throw error;
        return data?.po_file_id ?? null;
    },
);

// ──────────────────────────────────────────────────────────
// 수동 업로드 — D09 §1.6 POST /api/po/upload
// ──────────────────────────────────────────────────────────

function detectFormat(filename: string): string {
    const ext = filename.toLowerCase().split('.').pop() ?? '';
    if (ext === 'pdf') return 'PDF';
    if (ext === 'xls') return 'XLS';
    if (ext === 'xlsx' || ext === 'xlsm') return 'XLSX';
    if (ext === 'csv') return 'CSV';
    if (ext === 'eml') return 'EMAIL';
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return 'IMG';
    return ext.toUpperCase() || 'UNKNOWN';
}

export const uploadPoFile = createAction(
    { requiredRoles: PO_ROLES },
    async (
        input: {
            filename: string;
            mimeType: string;
            sizeBytes: number;
            contentBase64: string; // 클라이언트에서 base64 인코딩 (FormData 직접 처리 어려움 우회)
            sp_id?: string | null;
            brand?: string | null;
            autoParse?: boolean;
        },
        ctx,
    ) => {
        if (input.sizeBytes > MAX_FILE_SIZE) {
            throw new Error('FILE_TOO_LARGE: exceeds 50MB');
        }
        const ext = input.filename.toLowerCase().split('.').pop() ?? '';
        if (!ALLOWED_EXTS.has(ext)) {
            throw new Error(`UNSUPPORTED_FORMAT: 지원하지 않는 형식 (.${ext})`);
        }

        const supabase = getSupabase();
        const userId = ctx.userId ?? null;
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const safeName = input.filename.replace(/[^\w.-]/g, '_');
        const path = `${yyyy}/${mm}/${userId ?? 'anonymous'}/${Date.now()}_${safeName}`;

        // base64 → Buffer
        const buffer = Buffer.from(input.contentBase64, 'base64');

        const { error: upErr } = await supabase.storage.from(STORAGE_BUCKET).upload(path, buffer, {
            contentType: input.mimeType,
            upsert: false,
        });
        if (upErr) throw new Error(`STORAGE_UPLOAD_FAILED: ${upErr.message}`);

        const { data: row, error: insErr } = await supabase
            .from('po_files')
            .insert({
                original_filename: input.filename,
                file_format: detectFormat(input.filename),
                storage_path: path,
                file_size: input.sizeBytes,
                sp_id: input.sp_id ?? null,
                brand: input.brand ?? null,
                source: 'MANUAL_UPLOAD',
                status: 'PENDING',
                received_at: now.toISOString(),
                collected_by_user_id: userId,
            })
            .select()
            .single();
        if (insErr) {
            // Storage 정리
            await supabase.storage.from(STORAGE_BUCKET).remove([path]);
            throw new Error(`DB_INSERT_FAILED: ${insErr.message}`);
        }

        await logAudit({
            table_name: 'po_files',
            record_id: row.po_file_id,
            action: 'INSERT',
            user_id: userId,
            after: row,
            comment: 'PO file uploaded manually',
        });

        if (input.autoParse !== false) {
            // Edge Function 비동기 트리거 (fire-and-forget) — 결과는 Realtime으로
            void triggerParse(row.po_file_id).catch((e) =>
                console.error('[uploadPoFile] parse trigger failed:', e),
            );
        }

        revalidatePath('/po');
        return row;
    },
);

// ──────────────────────────────────────────────────────────
// 본인 Gmail 동기화 — 사용자 자신의 받은편지함만
// ──────────────────────────────────────────────────────────

export const triggerGmailSync = createAction(
    { requiredRoles: PO_ROLES },
    async (_input: Record<string, never>, ctx) => {
        if (!ctx.userId) throw new Error('UNAUTHENTICATED');
        const status = await getConnectionStatus(ctx.userId);
        if (!status?.connected) {
            throw new Error('GMAIL_NOT_CONNECTED: Connect Gmail in your profile first.');
        }
        // Edge Function 호출 — 본인 user_id 전달
        const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/po-email-collector`;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ user_id: ctx.userId }),
        });
        if (!res.ok) {
            const text = await res.text();
            throw new Error(`GMAIL_SYNC_FAILED: ${text.slice(0, 200)}`);
        }
        const result = (await res.json()) as { synced_count: number; new_files: unknown[] };
        revalidatePath('/po');
        return result;
    },
);

// ──────────────────────────────────────────────────────────
// 재파싱
// ──────────────────────────────────────────────────────────

export const retryParse = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { po_file_id: string; force_method?: string }, ctx) => {
        const supabase = getSupabase();
        const { error } = await supabase
            .from('po_files')
            .update({ status: 'PENDING', error_message: null })
            .eq('po_file_id', input.po_file_id);
        if (error) throw error;
        await logAudit({
            table_name: 'po_files',
            record_id: input.po_file_id,
            action: 'UPDATE',
            user_id: ctx.userId ?? null,
            comment: 'Retry parse triggered',
        });
        void triggerParse(input.po_file_id, input.force_method);
        revalidatePath('/po');
        return { ok: true };
    },
);

/**
 * PO 파싱 취소 — PENDING/PARSING/FAILED 상태일 때 가능.
 *   status='CANCELLED'로 변경 (확정 전이라 row 보존, 사용자가 원인 파악 후 재처리 가능)
 *   CONFIRMED는 위클리에 반영된 상태이므로 cancelOrder 사용해야 함.
 */
export const cancelPo = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { po_file_id: string; reason?: string }, ctx) => {
        const supabase = getSupabase();
        const { data: before } = await supabase
            .from('po_files')
            .select('status, original_filename')
            .eq('po_file_id', input.po_file_id)
            .single();
        if (!before) throw new Error('PO_NOT_FOUND');
        if (before.status === 'CONFIRMED') {
            throw new Error(
                'ALREADY_CONFIRMED: 이미 위클리에 반영된 PO입니다. 위클리에서 오더를 취소하세요.',
            );
        }
        const { error } = await supabase
            .from('po_files')
            .update({
                status: 'CANCELLED',
                error_message: input.reason ?? 'Cancelled by user',
            })
            .eq('po_file_id', input.po_file_id);
        if (error) throw error;
        await logAudit({
            table_name: 'po_files',
            record_id: input.po_file_id,
            action: 'UPDATE',
            user_id: ctx.userId ?? null,
            before: { status: before.status },
            after: { status: 'CANCELLED' },
            comment: input.reason ?? 'Cancelled',
        });
        revalidatePath('/po');
        return { ok: true };
    },
);

/**
 * PO 완전 삭제 — Storage 파일 + DB row 모두 제거 (CANCELLED/FAILED 상태에서만)
 */
export const deletePo = createAction(
    { requiredRoles: ['admin'] },
    async (input: { po_file_id: string }, ctx) => {
        const supabase = getSupabase();
        const { data: row } = await supabase
            .from('po_files')
            .select('storage_path, status')
            .eq('po_file_id', input.po_file_id)
            .single();
        if (!row) throw new Error('PO_NOT_FOUND');
        if (row.status === 'CONFIRMED') throw new Error('CANNOT_DELETE_CONFIRMED');
        if (row.storage_path) {
            await supabase.storage
                .from(STORAGE_BUCKET)
                .remove([row.storage_path])
                .catch(() => undefined);
        }
        const { error } = await supabase
            .from('po_files')
            .delete()
            .eq('po_file_id', input.po_file_id);
        if (error) throw error;
        await logAudit({
            table_name: 'po_files',
            record_id: input.po_file_id,
            action: 'DELETE',
            user_id: ctx.userId ?? null,
            comment: 'Permanently deleted',
        });
        revalidatePath('/po');
        return { ok: true };
    },
);

// ──────────────────────────────────────────────────────────
// 내부: 파싱 Edge Function 트리거
// ──────────────────────────────────────────────────────────

/**
 * Edge Function 호출. 실패하면 po_files.error_message에 직접 기록 (사용자 가시성 보장).
 * 절대 throw하지 않음 — 호출자가 fire-and-forget으로 부른다.
 */
async function triggerParse(po_file_id: string, force_method?: string): Promise<void> {
    if (process.env.PO_PARSER_RUNTIME !== 'supabase-edge') {
        await processPoFile(po_file_id, force_method);
        revalidatePath('/po');
        return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        await markPoError(po_file_id, 'Missing SUPABASE_URL or SERVICE_ROLE_KEY env');
        return;
    }
    try {
        const res = await fetch(`${supabaseUrl}/functions/v1/po-llm-parser`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${serviceKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ po_file_id, ...(force_method ? { force_method } : {}) }),
        });
        if (!res.ok) {
            const text = await res.text();
            if (res.status === 404) {
                await markPoError(
                    po_file_id,
                    'Supabase Edge Function po-llm-parser was not found. Unset PO_PARSER_RUNTIME=supabase-edge or deploy the function.',
                );
                return;
            }
            await markPoError(
                po_file_id,
                `Edge function returned ${res.status}: ${text.slice(0, 300)}`,
            );
        }
        // 성공 시 Edge Function이 status=PARSED/FAILED를 알아서 갱신
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await markPoError(po_file_id, `triggerParse failed: ${msg}`);
    }
}

async function markPoError(po_file_id: string, msg: string): Promise<void> {
    try {
        const sb = getSupabase();
        await sb
            .from('po_files')
            .update({ status: 'FAILED', error_message: msg.slice(0, 500) })
            .eq('po_file_id', po_file_id);
    } catch {
        // 마지막 안전망
    }
}

// ──────────────────────────────────────────────────────────
// Storage signed URL — 파일 미리보기/다운로드용
// ──────────────────────────────────────────────────────────

export const getPoFileSignedUrl = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { storage_path: string; expires_in?: number }) => {
        const supabase = getSupabase();
        const { data, error } = await supabase.storage
            .from(STORAGE_BUCKET)
            .createSignedUrl(input.storage_path, input.expires_in ?? 3600);
        if (error) throw error;
        return { url: data.signedUrl };
    },
);

// ──────────────────────────────────────────────────────────
// 파싱 결과 확정 → 위클리(sales_orders) 반영 — D09 §2.5/2.6
// ──────────────────────────────────────────────────────────

import { logOrderEvent } from '@/lib/audit';

export interface ConfirmLine {
    line_number: number;
    item_id: string;
    color_id?: string | null;
    qty: number;
    /** PO 원본 단가 (참고용, sales_orders.po_raw_unit_price 에 저장) */
    raw_unit_price?: number | null;
    raw_currency?: string | null;
    /** master price_list_items 선택 (INT-010 §4.2). 마스터에 없으면 null + base_price 직접 입력 허용 (INT-011 §4 정정) */
    price_list_item_id?: number | null;
    /** INT-011 §4 — 기준 단가 (마스터 스냅샷 또는 PO override). 필수 */
    base_price: number;
    /** 사용자가 마스터와 다른 base 를 입력했는지 */
    base_price_override?: boolean;
    /** 서차지 (음수 가능). ML/MOQ/CIF/운임/환율 모든 변동성 흡수 */
    surcharge?: number;
    /** 라인별 단가 메모 (옵션, PO 헤더 surcharge_remark 와 별개) */
    surcharge_note?: string | null;
    division?: string | null;
    thickness?: string | null;
    delivery_date?: string | null;
    destination?: string | null;
    /** true면 item_aliases 신규 등록 (raw_description → item_id) */
    register_alias?: boolean;
    raw_description?: string;
}

export const getParseResult = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { po_file_id: string }) => {
        const supabase = getSupabase();
        const { data, error } = await supabase
            .from('po_files')
            .select(
                'po_file_id, status, parse_method, parse_confidence, parse_result, sp_id, brand, original_filename, file_format, storage_path, error_message, source_email_id, source_attachment_id',
            )
            .eq('po_file_id', input.po_file_id)
            .single();
        if (error) throw error;
        return data;
    },
);

/** 신규 오더 ID 생성 — SO-YYYY-NNNNNN (시퀀스 advisory lock 권장, 단순 timestamp 임시) */
function generateOrderId(): string {
    const yyyy = new Date().getFullYear();
    const ts = Date.now().toString().slice(-7);
    const rand = Math.floor(Math.random() * 100)
        .toString()
        .padStart(2, '0');
    return `SO-${yyyy}-${ts}${rand}`;
}

function normalizePartnerName(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
}

function generateBpId(name: string) {
    const slug = name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 12);
    const digest = createHash('sha1').update(name.toUpperCase()).digest('hex').slice(0, 5).toUpperCase();
    return `BP-${slug || 'PO'}-${digest}`.slice(0, 20);
}

async function resolvePoBusinessPartner(
    supabase: ReturnType<typeof getSupabase>,
    input: { sp_id?: string | null; sp_name?: string | null },
) {
    if (input.sp_id) {
        const { data, error } = await supabase
            .from('business_partners')
            .select('bp_id')
            .eq('bp_id', input.sp_id)
            .maybeSingle();
        if (error) throw error;
        if (data?.bp_id) return data.bp_id;
    }

    const spName = input.sp_name?.trim();
    if (!spName) throw new Error('MISSING_SP: SP name is required.');

    const normalizedInput = normalizePartnerName(spName);
    const { data: candidates, error: candidateError } = await supabase
        .from('business_partners')
        .select('bp_id, legal_name, kr_display_name')
        .limit(1000);
    if (candidateError) throw candidateError;

    const match = (candidates ?? []).find((candidate) => {
        const legal = normalizePartnerName(candidate.legal_name ?? '');
        const display = normalizePartnerName(candidate.kr_display_name ?? '');
        return legal === normalizedInput || display === normalizedInput;
    });
    if (match?.bp_id) return match.bp_id;

    const bpId = generateBpId(spName);
    const { data: inserted, error: insertError } = await supabase
        .from('business_partners')
        .insert({
            bp_id: bpId,
            bp_type: 'CUSTOMER',
            bp_level: 'ENTITY',
            legal_name: spName.slice(0, 300),
            kr_display_name: spName.slice(0, 100),
            country: 'KR',
            currency: 'USD',
            status: 'ACTIVE',
        })
        .select('bp_id')
        .single();
    if (insertError) throw insertError;
    return inserted.bp_id;
}

export const confirmPoToWeekly = createAction(
    { requiredRoles: PO_ROLES },
    async (
        input: {
            po_file_id: string;
            sp_id?: string | null;
            sp_name?: string | null;
            brand: string;
            po_number: string;
            lines: ConfirmLine[];
            overwrite_duplicate?: boolean;
            /** INT-011 §4.9 — PO 레벨 서차지 사유 메모 (모든 라인의 surcharge_note 로 복사) */
            surcharge_remark?: string;
        },
        ctx,
    ) => {
        const supabase = getSupabase();
        const spId = await resolvePoBusinessPartner(supabase, {
            sp_id: input.sp_id,
            sp_name: input.sp_name,
        });

        // 중복 PO 검사
        if (!input.overwrite_duplicate) {
            const { data: dup } = await supabase
                .from('sales_orders')
                .select('order_id')
                .eq('sp_id', spId)
                .eq('po_number', input.po_number)
                .limit(1)
                .maybeSingle();
            if (dup) {
                throw new Error(
                    `DUPLICATE_PO: PO ${input.po_number} (${spId}) already exists`,
                );
            }
        }

        const created: {
            order_id: string;
            item_id: string;
            color_id: string | null;
            qty: number;
        }[] = [];
        const aliasInserts: {
            alias_name: string;
            item_id: string;
            alias_type: string;
            context_type: string;
            context_id: string;
        }[] = [];

        for (const line of input.lines) {
            // INT-011 §4 — base 가격 필수 (마스터 또는 override). master pli 가 있으면 검증.
            if (line.base_price == null || !Number.isFinite(line.base_price)) {
                throw new Error(
                    `MISSING_BASE_PRICE: line ${line.line_number} — 기준 단가가 비어있음`,
                );
            }
            let priceSource: string = 'OVERRIDE';
            let sellingCurrency = line.raw_currency ?? 'USD';
            const pliId: number | null = line.price_list_item_id ?? null;
            if (pliId) {
                const { data: pli, error: pliErr } = await supabase
                    .from('price_list_items')
                    .select('pli_id, item_id, price, price_source, price_lists!inner(currency)')
                    .eq('pli_id', pliId)
                    .single();
                if (pliErr || !pli) {
                    throw new Error(
                        `INVALID_PRICE_LIST_ITEM: line ${line.line_number} pli_id=${pliId}`,
                    );
                }
                if (pli.item_id !== line.item_id) {
                    throw new Error(
                        `PRICE_ITEM_MISMATCH: line ${line.line_number} — 선택한 단가가 다른 아이템(${pli.item_id}) 용`,
                    );
                }
                priceSource = (pli.price_source ?? 'NEW') as string;
                sellingCurrency =
                    (pli.price_lists as unknown as { currency?: string } | null)?.currency ?? 'USD';
                // PO override 인 경우 source 표시
                if (line.base_price_override) priceSource = 'OVERRIDE';
            }
            const surcharge = line.surcharge ?? 0;
            const finalPrice = line.base_price + surcharge;

            if (!line.color_id) {
                throw new Error(`MISSING_COLOR: line ${line.line_number} has no color selected`);
            }

            const orderId = generateOrderId();
            const { error: insErr } = await supabase.from('sales_orders').insert({
                order_id: orderId,
                brand: input.brand,
                sp_id: spId,
                item_id: line.item_id,
                color_id: line.color_id,
                po_number: input.po_number,
                division: line.division ?? null,
                order_qty_m: line.qty,
                shipped_qty_m: 0,
                unit: 'm',
                base_price: line.base_price,
                surcharge,
                selling_price: finalPrice,
                selling_currency: sellingCurrency,
                price_list_item_id: pliId,
                price_source: priceSource,
                price_note: line.surcharge_note ?? input.surcharge_remark ?? null,
                price_snapshot_at: new Date().toISOString(),
                po_raw_unit_price: line.raw_unit_price ?? null,
                po_raw_currency: line.raw_currency ?? null,
                order_date: new Date().toISOString().slice(0, 10),
                sp_request_date: line.delivery_date ?? null,
                ship_to_destination: line.destination ?? null,
                status: 'DRAFT',
            });
            if (insErr) {
                throw new Error(
                    `sales_orders insert failed (line ${line.line_number}): ${insErr.message}`,
                );
            }
            created.push({
                order_id: orderId,
                item_id: line.item_id,
                color_id: line.color_id ?? null,
                qty: line.qty,
            });

            // 학습 — 신규 alias 등록 (item_aliases 스키마: alias_type, context_type, context_id)
            if (
                line.register_alias &&
                line.raw_description &&
                line.raw_description !== line.item_id
            ) {
                aliasInserts.push({
                    alias_name: line.raw_description,
                    item_id: line.item_id,
                    alias_type: 'PO',
                    context_type: 'SP',
                    context_id: spId,
                });
            }

            // order_events
            await logOrderEvent({
                order_id: orderId,
                event_type: 'CREATED',
                user_id: ctx.userId ?? null,
                notes: `Created from PO ${input.po_number} (file ${input.po_file_id})`,
            });
        }

        // alias 일괄 등록 (중복은 무시)
        for (const a of aliasInserts) {
            try {
                await supabase.from('item_aliases').insert(a);
            } catch {
                // 중복/UNIQUE 위반 무시
            }
        }

        // po_files 상태 업데이트
        await supabase
            .from('po_files')
            .update({
                status: 'CONFIRMED',
                confirmed_by: ctx.userId ?? null,
                confirmed_at: new Date().toISOString(),
                sp_id: spId,
                brand: input.brand,
                line_count: input.lines.length,
            })
            .eq('po_file_id', input.po_file_id);

        await logAudit({
            table_name: 'po_files',
            record_id: input.po_file_id,
            action: 'UPDATE',
            user_id: ctx.userId ?? null,
            comment: `Confirmed → ${created.length} orders created`,
            metadata: {
                created_orders: created.map((c) => c.order_id),
                aliases: aliasInserts.length,
            },
        });

        revalidatePath('/po');
        revalidatePath('/weekly');

        return { created_orders: created, registered_aliases: aliasInserts.length };
    },
);

// ──────────────────────────────────────────────────────────
// 아이템/컬러 검색 — 정규화 모달용
// ──────────────────────────────────────────────────────────

export const searchItems = createAction(
    { public: true },
    async (input: { query: string; limit?: number }) => {
        const supabase = getSupabase();
        const limit = input.limit ?? 30;
        const q = input.query.trim();
        if (q.length < 1) return [];
        // pg_trgm 기반 fuzzy 검색 — 오타 허용, 유사도 정렬
        const { data, error } = await (supabase.rpc as unknown as (fn: string, args: object) => Promise<{ data: unknown; error: { message: string } | null }>)('search_items_fuzzy', {
            q,
            lim: limit,
        });
        if (error) throw error;
        return data ?? [];
    },
);

export const searchColors = createAction(
    { public: true },
    async (input: { item_id?: string; query: string; limit?: number }) => {
        const supabase = getSupabase();
        const limit = input.limit ?? 30;
        const q = input.query.trim();
        if (q.length < 1) return [];
        const { data, error } = await (supabase.rpc as unknown as (fn: string, args: object) => Promise<{ data: unknown; error: { message: string } | null }>)('search_colors_fuzzy', {
            q,
            item_id_filter: input.item_id ?? null,
            lim: limit,
        });
        if (error) throw error;
        return data ?? [];
    },
);
