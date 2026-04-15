import { z } from 'zod';

const categoryEnum = z.enum([
    'BRAND_PREFIX',
    'PRODUCT_TYPE',
    'QUALITY',
    'THICKNESS',
    'WIDTH',
    'SIDED',
    'BACKING',
    'PATTERN',
    'MODIFIER',
    'SEPARATOR',
]);

export const tokenCreateSchema = z.object({
    token: z.string().min(1, '토큰을 입력하세요').max(100),
    category: categoryEnum,
    canonical_form: z.string().max(100).optional().nullable(),
    synonyms: z.array(z.string()).default([]),
    priority: z.number().int().min(0).max(100).default(0),
});

export const tokenUpdateSchema = tokenCreateSchema.partial().extend({
    is_active: z.boolean().optional(),
});

export type TokenCreateSchema = z.infer<typeof tokenCreateSchema>;
export type TokenUpdateSchema = z.infer<typeof tokenUpdateSchema>;
