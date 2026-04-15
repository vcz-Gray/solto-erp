import { z } from 'zod';

const brandEnum = z.enum(['MK', 'COACH', 'KS']);
const productTypeEnum = z.enum(['SIGNATURE', 'PRINT', 'SOLID', 'METALLIC', 'FLOATER', 'SAFFIANO']);
const unitEnum = z.enum(['M', 'YD', 'KG']);
const statusEnum = z.enum(['ACTIVE', 'INACTIVE', 'DEVELOPING']);

export const productCreateSchema = z.object({
    canonical_name: z.string().min(1, '제품명을 입력하세요').max(300),
    brand: brandEnum,
    product_type: productTypeEnum,
    thickness_mm: z.number().positive().optional().nullable(),
    width_cm: z.number().positive().optional().nullable(),
    backing_type: z.string().max(100).optional().nullable(),
    is_double_sided: z.boolean().default(false),
    coach_t_code: z.string().max(30).optional().nullable(),
    moq: z.number().int().positive().optional().nullable(),
    unit: unitEnum.default('M'),
});

export const productUpdateSchema = productCreateSchema.partial().extend({
    status: statusEnum.optional(),
});

export type ProductCreateSchema = z.infer<typeof productCreateSchema>;
export type ProductUpdateSchema = z.infer<typeof productUpdateSchema>;
