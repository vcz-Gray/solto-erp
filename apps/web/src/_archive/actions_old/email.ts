'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@solto/supabase/server';
import type {
    ActionResult,
    EmailFilters,
    GmailLabelRule,
    WeeklyMailPreview,
    WeeklyMailLog,
} from '@solto/shared';

export async function getEmailLogs(filters?: EmailFilters) {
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
    return data || [];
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

// --- Gmail 라벨 규칙 (요구사항 13) ---

export async function getGmailLabelRules(): Promise<ActionResult<GmailLabelRule[]>> {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
        .from('gmail_label_rules')
        .select('*')
        .order('created_at', { ascending: false });
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: (data || []) as GmailLabelRule[] };
}

export async function createGmailLabelRule(input: {
    rule_name: string;
    sender_filter?: string;
    domain_filter?: string;
    keyword_filter?: string;
    gmail_label_id: string;
    gmail_label_name: string;
    is_active: boolean;
}): Promise<ActionResult<GmailLabelRule>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data, error } = await supabase
        .from('gmail_label_rules')
        .insert({ ...input, created_by: user.id })
        .select()
        .single();
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/email/rules');
    return { success: true, data: data as GmailLabelRule };
}

export async function updateGmailLabelRule(
    id: string,
    input: Partial<{
        rule_name: string;
        sender_filter: string;
        domain_filter: string;
        keyword_filter: string;
        gmail_label_id: string;
        gmail_label_name: string;
        is_active: boolean;
    }>,
): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('gmail_label_rules').update(input).eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/email/rules');
    return { success: true, data: undefined };
}

export async function deleteGmailLabelRule(id: string): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('gmail_label_rules').delete().eq('id', id);
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    revalidatePath('/email/rules');
    return { success: true, data: undefined };
}

// --- Weekly mail (요구사항 22) ---

export async function generateWeeklyMail(
    brand: string,
    weekRange: { start: string; end: string },
): Promise<ActionResult<WeeklyMailPreview>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    // 주간 데이터 집계
    const { data: newOrders } = await supabase
        .from('order_lines')
        .select('id')
        .eq('brand', brand)
        .gte('created_at', weekRange.start)
        .lte('created_at', weekRange.end);

    const { data: shipped } = await supabase
        .from('shipments')
        .select('id, total_quantity')
        .eq('brand', brand)
        .eq('status', 'CONFIRMED')
        .gte('shipment_date', weekRange.start)
        .lte('shipment_date', weekRange.end);

    const newCount = newOrders?.length || 0;
    const shippedCount = shipped?.length || 0;
    const shippedQty = shipped?.reduce((s, r) => s + (r.total_quantity || 0), 0) || 0;

    const subject = `[${brand}] Weekly Report ${weekRange.start} ~ ${weekRange.end}`;
    const bodyHtml = `<h2>${brand} Weekly Report</h2>
<p>기간: ${weekRange.start} ~ ${weekRange.end}</p>
<ul>
<li>신규 PO: ${newCount}건</li>
<li>출고 완료: ${shippedCount}건 (${shippedQty.toLocaleString()} YD)</li>
</ul>`;

    const { data: log } = await supabase
        .from('weekly_mail_logs')
        .insert({
            brand,
            week_start: weekRange.start,
            week_end: weekRange.end,
            subject,
            body_html: bodyHtml,
            status: 'DRAFT',
            created_by: user.id,
        })
        .select()
        .single();

    return {
        success: true,
        data: {
            id: log?.id || '',
            brand,
            week_start: weekRange.start,
            week_end: weekRange.end,
            subject,
            body_html: bodyHtml,
            summary_data: {
                new_po_count: newCount,
                shipped_count: shippedCount,
                open_count: 0,
                deadline_soon_count: 0,
            },
            recipients: [],
        },
    };
}

