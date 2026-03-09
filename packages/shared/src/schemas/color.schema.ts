import { z } from 'zod';

const brandEnum = z.enum(['MK', 'COACH', 'KS']);

export const colorCreateSchema = z.object({
    canonical_name: z.string().min(1, '칼라명을 입력하세요').max(200),
    p_code: z
        .string()
        .regex(/^P\d{5}$/, 'P코드는 PXXXXX 형식이어야 합니다')
        .optional()
        .nullable(),
    hex_code: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/, '유효한 HEX 코드를 입력하세요')
        .optional()
        .nullable(),
    brand: brandEnum,
});

export const colorUpdateSchema = colorCreateSchema.partial().extend({
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export type ColorCreateSchema = z.infer<typeof colorCreateSchema>;
export type ColorUpdateSchema = z.infer<typeof colorUpdateSchema>;
