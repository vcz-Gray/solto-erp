import type { POParseLine } from '../types/po';

export interface SerializedPOLine {
    line_number: number;
    raw_description: string | null;
    raw_color: string | null;
    raw_quantity: string | null;
    raw_unit_price: string | null;
    raw_unit: string | null;
    raw_delivery_date: string | null;
    raw_destination: string | null;
    raw_item_code: string | null;
    parsed_description: string | null;
    parsed_color: string | null;
    parsed_quantity: number | null;
    parsed_unit_price: number | null;
    parsed_unit: string | null;
    parsed_delivery_date: string | null;
    parsed_destination: string | null;
    parsed_item_code: string | null;
    matched_product_id: string | null;
    matched_color_id: string | null;
    product_match_confidence: number | null;
    color_match_confidence: number | null;
    is_new_product: boolean;
}

/** PO 라인을 JSON 직렬화 가능한 객체로 변환 */
export function serializePOLine(line: POParseLine): SerializedPOLine {
    return {
        line_number: line.line_number,
        raw_description: line.raw_description,
        raw_color: line.raw_color,
        raw_quantity: line.raw_quantity,
        raw_unit_price: line.raw_unit_price,
        raw_unit: line.raw_unit,
        raw_delivery_date: line.raw_delivery_date,
        raw_destination: line.raw_destination,
        raw_item_code: line.raw_item_code,
        parsed_description: line.parsed_description,
        parsed_color: line.parsed_color,
        parsed_quantity: line.parsed_quantity,
        parsed_unit_price: line.parsed_unit_price,
        parsed_unit: line.parsed_unit,
        parsed_delivery_date: line.parsed_delivery_date,
        parsed_destination: line.parsed_destination,
        parsed_item_code: line.parsed_item_code,
        matched_product_id: line.matched_product_id,
        matched_color_id: line.matched_color_id,
        product_match_confidence: line.product_match_confidence,
        color_match_confidence: line.color_match_confidence,
        is_new_product: line.is_new_product,
    };
}

/** JSON 객체를 PO 라인으로 역직렬화 */
export function deserializePOLine(
    json: SerializedPOLine,
): Omit<
    POParseLine,
    | 'id'
    | 'purchase_order_id'
    | 'line_status'
    | 'modified_by'
    | 'modified_at'
    | 'created_at'
    | 'updated_at'
> {
    return {
        line_number: json.line_number,
        raw_description: json.raw_description,
        raw_color: json.raw_color,
        raw_quantity: json.raw_quantity,
        raw_unit_price: json.raw_unit_price,
        raw_unit: json.raw_unit,
        raw_delivery_date: json.raw_delivery_date,
        raw_destination: json.raw_destination,
        raw_item_code: json.raw_item_code,
        parsed_description: json.parsed_description,
        parsed_color: json.parsed_color,
        parsed_quantity: json.parsed_quantity,
        parsed_unit_price: json.parsed_unit_price,
        parsed_unit: json.parsed_unit,
        parsed_delivery_date: json.parsed_delivery_date,
        parsed_destination: json.parsed_destination,
        parsed_item_code: json.parsed_item_code,
        matched_product_id: json.matched_product_id,
        matched_color_id: json.matched_color_id,
        product_match_confidence: json.product_match_confidence,
        color_match_confidence: json.color_match_confidence,
        is_new_product: json.is_new_product,
    };
}
