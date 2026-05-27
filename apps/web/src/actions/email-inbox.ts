'use server';

import { revalidatePath } from 'next/cache';
import { createAction } from '@/lib/action-wrapper';
import { createServiceRoleClient } from '@solto/supabase/admin';
import { processPoFile } from '@/lib/po-parser';
import {
    buildBodyDraftContent,
    buildBodyDraftFilename,
    detectFormat,
    ensureEmailAttachmentPreview,
} from '@/lib/po-email-preview';

const STORAGE_BUCKET = 'po-files';
const PO_ROLES = ['admin', 'executive', 'mk_order', 'coach_order'];
const PO_ATTACHMENT_EXTS = new Set(['pdf', 'xls', 'xlsx', 'xlsm', 'csv', 'jpg', 'jpeg', 'png', 'webp']);

const getSupabase = () => createServiceRoleClient();

type JsonRecord = Record<string, unknown>;

export interface InboxAttachmentRow {
    attachment_id: string;
    email_id: string;
    filename: string | null;
    mime_type: string | null;
    file_size: number | null;
    storage_path: string | null;
    is_po_candidate: boolean;
    created_po_file_id: string | null;
    preview_status: 'PENDING' | 'READY' | 'FAILED';
    preview_kind: 'html' | 'text' | 'image' | null;
    preview_storage_path: string | null;
    preview_text: string | null;
    preview_error: string | null;
    preview_generated_at: string | null;
}

export interface InboxEmailRow {
    email_id: string;
    gmail_message_id: string;
    gmail_thread_id: string | null;
    subject: string | null;
    from_address: string | null;
    body_preview: string | null;
    received_at: string | null;
    has_attachments: boolean;
    attachment_count: number;
    po_candidate: boolean;
    po_candidate_reason: JsonRecord;
    created_at: string;
    added_to_po: boolean;
    draft_count: number;
}

export interface InboxEmailDetail extends InboxEmailRow {
    to_addresses: string[];
    cc_addresses: string[];
    body_text: string | null;
    body_html: string | null;
    body_sanitized_html: string | null;
    body_blocks: Array<{ type: string; text: string }>;
    attachments: InboxAttachmentRow[];
    linked_po_files: Array<{
        po_file_id: string;
        original_filename: string;
        status: string | null;
        source_attachment_id: string | null;
        created_at: string | null;
    }>;
}

function sanitizeFilename(filename: string) {
    return filename.replace(/[^\w.-]/g, '_');
}

function attachmentIsPoCandidate(filename: string | null | undefined, mimeType?: string | null) {
    const ext = (filename?.toLowerCase().split('.').pop() ?? '').trim();
    if (PO_ATTACHMENT_EXTS.has(ext)) return true;
    return Boolean(mimeType && /pdf|sheet|excel|csv|image\//i.test(mimeType));
}

function extractPoNumberCandidate(text: string | null | undefined) {
    if (!text) return null;
    const patterns = [
        /\b(RMPO[-/A-Z0-9]+)\b/i,
        /\b(MK[A-Z0-9-]{4,})\b/i,
        /\b(PO[-/A-Z0-9]{4,})\b/i,
        /\bPO\s*(?:NUMBER|NO\.?|#)?\s*[:-]?\s*([A-Z0-9][A-Z0-9/-]{3,})\b/i,
    ];
    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) return (match[1] ?? match[0]).trim();
    }
    return null;
}

async function triggerParse(po_file_id: string): Promise<void> {
    if (process.env.PO_PARSER_RUNTIME !== 'supabase-edge') {
        await processPoFile(po_file_id);
        return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
        throw new Error('Missing SUPABASE env for PO parser trigger');
    }

    const res = await fetch(`${supabaseUrl}/functions/v1/po-llm-parser`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ po_file_id }),
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`PO parser trigger failed: ${res.status} ${text.slice(0, 200)}`);
    }
}

