'use server';

import { createServerSupabaseClient } from '@solto/supabase/server';
import type { EmailLog, EmailFilters } from '@solto/shared';

export async function getEmailLogs(filters?: EmailFilters): Promise<EmailLog[]> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('email_logs')
        .select('*')
        .order('received_at', { ascending: false })
        .limit(100);

    if (filters?.direction) query = query.eq('direction', filters.direction);
    if (filters?.category) query = query.eq('category', filters.category);
    if (filters?.is_processed !== undefined) query = query.eq('is_processed', filters.is_processed);
    if (filters?.from_date) query = query.gte('received_at', filters.from_date);
    if (filters?.to_date) query = query.lte('received_at', filters.to_date);

    const { data } = await query;
    return (data || []) as unknown as EmailLog[];
}

/** 이메일 발송 (Gmail API placeholder) */
export async function sendEmail(input: {
    to: string[];
    cc?: string[];
    subject: string;
    body: string;
    attachments?: Array<{ filename: string; content: string; mimeType: string }>;
    category?: string;
    reference_id?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: '로그인 필요' };

    // TODO: Gmail API 연동 시 실제 발송 로직 구현
    // 현재는 이메일 로그만 기록
    const { data: log, error } = await supabase
        .from('email_logs')
        .insert({
            direction: 'OUTBOUND',
            from_address: user.email || '',
            to_addresses: input.to,
            cc_addresses: input.cc || [],
            subject: input.subject,
            body_preview: input.body.substring(0, 200),
            category: input.category || 'GENERAL',
            is_processed: true,
            reference_type: input.reference_id ? 'MANUAL' : null,
            reference_id: input.reference_id || null,
            sent_at: new Date().toISOString(),
            received_at: new Date().toISOString(),
        })
        .select('id')
        .single();

    if (error) return { success: false, error: error.message };
    return { success: true, messageId: log?.id };
}

/** 이메일 자동 분류 */
export async function classifyEmail(emailId: string): Promise<{
    category: string;
    confidence: number;
    suggestedAction?: string;
}> {
    const supabase = await createServerSupabaseClient();
    const { data: email } = await supabase
        .from('email_logs')
        .select('subject, body_preview, from_address')
        .eq('id', emailId)
        .single();

    if (!email) return { category: 'GENERAL', confidence: 0 };

    const subject = ((email.subject as string) || '').toLowerCase();
    const body = ((email.body_preview as string) || '').toLowerCase();
    const text = `${subject} ${body}`;

    // 규칙 기반 분류
    if (text.includes('po') || text.includes('purchase order') || text.includes('발주')) {
        await supabase
            .from('email_logs')
            .update({ category: 'PO', is_processed: true })
            .eq('id', emailId);
        return { category: 'PO', confidence: 0.85, suggestedAction: 'PO 파싱 대기열에 추가' };
    }
    if (text.includes('pi') || text.includes('proforma') || text.includes('invoice')) {
        await supabase
            .from('email_logs')
            .update({ category: 'PI', is_processed: true })
            .eq('id', emailId);
        return { category: 'PI', confidence: 0.8, suggestedAction: 'PI 문서 연결' };
    }
    if (
        text.includes('shipment') ||
        text.includes('출고') ||
        text.includes('delivery') ||
        text.includes('shipping')
    ) {
        await supabase
            .from('email_logs')
            .update({ category: 'SHIPMENT', is_processed: true })
            .eq('id', emailId);
        return { category: 'SHIPMENT', confidence: 0.8, suggestedAction: '출고 정보 확인' };
    }
    if (
        text.includes('color') ||
        text.includes('칼라') ||
        text.includes('comment') ||
        text.includes('코멘트')
    ) {
        await supabase
            .from('email_logs')
            .update({ category: 'COLOR_COMMENT', is_processed: true })
            .eq('id', emailId);
        return { category: 'COLOR_COMMENT', confidence: 0.75, suggestedAction: '칼라 코멘트 파싱' };
    }
    if (
        text.includes('payment') ||
        text.includes('결제') ||
        text.includes('입금') ||
        text.includes('송금')
    ) {
        await supabase
            .from('email_logs')
            .update({ category: 'PAYMENT', is_processed: true })
            .eq('id', emailId);
        return { category: 'PAYMENT', confidence: 0.8, suggestedAction: '물품대 결제 확인' };
    }
    if (text.includes('report') || text.includes('리포트') || text.includes('daily')) {
        await supabase
            .from('email_logs')
            .update({ category: 'REPORT', is_processed: true })
            .eq('id', emailId);
        return { category: 'REPORT', confidence: 0.7 };
    }

    return { category: 'GENERAL', confidence: 0.5 };
}

/** 미분류 이메일 일괄 분류 */
export async function classifyUnprocessedEmails(): Promise<{ processed: number }> {
    const supabase = await createServerSupabaseClient();
    const { data: emails } = await supabase
        .from('email_logs')
        .select('id')
        .eq('is_processed', false)
        .limit(50);

    let processed = 0;
    for (const email of emails || []) {
        await classifyEmail(email.id);
        processed++;
    }

    return { processed };
}
