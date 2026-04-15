import { z } from 'zod';

export const purchaseOrderCreateSchema = z.object({
    po_number: z.string().min(1, 'PO 번호를 입력하세요').max(100),
    supplier_id: z.string().uuid('업체를 선택하세요'),
    season_id: z.string().uuid('시즌을 선택하세요'),
    brand: z.enum(['MK', 'COACH', 'KS']),
    received_date: z.string().min(1, '수신일을 입력하세요'),
    po_date: z.string().optional().nullable(),
    currency: z.string().max(3).optional().nullable(),
    notes: z.string().optional().nullable(),
});

export const parseTemplateCreateSchema = z.object({
    supplier_id: z.string().uuid('업체를 선택하세요'),
    template_name: z.string().min(1, '템플릿명을 입력하세요').max(200),
    file_format: z.enum(['PDF', 'XLS', 'XLSX', 'CSV', 'IMG']),
    header_row: z.number().int().min(1, '헤더 행 번호를 입력하세요'),
    data_start_row: z.number().int().min(1, '데이터 시작 행 번호를 입력하세요'),
    field_mapping: z.record(
        z.object({
            column: z.union([z.number(), z.string()]),
            row: z.number().optional(),
        }),
    ),
    special_rules: z
        .object({
            multi_sheet: z
                .object({
                    mode: z.enum(['all', 'specific']),
                    sheets: z.array(z.string()).optional(),
                })
                .optional(),
            merged_cells: z.object({ repeat_parent: z.boolean() }).optional(),
            header_pattern: z.string().optional(),
            end_condition: z.object({ empty_rows: z.number().int().min(1) }).optional(),
        })
        .optional(),
});

export const parseTemplateUpdateSchema = parseTemplateCreateSchema.partial();

export const parseLineUpdateSchema = z.object({
    parsed_description: z.string().optional().nullable(),
    parsed_color: z.string().optional().nullable(),
    parsed_quantity: z.number().min(0).optional().nullable(),
    parsed_unit_price: z.number().min(0).optional().nullable(),
    parsed_unit: z.string().max(5).optional().nullable(),
    parsed_delivery_date: z.string().optional().nullable(),
    parsed_destination: z.string().max(200).optional().nullable(),
    parsed_item_code: z.string().max(50).optional().nullable(),
    matched_product_id: z.string().uuid().optional().nullable(),
    matched_color_id: z.string().uuid().optional().nullable(),
});

export type PurchaseOrderCreateSchema = z.infer<typeof purchaseOrderCreateSchema>;
export type ParseTemplateCreateSchema = z.infer<typeof parseTemplateCreateSchema>;
export type ParseTemplateUpdateSchema = z.infer<typeof parseTemplateUpdateSchema>;
export type ParseLineUpdateSchema = z.infer<typeof parseLineUpdateSchema>;
