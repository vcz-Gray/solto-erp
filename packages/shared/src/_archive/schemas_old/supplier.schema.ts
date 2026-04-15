import { z } from 'zod';

export const supplierCreateSchema = z.object({
    name: z.string().min(1, '업체명을 입력하세요').max(200),
    short_name: z.string().min(1, '약칭을 입력하세요').max(50),
    country: z.string().max(50).optional().nullable(),
    region: z.string().max(100).optional().nullable(),
    brand_domain: z.array(z.enum(['MK', 'COACH', 'KS'])).default([]),
    po_format: z.enum(['PDF', 'XLS', 'XLSX', 'EMAIL', 'IMG']).optional().nullable(),
    payment_terms: z.string().max(200).optional().nullable(),
    contact_email: z.string().email().optional().nullable(),
    contact_name: z.string().max(100).optional().nullable(),
    sap_vendor_no: z.string().max(50).optional().nullable(),
    group_id: z.string().uuid().optional().nullable(),
});

export const supplierUpdateSchema = supplierCreateSchema.partial().extend({
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export type SupplierCreateSchema = z.infer<typeof supplierCreateSchema>;
export type SupplierUpdateSchema = z.infer<typeof supplierUpdateSchema>;
