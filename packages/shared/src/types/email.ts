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