async function createDraftPoFile(input: {
    originalFilename: string;
    fileFormat: string;
    mimeType: string;
    bytes: Uint8Array;
    sourceEmailId: string;
    sourceAttachmentId?: string | null;
    collectedByUserId: string;
    gmailMessageId: string;
    senderEmail?: string | null;
    receivedAt?: string | null;
}) {
    const supabase = getSupabase();
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const safeName = sanitizeFilename(input.originalFilename);
    const path = `${yyyy}/${mm}/${input.collectedByUserId}/email-draft_${input.sourceEmailId}_${input.sourceAttachmentId ?? 'body'}_${Date.now()}_${safeName}`;

    const { error: uploadError } = await supabase.storage.from(STORAGE_BUCKET).upload(path, Buffer.from(input.bytes), {
        contentType: input.mimeType,
        upsert: false,
    });
    if (uploadError) throw new Error(`Failed to store draft source: ${uploadError.message}`);

    const { data: row, error: insertError } = await supabase
        .from('po_files')
        .insert({
            original_filename: input.originalFilename,
            file_format: input.fileFormat,
            storage_path: path,
            file_size: input.bytes.byteLength,
            source: 'GMAIL',
            status: 'PENDING',
            received_at: input.receivedAt ?? now.toISOString(),
            collected_by_user_id: input.collectedByUserId,
            gmail_message_id: input.gmailMessageId,
            sender_email: input.senderEmail ?? null,
            source_email_id: input.sourceEmailId,
            source_attachment_id: input.sourceAttachmentId ?? null,
        } as never)
        .select('po_file_id')
        .single();

    if (insertError || !row) {
        await supabase.storage.from(STORAGE_BUCKET).remove([path]).catch(() => undefined);
        throw new Error(`Failed to create PO draft row: ${insertError?.message ?? 'unknown error'}`);
    }

    void triggerParse(row.po_file_id).catch(async (error) => {
        await supabase
            .from('po_files')
            .update({ status: 'FAILED', error_message: String(error).slice(0, 500) } as never)
            .eq('po_file_id', row.po_file_id);
    });

    return row.po_file_id;
}

export const getInboxEmails = createAction(
    { requiredRoles: PO_ROLES },
    async (input: {
        page?: number;
        pageSize?: number;
        search?: string;
        filter?: 'all' | 'with_attachments' | 'po_candidate' | 'added_to_po';
    }) => {
        const supabase = getSupabase();
        const page = input.page ?? 1;
        const pageSize = input.pageSize ?? 50;
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;

        let query = supabase
            .from('email_inbox')
            .select('*', { count: 'estimated' })
            .order('received_at', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false })
            .range(from, to);

        if (input.filter === 'with_attachments') query = query.eq('has_attachments', true);
        if (input.filter === 'po_candidate') query = query.eq('po_candidate', true);
        if (input.search?.trim()) {
            const q = input.search.trim().replace(/,/g, ' ');
            query = query.or(`subject.ilike.%${q}%,from_address.ilike.%${q}%,body_preview.ilike.%${q}%`);
        }

        const { data, error, count } = await query;
        if (error) throw error;

        const rows = (data ?? []) as Array<Record<string, unknown>>;
        const emailIds = rows.map((row) => String(row.email_id));

        const attachmentResult = emailIds.length
            ? await supabase
                  .from('email_attachments')
                  .select('email_id, created_po_file_id')
                  .in('email_id', emailIds)
            : { data: [], error: null };
        if (attachmentResult.error) throw attachmentResult.error;

        const poFileResult = emailIds.length
            ? await supabase
                  .from('po_files')
                  .select('po_file_id, source_email_id')
                  .in('source_email_id', emailIds)
            : { data: [], error: null };
        if (poFileResult.error) throw poFileResult.error;

        const attachmentMap = new Map<string, number>();
        for (const row of (attachmentResult.data ?? []) as Array<{ email_id: string; created_po_file_id: string | null }>) {
            if (row.created_po_file_id) {
                attachmentMap.set(row.email_id, (attachmentMap.get(row.email_id) ?? 0) + 1);
            }
        }

        const draftMap = new Map<string, number>();
        for (const row of (poFileResult.data ?? []) as Array<{ source_email_id: string | null }>) {
            if (row.source_email_id) {
                draftMap.set(row.source_email_id, (draftMap.get(row.source_email_id) ?? 0) + 1);
            }
        }

        const items = rows
            .map((row) => {
                const emailId = String(row.email_id);
                const draftCount = draftMap.get(emailId) ?? 0;
                const attachmentDraftCount = attachmentMap.get(emailId) ?? 0;
                return {
                    email_id: emailId,
                    gmail_message_id: String(row.gmail_message_id),
                    gmail_thread_id: (row.gmail_thread_id as string | null) ?? null,
                    subject: (row.subject as string | null) ?? null,
                    from_address: (row.from_address as string | null) ?? null,
                    body_preview: (row.body_preview as string | null) ?? null,
                    received_at: (row.received_at as string | null) ?? null,
                    has_attachments: Boolean(row.has_attachments),
                    attachment_count: Number(row.attachment_count ?? 0),
                    po_candidate: Boolean(row.po_candidate),
                    po_candidate_reason: (row.po_candidate_reason as JsonRecord | null) ?? {},
                    created_at: String(row.created_at),
                    added_to_po: draftCount > 0 || attachmentDraftCount > 0,
                    draft_count: Math.max(draftCount, attachmentDraftCount),
                } satisfies InboxEmailRow;
            })
            .filter((row) => (input.filter === 'added_to_po' ? row.added_to_po : true));

        return {
            items,
            total: count ?? items.length,
            page,
            pageSize,
        };
    },
);

