'use server';

import 'server-only';

import * as XLSX from 'xlsx';

type SupabaseLike = {
    from: (table: string) => any;
    storage: {
        from: (bucket: string) => {
            download: (path: string) => Promise<{ data: Blob | null; error: { message: string } | null }>;
            upload: (
                path: string,
                body: Buffer | Uint8Array,
                options: { contentType?: string; upsert?: boolean },
            ) => Promise<{ data?: unknown; error: { message: string } | null }>;
        };
    };
};

export const STORAGE_BUCKET = 'po-files';
export const EMAIL_BODY_ITEM_ID = 'email-body';

export interface EmailPreviewBlock {
    type: 'heading' | 'paragraph' | 'list_item' | 'table_row';
    text: string;
}

export interface EmailAttachmentPreviewRow {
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

export function sanitizeFilename(filename: string) {
    return filename.replace(/[^\w.-]/g, '_');
}

export function detectFormat(filename: string): string {
    const ext = filename.toLowerCase().split('.').pop() ?? '';
    if (ext === 'pdf') return 'PDF';
    if (ext === 'xls') return 'XLS';
    if (ext === 'xlsx' || ext === 'xlsm') return 'XLSX';
    if (ext === 'csv') return 'CSV';
    if (ext === 'eml') return 'EMAIL';
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'IMG';
    if (['txt', 'html', 'htm', 'xml'].includes(ext)) return 'TEXT';
    return ext.toUpperCase() || 'UNKNOWN';
}

export function htmlToText(html: string) {
    return html
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<\/li>/gi, '\n')
        .replace(/<\/tr>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&#39;/gi, "'")
        .replace(/&quot;/gi, '"')
        .replace(/\r/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}

export function sanitizeEmailHtml(html: string | null | undefined) {
    if (!html?.trim()) return null;
    return html
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<(iframe|object|embed|form|input|button|textarea|select|link|meta)[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(iframe|object|embed|form|input|button|textarea|select|link|meta)[^>]*\/?>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
        .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
        .replace(/(href|src)\s*=\s*(['"])javascript:[\s\S]*?\2/gi, '$1="#"')
        .replace(/(href|src)\s*=\s*javascript:[^\s>]+/gi, '$1="#"')
        .trim();
}

export function buildEmailBlocks(input: { bodyHtml?: string | null; bodyText?: string | null; bodyPreview?: string | null }) {
    const source = input.bodyHtml ? htmlToText(input.bodyHtml) : input.bodyText?.trim() || input.bodyPreview?.trim() || '';
    if (!source) return [] as EmailPreviewBlock[];

    return source
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 200)
        .map((line) => ({
            type: /^[-*•]/.test(line)
                ? 'list_item'
                : /[:：]$/.test(line) || /^[A-Z0-9\s/&-]{4,}$/.test(line)
                  ? 'heading'
                  : 'paragraph',
            text: line.replace(/^[-*•]\s*/, ''),
        }));
}

export function buildBodyDraftFilename(subject?: string | null) {
    const base = sanitizeFilename((subject ?? 'email-body').slice(0, 80)).replace(/_+/g, '_');
    return `${base || 'email-body'}.eml`;
}

export function buildBodyDraftContent(email: {
    subject?: string | null;
    from_address?: string | null;
    to_addresses?: string[] | null;
    cc_addresses?: string[] | null;
    received_at?: string | null;
    body_text?: string | null;
    body_preview?: string | null;
}) {
    const lines = [
        `Subject: ${email.subject ?? ''}`,
        `From: ${email.from_address ?? ''}`,
        `To: ${(email.to_addresses ?? []).join(', ')}`,
        `CC: ${(email.cc_addresses ?? []).join(', ')}`,
        `Received At: ${email.received_at ?? ''}`,
        '',
        'Body:',
        email.body_text?.trim() || email.body_preview?.trim() || '(empty body)',
    ];
    return lines.join('\n');
}

function cleanCellValue(value: unknown): string {
    if (value == null) return '';
    return String(value)
        .replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/gi, '')
        .replace(/<phoneticPr\b[^>]*\/?>/gi, '')
        .replace(/<[^>]+>/g, '')
        .trim();
}

function spreadsheetText(bytes: Uint8Array, filename: string): string {
    const workbook = XLSX.read(bytes, { type: 'array', cellDates: true, cellText: false });
    const parts = workbook.SheetNames.slice(0, 4).map((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) return '';
        const rows = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            raw: false,
            defval: '',
        }) as unknown[][];
        const body = rows
            .slice(0, 120)
            .map((row) => row.slice(0, 24).map(cleanCellValue).join('\t'))
            .filter((row) => row.trim().length > 0)
            .join('\n');
        return `[SHEET: ${sheetName}]\n${body}`;
    });
    return `[FILE: ${filename}]\n${parts.filter(Boolean).join('\n\n')}`;
}

function spreadsheetHtml(bytes: Uint8Array) {
    const workbook = XLSX.read(bytes, { type: 'array', cellDates: true, cellStyles: true });
    return workbook.SheetNames.slice(0, 4)
        .map((sheetName) => {
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) return '';
            const html = XLSX.utils.sheet_to_html(sheet, { editable: false, header: '', footer: '' });
            return `<section><h2>${sheetName}</h2>${html}</section>`;
        })
        .filter(Boolean)
        .join('\n');
}

