import { z } from 'zod';

export const orderLineUpdateSchema = z.object({
    quantity: z.number().min(0).optional(),
    shipped_quantity: z.number().min(0).optional(),
    selling_price: z.number().min(0).optional().nullable(),
    buying_price: z.number().min(0).optional().nullable(),
    base_price: z.number().min(0).optional().nullable(),
    tooling_cost: z.number().min(0).optional().nullable(),
    surcharge: z.number().min(0).optional().nullable(),
    supplier_requested_etd: z.string().optional().nullable(),
    factory_confirmed_etd: z.string().optional().nullable(),
    actual_ship_date: z.string().optional().nullable(),
    destination: z.string().max(200).optional().nullable(),
    ship_method: z.enum(['AIR', 'SEA', 'TRUCK']).optional().nullable(),
    invoice_number: z.string().max(100).optional().nullable(),
    pi_sent: z.boolean().optional(),
    bs_processed: z.boolean().optional(),
    dev_status: z.string().max(30).optional().nullable(),
    physical_test: z.enum(['PASS', 'FAIL', 'PENDING']).optional().nullable(),
    comments: z.string().optional().nullable(),
    row_color: z.enum(['WHITE', 'ORANGE', 'GRAY']).optional(),
    status: z.enum(['PENDING', 'PRODUCING', 'SHIPPED', 'COMPLETED', 'CANCELLED']).optional(),
});

export type OrderLineUpdateSchema = z.infer<typeof orderLineUpdateSchema>;