async function loadInboxEmailDetailData(email_id: string) {
    const supabase = getSupabase();
    const { data: email, error: emailError } = await supabase
        .from('email_inbox')
        .select('*')
        .eq('email_id', email_id)
        .single();
    if (emailError || !email) throw emailError ?? new Error('Email not found');

    const { data: attachments, error: attachmentsError } = await supabase
        .from('email_attachments')
        .select(
            'attachment_id, email_id, filename, mime_type, file_size, storage_path, is_po_candidate, created_po_file_id, preview_status, preview_kind, preview_storage_path, preview_text, preview_error, preview_generated_at',
        )
        .eq('email_id', email_id)
        .order('created_at', { ascending: true });
    if (attachmentsError) throw attachmentsError;

    const { data: linkedPoFiles, error: linkedPoFilesError } = await supabase
        .from('po_files')
        .select('po_file_id, original_filename, status, source_attachment_id, created_at')
        .eq('source_email_id', email_id)
        .order('created_at', { ascending: false });
    if (linkedPoFilesError) throw linkedPoFilesError;

    const attachmentRows = (attachments ?? []) as unknown as InboxAttachmentRow[];
    const attachmentDraftCount = attachmentRows.filter((row) => row.created_po_file_id).length;
    const typedEmail = email as typeof email & { body_sanitized_html?: string | null; body_blocks?: unknown };
    const detail: InboxEmailDetail = {
        email_id: email.email_id,
        gmail_message_id: email.gmail_message_id,
        gmail_thread_id: email.gmail_thread_id,
        subject: email.subject,
        from_address: email.from_address,
        body_preview: email.body_preview,
        received_at: email.received_at,
        has_attachments: email.has_attachments,
        attachment_count: email.attachment_count,
        po_candidate: email.po_candidate,
        po_candidate_reason: (email.po_candidate_reason as JsonRecord | null) ?? {},
        created_at: String(email.created_at),
        added_to_po: (linkedPoFiles?.length ?? 0) > 0 || attachmentDraftCount > 0,
        draft_count: Math.max(linkedPoFiles?.length ?? 0, attachmentDraftCount),
        to_addresses: (email.to_addresses as string[] | null) ?? [],
        cc_addresses: (email.cc_addresses as string[] | null) ?? [],
        body_text: email.body_text,
        body_html: email.body_html,
        body_sanitized_html: typedEmail.body_sanitized_html ?? null,
        body_blocks: Array.isArray(typedEmail.body_blocks)
            ? (typedEmail.body_blocks as Array<{ type: string; text: string }>)
            : [],
        attachments: attachmentRows,
        linked_po_files: ((linkedPoFiles ?? []) as InboxEmailDetail['linked_po_files']),
    };

    return { detail, collectedByUserId: email.collected_by_user_id as string };
}

