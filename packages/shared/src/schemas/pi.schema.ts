import { z } from 'zod';

export const piCreateSchema = z.object({
    supplier_id: z.string().uuid('업체를 선택하세요'),
    season_id: z.string().uuid('시즌을 선택하세요'),
    brand: z.enum(['MK', 'COACH', 'KS']),
    document_format: z.enum(['PDF', 'EXCEL', 'BOTH']).default('PDF'),
    currency: z.string().default('USD'),
    payment_terms: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    order_line_ids: z.array(z.string().uuid()).min(1, '최소 1개 오더 라인을 선택하세요'),
});

export type PICreateInput = z.infer<typeof piCreateSchema>;
