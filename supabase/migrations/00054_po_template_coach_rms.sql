-- PO 양식 템플릿 — code_master 'po_template' 카테고리에 양식별 규칙 저장
-- 첫 시드: COACH_RMS (시몬느/RMS export Details 시트 53컬럼)
--
-- 사용: lib/po-template-engine.ts 가 이 row 들을 로드해서 detector + column_map 으로
--       deterministic 파싱. AI 는 헤더 시그니처 drift 검증에만 사용.

INSERT INTO code_master (category, code, label, label_en, sort_order, is_active, description, extra)
VALUES (
  'po_template',
  'COACH_RMS',
  'Coach RMPO Export (RMS)',
  'Coach RMPO Export (RMS)',
  10,
  TRUE,
  '코치 시스템 다운로드 엑셀 (General Info + Details 시트 53컬럼)',
  '{
    "detector": {
      "sheet_name_pattern": "^details?$",
      "required_headers": ["SP RMPO #", "CM Number"],
      "file_name_hints": ["RMPO", "RMS", "Confirm PO"]
    },
    "target_sheet_pattern": "^details?$",
    "group_by": "SP RMPO #",
    "row_filter": {
      "Line Status": ["Posted", "SP Amend"]
    },
    "brand_default": "COACH",
    "column_map": {
      "Created":                          { "field": "po_received_date", "parser": "date_us" },
      "SP Name":                          { "field": "sp_name" },
      "Line No.":                         { "field": "line_no", "parser": "int" },
      "Line Status":                      { "field": "line_status" },
      "SP RMPO #":                        { "field": "po_number" },
      "SAP Vendor #":                     { "field": "sap_vendor_id" },
      "CM Number":                        { "field": "raw_description" },
      "Full Color Name":                  { "field": "raw_color" },
      "Color Code":                       { "field": "raw_color_code" },
      "Brand":                            { "field": "brand" },
      "Material Name":                    { "field": "raw_material_name" },
      "UOM":                              { "field": "raw_unit" },
      "Final Color Approval":             { "field": "final_color_approval" },
      "QA Status":                        { "field": "qa_status" },
      "Order Priority":                   { "field": "order_priority" },
      "Open Qty":                         { "field": "open_qty", "parser": "number" },
      "SP Order Qty":                     { "field": "raw_qty", "parser": "number" },
      "Estimated Qty":                    { "field": "estimated_qty", "parser": "number" },
      "SP Orig Req Ex-Factory Date":      { "field": "request_delivery_date", "parser": "date_us" },
      "Estimated Ex-Factory Date":        { "field": "estimated_delivery_date", "parser": "date_us" },
      "RMS Orig Conf Ex-Factory Date":    { "field": "orig_conf_delivery_date", "parser": "date_us" },
      "Rev Ex-Factory Date":              { "field": "rev_delivery_date", "parser": "date_us" },
      "Current Conf Ex-Factory Date":     { "field": "delivery_date", "parser": "date_us" },
      "PO Change Reason":                 { "field": "change_reason" },
      "PO Cancel Reason":                 { "field": "cancel_reason" },
      "Ship Mode":                        { "field": "ship_mode" },
      "Estimated Ship Mode":              { "field": "estimated_ship_mode" },
      "Delay Reason":                     { "field": "delay_reason" },
      "Price":                            { "field": "raw_unit_price", "parser": "number" },
      "Currency":                         { "field": "raw_currency" },
      "Actual Price":                     { "field": "raw_actual_price", "parser": "number" }
    }
  }'::jsonb
)
ON CONFLICT (category, code) DO UPDATE SET
  label       = EXCLUDED.label,
  label_en    = EXCLUDED.label_en,
  description = EXCLUDED.description,
  extra       = EXCLUDED.extra,
  updated_at  = NOW();