export const getInboxEmailDetail = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { email_id: string }) => {
        const { detail } = await loadInboxEmailDetailData(input.email_id);
        return detail;
    },
);

export const ensureInboxAttachmentPreview = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { attachment_id: string }) => {
        const supabase = getSupabase();
        return await ensureEmailAttachmentPreview(supabase, input.attachment_id);
    },
);

export const getPreviewTabPreference = createAction(
    { requiredRoles: PO_ROLES },
    async (_input: Record<string, never>, ctx) => {
        const supabase = getSupabase();
        const { data } = await (supabase as any)
            .from('po_user_preview_preferences')
            .select('preview_tab')
            .eq('user_id', ctx.userId)
            .maybeSingle();
        return { preview_tab: data?.preview_tab === 'raw' ? 'raw' : 'clean' };
    },
);

export const setPreviewTabPreference = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { preview_tab: 'clean' | 'raw' }, ctx) => {
        const supabase = getSupabase();
        await (supabase as any).from('po_user_preview_preferences').upsert(
            {
                user_id: ctx.userId,
                preview_tab: input.preview_tab,
            } as never,
            { onConflict: 'user_id' },
        );
        return { preview_tab: input.preview_tab };
    },
);

export const createPoDraftFromEmail = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { email_id: string }) => {
        const supabase = getSupabase();
        const { detail: email, collectedByUserId } = await loadInboxEmailDetailData(input.email_id);

        const duplicateWarnings: string[] = [];
        const poNumberCandidate = extractPoNumberCandidate(`${email.subject ?? ''}\n${email.body_text ?? ''}`);
        if (poNumberCandidate) {
            const { data: duplicates } = await supabase
                .from('sales_orders')
                .select('order_id, po_number')
                .eq('po_number', poNumberCandidate)
                .limit(5);
            if ((duplicates ?? []).length > 0) {
                duplicateWarnings.push(`Existing weekly draft/order already uses PO ${poNumberCandidate}`);
            }
        }

        const created_po_file_ids: string[] = [];
        const reused_po_file_ids: string[] = [];
        const candidateAttachments = email.attachments.filter(
            (attachment) => attachment.storage_path && attachmentIsPoCandidate(attachment.filename, attachment.mime_type),
        );

        const { data: existingDraft } = await supabase
            .from('po_files')
            .select('po_file_id')
            .eq('source_email_id', email.email_id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (existingDraft?.po_file_id) {
            reused_po_file_ids.push(existingDraft.po_file_id);
            if (candidateAttachments.length > 0) {
                await supabase
                    .from('email_attachments')
                    .update({ created_po_file_id: existingDraft.po_file_id } as never)
                    .eq('email_id', email.email_id)
                    .in(
                        'attachment_id',
                        candidateAttachments.map((attachment) => attachment.attachment_id),
                    );
            }
        } else {
            const primaryAttachment = candidateAttachments[0] ?? null;
            let poFileId: string;

            if (primaryAttachment?.storage_path) {
                const { data: blob, error: downloadError } = await supabase.storage
                    .from(STORAGE_BUCKET)
                    .download(primaryAttachment.storage_path);
                if (downloadError || !blob) {
                    throw new Error(
                        `Failed to download attachment ${primaryAttachment.filename ?? primaryAttachment.attachment_id}`,
                    );
                }

                poFileId = await createDraftPoFile({
                    originalFilename: primaryAttachment.filename ?? `attachment-${primaryAttachment.attachment_id}`,
                    fileFormat: detectFormat(primaryAttachment.filename ?? `attachment-${primaryAttachment.attachment_id}`),
                    mimeType: primaryAttachment.mime_type ?? blob.type ?? 'application/octet-stream',
                    bytes: new Uint8Array(await blob.arrayBuffer()),
                    sourceEmailId: email.email_id,
                    sourceAttachmentId: primaryAttachment.attachment_id,
                    collectedByUserId,
                    gmailMessageId: email.gmail_message_id,
                    senderEmail: email.from_address,
                    receivedAt: email.received_at,
                });
            } else {
                const bodyText = email.body_text?.trim() || email.body_preview?.trim() || '';
                if (!bodyText) {
                    throw new Error('No email body or candidate attachments available for draft creation');
                }
                poFileId = await createDraftPoFile({
                    originalFilename: buildBodyDraftFilename(email.subject),
                    fileFormat: 'EMAIL',
                    mimeType: 'message/rfc822',
                    bytes: Buffer.from(
                        buildBodyDraftContent({
                            subject: email.subject,
                            from_address: email.from_address,
                            to_addresses: email.to_addresses,
                            cc_addresses: email.cc_addresses,
                            received_at: email.received_at,
                            body_text: email.body_text,
                            body_preview: email.body_preview,
                        }),
                        'utf-8',
                    ),
                    sourceEmailId: email.email_id,
                    sourceAttachmentId: null,
                    collectedByUserId,
                    gmailMessageId: email.gmail_message_id,
                    senderEmail: email.from_address,
                    receivedAt: email.received_at,
                });
            }

            if (candidateAttachments.length > 0) {
                await supabase
                    .from('email_attachments')
                    .update({ created_po_file_id: poFileId } as never)
                    .eq('email_id', email.email_id)
                    .in(
                        'attachment_id',
                        candidateAttachments.map((attachment) => attachment.attachment_id),
                    );
            }

            created_po_file_ids.push(poFileId);
        }

        revalidatePath('/po');
        revalidatePath('/po/inbox');
        revalidatePath(`/po/inbox/${email.email_id}`);

        return {
            email_id: email.email_id,
            created_po_file_ids,
            reused_po_file_ids,
            duplicate_warnings: duplicateWarnings,
        };
    },
);

