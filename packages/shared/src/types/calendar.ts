// 공장 배분 + 캘린더 타입 정의

export type AllocationMethod = 'AUTO' | 'MANUAL';
export type AllocationStatus = 'PROPOSED' | 'CONFIRMED' | 'REJECTED';
export type CalendarEventType =
    | 'PO_DELIVERY'
    | 'FACTORY_DELIVERY'
    | 'PI_SEND'
    | 'SHIPMENT'
    | 'AP_DUE'
    | 'SEASON_CLOSE'
    | 'CUSTOM';

export interface FactoryAllocation {
    id: string;
    order_line_id: string;
    factory_id: string;
    allocation_method: AllocationMethod | null;
    allocation_rule: string | null;
    status: AllocationStatus;
    confirmed_by: string | null;
    confirmed_at: string | null;
    notes: string | null;
    created_at: string;
    created_by: string | null;
}

export interface CalendarEvent {
    id: string;
    title: string;
    event_type: CalendarEventType;
    start_date: string;
    end_date: string | null;
    all_day: boolean;
    entity_type: string | null;
    entity_id: string | null;
    brand: string | null;
    team: string | null;
    color: string | null;
    google_event_id: string | null;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}