async function pdfText(bytes: Uint8Array) {
    const mod = await import('pdf-parse');
    const parse = mod.default as (buffer: Buffer) => Promise<{ text?: string }>;
    const result = await parse(Buffer.from(bytes));
    return result.text?.trim() || '';
}

function textFromBytes(bytes: Uint8Array) {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 200_000)).trim();
}

async function buildAttachmentPreview(bytes: Uint8Array, filename: string, mimeType: string | null) {
    const format = detectFormat(filename);

    if (format === 'IMG') {
        return {
            preview_kind: 'image' as const,
            preview_storage_path: null,
            preview_text: null,
            content: null,
            contentType: null,
        };
    }

    if (format === 'XLS' || format === 'XLSX' || format === 'CSV') {
        const html = `<!doctype html><html><head><meta charset="utf-8" /><style>body{font-family:Inter,Arial,sans-serif;padding:16px}.sheetjs-html table{border-collapse:collapse;font-size:12px}.sheetjs-html td{border:1px solid #d4d4d8;padding:4px 6px;vertical-align:top;white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis}.sheetjs-html tr:first-child td{background:#fafafa;font-weight:600}section+section{margin-top:24px}h2{font-size:14px;margin:0 0 8px}</style></head><body><div class="sheetjs-html">${spreadsheetHtml(bytes)}</div></body></html>`;
        return {
            preview_kind: 'html' as const,
            preview_storage_path: null,
            preview_text: spreadsheetText(bytes, filename).slice(0, 6000),
            content: Buffer.from(html, 'utf-8'),
            contentType: 'text/html; charset=utf-8',
        };
    }

    if (format === 'PDF') {
        const text = (await pdfText(bytes)).slice(0, 12000) || '[PDF text extraction returned empty output]';
        return {
            preview_kind: 'text' as const,
            preview_storage_path: null,
            preview_text: text,
            content: Buffer.from(text, 'utf-8'),
            contentType: 'text/plain; charset=utf-8',
        };
    }

    const text = textFromBytes(bytes).slice(0, 12000);
    return {
        preview_kind: 'text' as const,
        preview_storage_path: null,
        preview_text: text || null,
        content: Buffer.from(text || `[No text preview available for ${filename}]`, 'utf-8'),
        contentType: 'text/plain; charset=utf-8',
    };
}

export async function ensureEmailAttachmentPreview(supabase: SupabaseLike, attachmentId: string) {
    const { data: attachment, error } = await supabase
        .from('email_attachments')
        .select(
            'attachment_id, email_id, filename, mime_type, file_size, storage_path, is_po_candidate, created_po_file_id, preview_status, preview_kind, preview_storage_path, preview_text, preview_error, preview_generated_at',
        )
        .eq('attachment_id', attachmentId)
        .single();
    if (error || !attachment) throw error ?? new Error('Attachment not found');

    const current = attachment as EmailAttachmentPreviewRow;
    if (current.preview_status === 'READY' && (current.preview_storage_path || current.preview_kind === 'image')) {
        return current;
    }
    if (!current.storage_path) {
        throw new Error('Attachment storage path missing');
    }

    try {
        const { data: blob, error: downloadError } = await supabase.storage.from(STORAGE_BUCKET).download(current.storage_path);
        if (downloadError || !blob) throw new Error(downloadError?.message ?? 'Attachment download failed');

        const bytes = new Uint8Array(await blob.arrayBuffer());
        const preview = await buildAttachmentPreview(bytes, current.filename ?? current.attachment_id, current.mime_type);
        let previewStoragePath = current.preview_storage_path;

        if (preview.preview_kind === 'image') {
            previewStoragePath = current.storage_path;
        } else if (preview.content) {
            const extension = preview.preview_kind === 'html' ? 'html' : 'txt';
            previewStoragePath = `previews/email-attachments/${current.email_id}/${current.attachment_id}.${extension}`;
            const { error: uploadError } = await supabase.storage.from(STORAGE_BUCKET).upload(previewStoragePath, preview.content, {
                contentType: preview.contentType ?? 'application/octet-stream',
                upsert: true,
            });
            if (uploadError) throw new Error(uploadError.message);
        }

        const patch = {
            preview_status: 'READY',
            preview_kind: preview.preview_kind,
            preview_storage_path: previewStoragePath,
            preview_text: preview.preview_text,
            preview_error: null,
            preview_generated_at: new Date().toISOString(),
        };

        const { data: updated, error: updateError } = await supabase
            .from('email_attachments')
            .update(patch)
            .eq('attachment_id', attachmentId)
            .select(
                'attachment_id, email_id, filename, mime_type, file_size, storage_path, is_po_candidate, created_po_file_id, preview_status, preview_kind, preview_storage_path, preview_text, preview_error, preview_generated_at',
            )
            .single();
        if (updateError || !updated) throw updateError ?? new Error('Preview update failed');
        return updated as EmailAttachmentPreviewRow;
    } catch (previewError) {
        const message = previewError instanceof Error ? previewError.message : String(previewError);
        await supabase
            .from('email_attachments')
            .update({
                preview_status: 'FAILED',
                preview_error: message.slice(0, 500),
                preview_generated_at: new Date().toISOString(),
            })
            .eq('attachment_id', attachmentId);
        throw previewError;
    }
}