export const bulkCreatePoDraftFromEmails = createAction(
    { requiredRoles: PO_ROLES },
    async (input: { email_ids: string[] }) => {
        const results: Array<{
            email_id: string;
            success: boolean;
            created_po_file_ids: string[];
            reused_po_file_ids: string[];
            duplicate_warnings: string[];
            error?: string;
        }> = [];

        for (const emailId of input.email_ids) {
            try {
                const result = await createPoDraftFromEmail({ email_id: emailId });
                if (!result.success) throw new Error(result.error.message);
                results.push({
                    email_id: emailId,
                    success: true,
                    created_po_file_ids: result.data.created_po_file_ids,
                    reused_po_file_ids: result.data.reused_po_file_ids,
                    duplicate_warnings: result.data.duplicate_warnings,
                });
            } catch (error) {
                results.push({
                    email_id: emailId,
                    success: false,
                    created_po_file_ids: [],
                    reused_po_file_ids: [],
                    duplicate_warnings: [],
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }

        return {
            results,
            created_count: results.reduce((sum, row) => sum + row.created_po_file_ids.length, 0),
            reused_count: results.reduce((sum, row) => sum + row.reused_po_file_ids.length, 0),
            duplicate_warning_count: results.reduce((sum, row) => sum + row.duplicate_warnings.length, 0),
            failed_count: results.filter((row) => !row.success).length,
        };
    },
);
