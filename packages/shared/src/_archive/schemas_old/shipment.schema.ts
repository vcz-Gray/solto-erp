import { z } from 'zod';

export const shipmentCreateSchema = z.object({
    factory_id: z.string().uuid('공장을 선택하세요'),
    supplier_id: z.string().uuid('업체를 선택하세요').optional(),
    season_id: z.string().uuid('시즌을 선택하세요'),
    brand: z.enum(['MK', 'COACH', 'KS']),
    shipment_date: z.string().min(1, '출고일을 입력하세요'),
    ship_method: z.enum(['AIR', 'SEA', 'TRUCK']).optional(),
    destination: z.string().optional(),
    origin: z.string().optional(),
    shipment_type: z.enum(['EXPORT', 'DOMESTIC', 'SAMPLE']).default('EXPORT'),
    notes: z.string().nullable().optional(),
    lines: z
        .array(
            z.object({
                order_line_id: z.string().uuid(),
                shipped_quantity: z.number().positive('출고 수량은 0보다 커야 합니다'),
                roll_count: z.number().int().min(0).default(0),
                weight_kg: z.number().min(0).default(0),
            }),
        )
        .min(1, '최소 1개 라인을 선택하세요'),
});

export type ShipmentCreateInput = z.infer<typeof shipmentCreateSchema>;
