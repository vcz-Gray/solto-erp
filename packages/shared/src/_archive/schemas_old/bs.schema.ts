import { z } from 'zod';

export const exchangeRateCreateSchema = z.object({
    rate_date: z.string().min(1, '날짜를 입력하세요'),
    from_currency: z.string().default('USD'),
    to_currency: z.string().default('KRW'),
    rate: z.number().positive('환율은 양수여야 합니다'),
    source: z.enum(['MANUAL', 'API', 'DEFAULT']).default('MANUAL'),
    is_default: z.boolean().default(false),
    notes: z.string().optional().nullable(),
});

export const bsApprovalSchema = z.object({
    bs_id: z.string().uuid(),
    action: z.enum(['APPROVE', 'REJECT']),
    comment: z.string().optional().nullable(),
});
