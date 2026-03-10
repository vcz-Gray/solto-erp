// 물품대 (미수금/미지급금) 타입 정의

import type { Brand } from './master-data';

export type APTransactionType = 'RECEIVABLE' | 'PAYABLE';
export type APStatus = 'OPEN' | 'PARTIAL' | 'PAID' | 'OVERDUE';
export type APEntityType = 'PERSONAL' | 'CORPORATE';
export type PaymentType = 'DEPOSIT' | 'WITHDRAWAL';
export type PaymentMethod = 'BANK_TRANSFER' | 'CASH' | 'OTHER';

export interface APRecord {
    id: string;
    supplier_id: string;
    transaction_type: APTransactionType;
    shipment_id: string | null;
    bs_id: string;
    brand: Brand;
    entity_type: APEntityType | null;
    amount: number;
    currency: string;
    exchange_rate: number | null;
    amount_krw: number | null;
    due_date: string | null;
    paid_date: string | null;
    paid_amount: number;
    status: APStatus;
    notes: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
    updated_by: string | null;
    deleted_at: string | null;
}

export interface PaymentRecord {
    id: string;
    ap_id: string;
    payment_type: PaymentType;
    amount: number;
    currency: string;
    exchange_rate: number | null;
    amount_krw: number | null;
    payment_date: string;
    payment_method: PaymentMethod | null;
    reference_number: string | null;
    notes: string | null;
    created_at: string;
    created_by: string | null;
}

export interface MonthlyClosing {
    id: string;
    closing_year: number;
    closing_month: number;
    supplier_id: string;
    entity_type: APEntityType | null;
    receivable_balance: number;
    payable_balance: number;
    receivable_balance_krw: number;
    payable_balance_krw: number;
    is_confirmed: boolean;
    confirmed_by: string | null;
    confirmed_at: string | null;
    notes: string | null;
    created_at: string;
    created_by: string | null;
}

export interface APFilters {
    brand?: Brand;
    entity_type?: APEntityType;
    transaction_type?: APTransactionType;
    status?: APStatus;
    supplier_id?: string;
    search?: string;
    from_date?: string;
    to_date?: string;
}

export interface PaymentInput {
    ap_id: string;
    payment_type: PaymentType;
    amount: number;
    currency?: string;
    exchange_rate?: number;
    payment_date: string;
    payment_method?: PaymentMethod;
    reference_number?: string;
    notes?: string;
}
