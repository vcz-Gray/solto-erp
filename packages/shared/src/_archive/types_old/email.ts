// 이메일 연동 타입 정의

export type EmailDirection = 'INBOUND' | 'OUTBOUND';
export type EmailCategory =
    | 'PO'
    | 'COLOR_COMMENT'
    | 'DELIVERY_REQUEST'
    | 'CALLOUT'
    | 'ALLOCATION'
    | 'OTHER'
    | 'UNCLASSIFIED';

export interface EmailLog {
    id: string;
    direction: string | null;
    gmail_message_id: string | null;
    from_address: string | null;
    to_addresses: string[] | null;
    cc_addresses: string[] | null;
    subject: string | null;
    body_preview: string | null;
    category: string | null;
    classification_method: string | null;
    classification_confidence: number | null;
    has_attachments: boolean | null;
    has_attachment: boolean | null;
    attachment_count: number | null;
    linked_entity_type: string | null;
    linked_entity_id: string | null;
    is_processed: boolean | null;
    processed_by: string | null;
    processed_at: string | null;
    received_at: string | null;
    sent_at: string | null;
    created_at: string | null;
    reference_id: string | null;
}

export interface EmailFilters {
    direction?: EmailDirection;
    category?: EmailCategory;
    is_processed?: boolean;
    from_date?: string;
    to_date?: string;
}

// --- Gmail 라벨 규칙 + Weekly mail (요구사항 13, 22) ---

export interface GmailLabelRule {
    id: string;
    rule_name: string;
    sender_filter: string | null;
    domain_filter: string | null;
    keyword_filter: string | null;
    gmail_label_id: string;
    gmail_label_name: string;
    is_active: boolean;
    created_at: string | null;
    updated_at: string | null;
    created_by: string | null;
}

export type WeeklyMailStatus = 'DRAFT' | 'SENT' | 'FAILED';

export interface WeeklyMailPreview {
    id: string;
    brand: string;
    week_start: string;
    week_end: string;
    subject: string;
    body_html: string;
    summary_data: WeeklyMailSummary;
    recipients: string[];
}

export interface WeeklyMailSummary {
    new_po_count: number;
    shipped_count: number;
    open_count: number;
    deadline_soon_count: number;
}

export interface WeeklyMailLog {
    id: string;
    brand: string;
    week_start: string;
    week_end: string;
    recipients: string[];
    subject: string;
    body_html: string;
    summary_data: Record<string, unknown> | null;
    status: WeeklyMailStatus;
    gmail_message_id: string | null;
    sent_at: string | null;
    created_at: string;
    created_by: string | null;
}