export async function getWeeklyMailHistory(filters?: {
    brand?: string;
    status?: string;
}): Promise<ActionResult<WeeklyMailLog[]>> {
    const supabase = await createServerSupabaseClient();
    let query = supabase
        .from('weekly_mail_logs')
        .select('*')
        .order('created_at', { ascending: false });

    if (filters?.brand) query = query.eq('brand', filters.brand);
    if (filters?.status) query = query.eq('status', filters.status);

    const { data, error } = await query;
    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: (data || []) as WeeklyMailLog[] };
}

// --- Gmail 라벨 적용 (요구사항 13) ---

export async function applyGmailLabel(
    ruleId: string,
    messageIds: string[],
): Promise<ActionResult<{ applied: number }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: rule } = await supabase
        .from('gmail_label_rules')
        .select('gmail_label_id, gmail_label_name')
        .eq('id', ruleId)
        .single();

    if (!rule) return { success: false, error: 'NOT_FOUND', message: '규칙을 찾을 수 없습니다' };

    // Get Gmail access token from user's oauth
    const { data: oauth } = await supabase
        .from('user_oauth_tokens')
        .select('access_token, refresh_token')
        .eq('user_id', user.id)
        .eq('provider', 'google')
        .single();

    if (!oauth?.access_token)
        return { success: false, error: 'AUTH_ERROR', message: 'Gmail 인증이 필요합니다' };

    const { applyLabel } = await import('@solto/shared/utils/gmail-client');
    let applied = 0;

    for (const messageId of messageIds) {
        try {
            await applyLabel(oauth.access_token as string, messageId, [
                rule.gmail_label_id as string,
            ]);
            applied++;
        } catch {
            // Continue on individual failures
        }
    }

    return { success: true, data: { applied } };
}

// --- Weekly mail 수정/발송 (요구사항 22) ---

export async function updateWeeklyMail(
    mailId: string,
    updates: { subject?: string; body_html?: string; recipients?: string[] },
): Promise<ActionResult<void>> {
    const supabase = await createServerSupabaseClient();
    const updateData: Record<string, unknown> = {};
    if (updates.subject !== undefined) updateData.subject = updates.subject;
    if (updates.body_html !== undefined) updateData.body_html = updates.body_html;
    if (updates.recipients !== undefined) updateData.recipients = updates.recipients;

    const { error } = await supabase.from('weekly_mail_logs').update(updateData).eq('id', mailId);

    if (error) return { success: false, error: 'INTERNAL_ERROR', message: error.message };
    return { success: true, data: undefined };
}

export async function sendWeeklyMail(
    mailId: string,
): Promise<ActionResult<{ gmail_message_id: string }>> {
    const supabase = await createServerSupabaseClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'UNAUTHORIZED', message: '로그인 필요' };

    const { data: mail } = await supabase
        .from('weekly_mail_logs')
        .select('*')
        .eq('id', mailId)
        .single();

    if (!mail) return { success: false, error: 'NOT_FOUND', message: '메일을 찾을 수 없습니다' };

    const { data: oauth } = await supabase
        .from('user_oauth_tokens')
        .select('access_token')
        .eq('user_id', user.id)
        .eq('provider', 'google')
        .single();

    if (!oauth?.access_token)
        return { success: false, error: 'AUTH_ERROR', message: 'Gmail 인증이 필요합니다' };

    const { sendMessage } = await import('@solto/shared/utils/gmail-client');
    const recipients = (mail.recipients as string[]) || [];
    const to = recipients.length > 0 ? recipients.join(', ') : '';

    const result = await sendMessage(
        oauth.access_token as string,
        to,
        mail.subject as string,
        mail.body_html as string,
    );

    await supabase
        .from('weekly_mail_logs')
        .update({
            status: 'SENT',
            sent_at: new Date().toISOString(),
            gmail_message_id: result.id || '',
        })
        .eq('id', mailId);

    revalidatePath('/email/weekly-mail');
    return { success: true, data: { gmail_message_id: result.id || '' } };
}
