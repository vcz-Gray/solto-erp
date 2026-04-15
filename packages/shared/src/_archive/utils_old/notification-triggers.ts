/**
 * 알림 트리거 시스템 — 이벤트 발생 시 notifications 테이블에 알림 생성
 * SPEC-11 Task 4.3
 */

export type NotificationEventType =
    | 'PO_RECEIVED'
    | 'PO_PARSED'
    | 'PO_CONFIRMED'
    | 'PI_SENT'
    | 'SHIPMENT_CONFIRMED'
    | 'SHIPMENT_CANCELLED'
    | 'BS_SUBMITTED'
    | 'BS_APPROVED'
    | 'BS_REJECTED'
    | 'APPROVAL_REQUESTED'
    | 'DEADLINE_APPROACHING'
    | 'ANOMALY_DETECTED'
    | 'OVERDUE_PAYMENT'
    | 'COMMENT_MENTION'
    | 'HANDOFF_ALERT'
    | 'LOW_STOCK'
    | 'FACTORY_SHIPMENT_RECEIVED';

export interface NotificationPayload {
    event_type: NotificationEventType;
    title: string;
    message: string;
    entity_type?: string;
    entity_id?: string;
    link?: string;
    priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
    recipient_user_ids?: string[];
    recipient_roles?: string[];
    metadata?: Record<string, unknown>;
}

/** 이벤트 → 수신 역할 매핑 */
const EVENT_ROLE_MAP: Record<NotificationEventType, string[]> = {
    PO_RECEIVED: ['admin', 'mk_order', 'coach_order'],
    PO_PARSED: ['admin', 'mk_order', 'coach_order'],
    PO_CONFIRMED: ['admin', 'mk_order', 'coach_order', 'shipping'],
    PI_SENT: ['admin', 'mk_order', 'coach_order', 'accounting'],
    SHIPMENT_CONFIRMED: ['admin', 'shipping', 'accounting'],
    SHIPMENT_CANCELLED: ['admin', 'shipping', 'accounting'],
    BS_SUBMITTED: ['admin', 'executive'],
    BS_APPROVED: ['admin', 'accounting'],
    BS_REJECTED: ['admin', 'accounting'],
    APPROVAL_REQUESTED: ['admin', 'executive'],
    DEADLINE_APPROACHING: ['admin', 'mk_order', 'coach_order', 'shipping'],
    ANOMALY_DETECTED: ['admin', 'mk_order', 'coach_order'],
    OVERDUE_PAYMENT: ['admin', 'accounting', 'executive'],
    COMMENT_MENTION: [],
    HANDOFF_ALERT: [],
    LOW_STOCK: ['admin', 'mk_dev', 'coach_dev'],
    FACTORY_SHIPMENT_RECEIVED: ['admin', 'shipping'],
};

/** 이벤트 → 링크 생성 */
export function buildNotificationLink(
    eventType: NotificationEventType,
    entityType?: string,
    entityId?: string,
): string {
    if (!entityType || !entityId) return '/notifications';
    const linkMap: Record<string, string> = {
        purchase_order: `/po/${entityId}`,
        pi_document: `/pi/history`,
        shipment: `/shipment/history`,
        buying_selling: `/bs/${entityId}`,
        order_line: `/weekly`,
        anomaly_log: `/anomaly`,
        accounts_payable: `/ap`,
        comment: '/',
    };
    return linkMap[entityType] || '/notifications';
}

/** 알림 생성 데이터 빌드 (Supabase insert용) */
export function buildNotificationRecords(
    payload: NotificationPayload,
    allUsersByRole: Record<string, string[]>,
): Array<{
    user_id: string;
    event_type: string;
    title: string;
    message: string;
    entity_type: string | null;
    entity_id: string | null;
    link: string | null;
    priority: string;
    metadata: Record<string, unknown> | null;
    is_read: boolean;
}> {
    const recipientIds = new Set<string>();

    // 명시적 수신자
    if (payload.recipient_user_ids) {
        payload.recipient_user_ids.forEach((id) => recipientIds.add(id));
    }

    // 역할 기반 수신자
    const roles = payload.recipient_roles || EVENT_ROLE_MAP[payload.event_type] || [];
    for (const role of roles) {
        const users = allUsersByRole[role] || [];
        users.forEach((id) => recipientIds.add(id));
    }

    const link =
        payload.link ||
        buildNotificationLink(payload.event_type, payload.entity_type, payload.entity_id);

    return Array.from(recipientIds).map((userId) => ({
        user_id: userId,
        event_type: payload.event_type,
        title: payload.title,
        message: payload.message,
        entity_type: payload.entity_type || null,
        entity_id: payload.entity_id || null,
        link,
        priority: payload.priority || 'NORMAL',
        metadata: payload.metadata || null,
        is_read: false,
    }));
}

/** 핸드오프 알림 규칙 */
export const HANDOFF_RULES: Array<{
    trigger_event: NotificationEventType;
    target_roles: string[];
    title_template: string;
    message_template: string;
}> = [
    {
        trigger_event: 'PO_PARSED',
        target_roles: ['mk_order', 'coach_order'],
        title_template: 'PO 파싱 완료',
        message_template: 'PO 파싱이 완료되었습니다. 확인 후 승인해주세요.',
    },
    {
        trigger_event: 'SHIPMENT_CONFIRMED',
        target_roles: ['accounting'],
        title_template: '출고 완료 → B&S 확인',
        message_template: '출고가 완료되어 B&S가 자동 생성되었습니다. 확인해주세요.',
    },
    {
        trigger_event: 'BS_APPROVED',
        target_roles: ['accounting'],
        title_template: 'B&S 승인 완료',
        message_template: 'B&S가 최종 승인되었습니다.',
    },
];
