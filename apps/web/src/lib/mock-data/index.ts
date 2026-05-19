/**
 * 목업 데이터 — 퍼블리싱 검증용
 * DB 연동 전까지 화면 동작 확인에 사용
 * D04 스키마 + D08 통합 위클리 기반
 */

// ============================================================
// 코드 마스터 (D04a)
// ============================================================
export const MOCK_CODE_MASTER = {
  BRAND: [
    { category: 'BRAND', code: 'COACH', label: 'Coach', label_en: 'Coach', sort_order: 1, is_active: true },
    { category: 'BRAND', code: 'MK', label: 'Michael Kors', label_en: 'Michael Kors', sort_order: 2, is_active: true },
    { category: 'BRAND', code: 'KS', label: 'Kate Spade', label_en: 'Kate Spade', sort_order: 3, is_active: true },
    { category: 'BRAND', code: 'DOMESTIC', label: '국내 거래', label_en: 'Domestic', sort_order: 4, is_active: true },
  ],
  MATERIAL_TYPE: [
    { category: 'MATERIAL_TYPE', code: 'PVC', label: 'PVC', label_en: 'PVC', sort_order: 1, is_active: true },
    { category: 'MATERIAL_TYPE', code: 'PU', label: 'PU', label_en: 'PU', sort_order: 2, is_active: true },
    { category: 'MATERIAL_TYPE', code: 'GP4', label: 'GP4', label_en: 'GP4', sort_order: 3, is_active: true },
  ],
  ORDER_TYPE: [
    { category: 'ORDER_TYPE', code: 'BLANKET', label: '블랭킷', label_en: 'Blanket', sort_order: 1, is_active: true },
    { category: 'ORDER_TYPE', code: 'MTO', label: '확정오더', label_en: 'MTO', sort_order: 2, is_active: true },
    { category: 'ORDER_TYPE', code: 'PROJECT', label: '프로젝트', label_en: 'Project', sort_order: 3, is_active: true },
  ],
  SHIPMENT_TYPE: [
    { category: 'SHIPMENT_TYPE', code: 'KR_EXPORT', label: '한국 해외 출고', label_en: 'KR Export', sort_order: 1, is_active: true },
    { category: 'SHIPMENT_TYPE', code: 'VN_EXPORT', label: '베트남 출고', label_en: 'VN Export', sort_order: 2, is_active: true },
    { category: 'SHIPMENT_TYPE', code: 'KR_DOMESTIC', label: '국내 출고', label_en: 'KR Domestic', sort_order: 3, is_active: true },
  ],
  INVOICE_TYPE: [
    { category: 'INVOICE_TYPE', code: 'K', label: 'KR 해외', label_en: 'KR Export', sort_order: 1, is_active: true, extra: { prefix: 'K' } },
    { category: 'INVOICE_TYPE', code: 'V', label: 'VN 출고', label_en: 'VN Export', sort_order: 2, is_active: true, extra: { prefix: 'V' } },
    { category: 'INVOICE_TYPE', code: 'G', label: '국내 거래명세표', label_en: 'Domestic', sort_order: 3, is_active: true, extra: { prefix: 'G' } },
    { category: 'INVOICE_TYPE', code: 'ZERO', label: '전사지', label_en: 'Film', sort_order: 4, is_active: true, extra: { prefix: '0' } },
  ],
  PAYMENT_TERMS: [
    { category: 'PAYMENT_TERMS', code: 'TT_60', label: 'T/T 60일', label_en: 'T/T 60 days', sort_order: 1, is_active: true, extra: { days: 60 } },
    { category: 'PAYMENT_TERMS', code: 'TT_90', label: 'T/T 90일', label_en: 'T/T 90 days', sort_order: 2, is_active: true, extra: { days: 90 } },
    { category: 'PAYMENT_TERMS', code: 'TT_30', label: 'T/T 30일', label_en: 'T/T 30 days', sort_order: 3, is_active: true, extra: { days: 30 } },
  ],
  NC_CODE: [
    { category: 'NC_CODE', code: 'ARTICLE', label: '아이템 오류', label_en: 'Article', sort_order: 1, is_active: true },
    { category: 'NC_CODE', code: 'COLOR', label: '컬러 오류', label_en: 'Color', sort_order: 2, is_active: true },
    { category: 'NC_CODE', code: 'DEFECT', label: '결함', label_en: 'Defect', sort_order: 3, is_active: true },
  ],
}

// ============================================================
// 거래선 (SP)
// ============================================================
export const MOCK_BUSINESS_PARTNERS = [
  { bp_id: 'BP-DLUXE-CAM', bp_type: 'CUSTOMER', bp_level: 'ENTITY', parent_bp_id: 'BP-DLUXE', legal_name: "D'LUXE GROUP LIMITED (CAM)", kr_display_name: 'DLUXE CAMBODIA', vn_display_name: 'DLUXE CAM', country: 'KH', payment_terms: 'TT_60', brands: ['MK', 'COACH'] },
  { bp_id: 'BP-DLUXE-BAT', bp_type: 'CUSTOMER', bp_level: 'ENTITY', parent_bp_id: 'BP-DLUXE', legal_name: 'DLX BAGS PHILIPPINES, INC.', kr_display_name: 'DLUXE BATAAN', vn_display_name: 'DLUXE BATAAN (DLX BAGS)', country: 'PH', payment_terms: 'TT_60', brands: ['MK', 'COACH'] },
  { bp_id: 'BP-SUPERL-CAM', bp_type: 'CUSTOMER', bp_level: 'ENTITY', parent_bp_id: 'BP-SUPERL', legal_name: 'SUPERL (CAMBODIA) CO., LTD.', kr_display_name: 'SUPERL(CAMBODIA)', vn_display_name: 'SUPERL CAM', country: 'KH', payment_terms: 'TT_60', brands: ['MK', 'COACH', 'KS'] },
  { bp_id: 'BP-JS-DG', bp_type: 'CUSTOMER', bp_level: 'ENTITY', parent_bp_id: 'BP-JS', legal_name: 'JS CORPORATION', kr_display_name: 'JS CORPORATION', vn_display_name: 'JS DG', country: 'CN', payment_terms: 'TT_60', brands: ['MK'] },
  { bp_id: 'BP-SIMONE', bp_type: 'CUSTOMER', bp_level: 'ENTITY', legal_name: '시몬느액세서리컬렉션', kr_display_name: '시몬느', country: 'KR', payment_terms: 'TT_60', brands: ['COACH', 'DOMESTIC'] },
  { bp_id: 'BP-PUNGKOOK', bp_type: 'CUSTOMER', bp_level: 'ENTITY', legal_name: '풍국', kr_display_name: '풍국', country: 'KR', payment_terms: 'TT_60', brands: ['MK', 'DOMESTIC'] },
  { bp_id: 'BP-YUSUNG', bp_type: 'FACTORY', bp_level: 'FACTORY', legal_name: '㈜유성 C&F', kr_display_name: '유성', country: 'KR', factory_code: 'W' },
  { bp_id: 'BP-C1', bp_type: 'FACTORY', bp_level: 'FACTORY', legal_name: '씨원케미칼', kr_display_name: '씨원', country: 'KR', factory_code: 'M' },
  { bp_id: 'BP-CNS', bp_type: 'FACTORY', bp_level: 'FACTORY', legal_name: '씨앤에스', kr_display_name: '씨앤에스', country: 'KR', factory_code: 'S' },
  { bp_id: 'BP-FULIN', bp_type: 'FACTORY', bp_level: 'FACTORY', legal_name: 'FULIN PLASTIC INDUSTRY', kr_display_name: 'FULIN', country: 'VN', factory_code: 'FL' },
]

// ============================================================
// 아이템
// ============================================================
export const MOCK_ITEMS = [
  { item_id: 'SOLTO-001', common_name: 'Softer PVC 1.15mm', material_type: 'PVC', thickness_mm: 1.15, hs_code: '39211200', country_of_origin: 'KR', m_per_roll: 25, kg_per_roll: 34.8, status: 'ACTIVE' },
  { item_id: 'SOLTO-002', common_name: 'Nappa PU 0.78mm', material_type: 'PU', thickness_mm: 0.78, hs_code: '39211391', country_of_origin: 'KR', m_per_roll: 50, kg_per_roll: 24.75, status: 'ACTIVE' },
  { item_id: 'SOLTO-003', common_name: 'MK SIG MD 1.6mm', material_type: 'PVC', thickness_mm: 1.6, hs_code: '39211200', country_of_origin: 'KR', m_per_roll: 25, kg_per_roll: 40.2, status: 'ACTIVE' },
  { item_id: 'SOLTO-004', common_name: 'MK SOLTO SAFFIANO 0.6mm', material_type: 'PVC', thickness_mm: 0.6, hs_code: '39211200', country_of_origin: 'KR', m_per_roll: 30, kg_per_roll: 15.13, status: 'ACTIVE' },
  { item_id: 'SOLTO-005', common_name: 'MK SOLTO SAFFIANO 0.8mm', material_type: 'PVC', thickness_mm: 0.8, hs_code: '39211200', country_of_origin: 'KR', m_per_roll: 30, kg_per_roll: 20.5, status: 'ACTIVE' },
  { item_id: 'SOLTO-006', common_name: 'MK SOLTO CROSSGRAIN 1.0mm', material_type: 'PVC', thickness_mm: 1.0, hs_code: '39211200', country_of_origin: 'KR', m_per_roll: 25, kg_per_roll: 25.0, status: 'ACTIVE' },
]

// ============================================================
// 통합 위클리 (D08 38필드 — 핵심 목업)
// ============================================================
/** D08 통합 위클리 38필드 — 전체 반영 */
export interface MockSalesOrder {
  // [A] 식별 (6)
  order_id: string
  brand: string                           // ① 브랜드
  sp_name: string                         // ② 거래선
  sp_id: string
  po_number: string                       // ③ PO#
  item_name: string                       // ④ 아이템
  item_id: string
  color: string                           // ⑤ 컬러
  division: string | null                 // ⑥ 구분 (OUTLET/MAINLINE/HB/FW)

  // [B] 수량 (4)
  order_qty_m: number                     // ⑦ 오더 수량
  shipped_qty_m: number                   // ⑧ 출고 수량
  open_qty_m: number                      // ⑨ 잔여 (자동: 오더-출고)
  unit: string                            // ⑩ 단위 (M)

  // [C] 가격 (5)
  factory_price: number | null            // ⑪ 공장 매입가
  buying_price: number | null             // ⑫ Buying
  selling_price: number | null            // ⑬ Selling
  tooling_cost: number                    // ⑭ Tooling (Coach)
  surcharge: number                       // ⑮ Surcharge (Coach)

  // [D] 일정 (7)
  order_date: string                      // ⑯ PO 접수일
  sp_request_date: string | null          // ⑰ SP 납기
  confirmed_xmill: string | null          // ⑱ 공장 납기
  actual_ship_date: string | null         // ⑲ 실출하일
  lead_time_weeks: number | null          // ⑳ 리드타임
  plan_month: string | null               // ㉑ 계획월
  season: string | null                   // ㉒ 시즌

  // [E] 출하/문서 (8)
  factory_name: string                    // ㉓ 배정 공장
  factory_id: string
  ship_to_destination: string             // ㉔ 목적지
  ship_to_country: string
  ship_mode: string                       // ㉕ 운송 (SEA/AIR/COURIER)
  invoice_number: string | null           // ㉖ 인보이스#
  pi_issued: boolean                      // ㉗ PI 발행
  pi_issued_date: string | null
  stpo_number: string | null              // ㉘ STPO#
  bs_reflected: boolean                   // ㉙ B&S 반영
  ml_flag: boolean                        // ㉚ ML 사용

  // [F] 품질/기타 (8)
  development_status: string | null       // ㉛ 개발 상태
  physical_test: string | null            // ㉜ 물리 테스트
  chemical_test: string | null            // ㉝ 화학 테스트
  tc_number: string | null                // ㉞ TC#
  order_type: string                      // ㉟ 오더 타입
  order_priority: string | null           // ㊱ 우선순위
  comments: string | null                 // ㊲ 변동 이력
  payment_terms: string                   // ㊳ 결제 조건

  // 상태
  status: string
  packing_status: string | null           // VN 패킹

  // ── 🆕 INT-010 확장 ──
  price_source?: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE'  // 단가 출처
  parent_order_id?: string | null         // 부모 오더 (단가별 행분리 시)
  color_validity?: 'CONFIRMED' | 'EXPIRING' | 'EXPIRED' | 'PENDING'  // 컬러 유효성
  shipments?: Array<{                     // 분할 출고 이력
    invoice_number: string
    ship_date: string
    qty_m: number
  }>
}

export const MOCK_SALES_ORDERS: MockSalesOrder[] = [
  {
    order_id: 'SO-2026-000001', brand: 'MK', sp_name: 'DLUXE BATAAN', sp_id: 'BP-DLUXE-BAT',
    po_number: '1000095063MKTE B', item_name: 'MK SIG SM', item_id: 'SOLTO-001',
    color: 'BROWN', division: 'OUTLET', order_qty_m: 500, shipped_qty_m: 500, open_qty_m: 0, unit: 'M',
    factory_price: 7.25, buying_price: 7.25, selling_price: 10.20, tooling_cost: 0, surcharge: 0,
    order_date: '2026-01-15', sp_request_date: '2026-03-15', confirmed_xmill: '2026-03-10',
    actual_ship_date: '2026-03-10', lead_time_weeks: 5, plan_month: '2026 MAR PLAN', season: 'FA27',
    factory_name: '유성', factory_id: 'BP-YUSUNG',
    ship_to_destination: 'BATAAN', ship_to_country: 'PH', ship_mode: 'SEA',
    invoice_number: 'ST-26-K0108', pi_issued: true, pi_issued_date: '2026-01-17',
    stpo_number: 'STPO-26-001', bs_reflected: true, ml_flag: false,
    development_status: null, physical_test: 'PASS', chemical_test: 'PASS',
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: '03/10: 출고완료', payment_terms: 'TT_60',
    status: 'SHIPPED', packing_status: null,
  },
  {
    order_id: 'SO-2026-000002', brand: 'MK', sp_name: 'SUPERL(CAMBODIA)', sp_id: 'BP-SUPERL-CAM',
    po_number: 'EH-202604/00123', item_name: 'MK SOLTO SAFFIANO 0.8mm', item_id: 'SOLTO-005',
    color: 'NAVY', division: 'MAINLINE', order_qty_m: 200, shipped_qty_m: 0, open_qty_m: 200, unit: 'M',
    factory_price: 6.10, buying_price: 6.10, selling_price: 8.55, tooling_cost: 0, surcharge: 0,
    order_date: '2026-04-10', sp_request_date: '2026-05-25', confirmed_xmill: null,
    actual_ship_date: null, lead_time_weeks: 5, plan_month: '2026 MAY PLAN', season: 'FA27',
    factory_name: '씨원', factory_id: 'BP-C1',
    ship_to_destination: 'CAMBODIA', ship_to_country: 'KH', ship_mode: 'SEA',
    invoice_number: null, pi_issued: false, pi_issued_date: null,
    stpo_number: null, bs_reflected: false, ml_flag: false,
    development_status: null, physical_test: 'PENDING', chemical_test: 'PENDING',
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: null, payment_terms: 'TT_60',
    status: 'CONFIRMED', packing_status: null,
  },
  {
    order_id: 'SO-2026-000003', brand: 'COACH', sp_name: '시몬느', sp_id: 'BP-SIMONE',
    po_number: 'MPO2066115-CK23055', item_name: 'T-83809-92', item_id: 'SOLTO-002',
    color: 'SIGCTEXT BROWN/KAHKI - P15164', division: null, order_qty_m: 5, shipped_qty_m: 5, open_qty_m: 0, unit: 'M',
    factory_price: 25.20, buying_price: 25.20, selling_price: 30.60, tooling_cost: 0, surcharge: 0,
    order_date: '2026-01-09', sp_request_date: '2026-01-19', confirmed_xmill: '2026-01-19',
    actual_ship_date: '2026-01-24', lead_time_weeks: 6, plan_month: '2026 JAN PLAN', season: 'SP26',
    factory_name: 'FULIN', factory_id: 'BP-FULIN',
    ship_to_destination: 'SIMONE CAM', ship_to_country: 'KH', ship_mode: 'SEA',
    invoice_number: 'ST-26-V0170', pi_issued: true, pi_issued_date: '2026-01-10',
    stpo_number: 'STPO-26-002', bs_reflected: true, ml_flag: true,
    development_status: null, physical_test: 'PASS', chemical_test: 'PASS',
    tc_number: '00159834', order_type: 'BLANKET', order_priority: 'SP Chase',
    comments: '01/24: 출고완료 / ML 사용건', payment_terms: 'TT_90',
    status: 'CLOSED', packing_status: 'SHIPPED',
    // INT-010: ML 사용 오더, 컬러 유효성 만료 임박
    price_source: 'ML', color_validity: 'EXPIRING',
    shipments: [{ invoice_number: 'ST-26-V0170', ship_date: '2026-01-24', qty_m: 5 }],
  },
  {
    order_id: 'SO-2026-000004', brand: 'MK', sp_name: 'JS CORPORATION', sp_id: 'BP-JS-DG',
    po_number: '1260131-090', item_name: 'MK SIG SM', item_id: 'SOLTO-001',
    color: 'BLACK', division: 'OUTLET', order_qty_m: 1000, shipped_qty_m: 400, open_qty_m: 600, unit: 'M',
    factory_price: 7.25, buying_price: 7.25, selling_price: 10.20, tooling_cost: 0, surcharge: 0,
    order_date: '2026-02-20', sp_request_date: '2026-04-20', confirmed_xmill: '2026-04-15',
    actual_ship_date: '2026-04-10', lead_time_weeks: 5, plan_month: '2026 APR PLAN', season: 'FA27',
    factory_name: '유성', factory_id: 'BP-YUSUNG',
    ship_to_destination: 'DONGGUAN', ship_to_country: 'CN', ship_mode: 'SEA',
    invoice_number: 'ST-26-K0095', pi_issued: true, pi_issued_date: '2026-02-22',
    stpo_number: 'STPO-26-003', bs_reflected: false, ml_flag: false,
    development_status: null, physical_test: 'PASS', chemical_test: null,
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: '04/10: 1차 400m 출고 / 잔여 600m 5월 예정', payment_terms: 'TT_60',
    status: 'PARTIALLY_SHIPPED', packing_status: null,
    // INT-010: 분할 출고 (복수 인보이스)
    price_source: 'NEW', color_validity: 'CONFIRMED',
    shipments: [
      { invoice_number: 'ST-26-K0095', ship_date: '2026-04-10', qty_m: 400 },
    ],
  },
  // INT-010: 같은 PO 내 단가 분리 예시 (SO-2026-000004와 동일 PO)
  {
    order_id: 'SO-2026-000004-ML', brand: 'MK', sp_name: 'JS CORPORATION', sp_id: 'BP-JS-DG',
    po_number: '1260131-090', item_name: 'MK SIG SM', item_id: 'SOLTO-001',
    color: 'BLACK', division: 'OUTLET', order_qty_m: 200, shipped_qty_m: 200, open_qty_m: 0, unit: 'M',
    factory_price: 5.80, buying_price: 5.80, selling_price: 8.50, tooling_cost: 0, surcharge: 0,
    order_date: '2026-02-20', sp_request_date: '2026-04-20', confirmed_xmill: '2026-04-05',
    actual_ship_date: '2026-04-05', lead_time_weeks: 2, plan_month: '2026 APR PLAN', season: 'FA27',
    factory_name: '유성', factory_id: 'BP-YUSUNG',
    ship_to_destination: 'DONGGUAN', ship_to_country: 'CN', ship_mode: 'SEA',
    invoice_number: 'ST-26-K0090', pi_issued: true, pi_issued_date: '2026-02-22',
    stpo_number: null, bs_reflected: true, ml_flag: true,
    development_status: null, physical_test: 'PASS', chemical_test: null,
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: 'ML 우선 소진 200m', payment_terms: 'TT_60',
    status: 'SHIPPED', packing_status: null,
    price_source: 'ML', parent_order_id: 'SO-2026-000004', color_validity: 'CONFIRMED',
    shipments: [{ invoice_number: 'ST-26-K0090', ship_date: '2026-04-05', qty_m: 200 }],
  },
  {
    order_id: 'SO-2026-000005', brand: 'MK', sp_name: 'DLUXE CAMBODIA', sp_id: 'BP-DLUXE-CAM',
    po_number: '1000098765MKTE P', item_name: 'MK SOLTO CROSSGRAIN 1.0mm', item_id: 'SOLTO-006',
    color: 'LUGGAGE', division: 'MAINLINE', order_qty_m: 350, shipped_qty_m: 0, open_qty_m: 350, unit: 'M',
    factory_price: 7.50, buying_price: 7.50, selling_price: 9.80, tooling_cost: 0, surcharge: 0,
    order_date: '2026-04-14', sp_request_date: '2026-06-10', confirmed_xmill: null,
    actual_ship_date: null, lead_time_weeks: null, plan_month: '2026 JUN PLAN', season: 'FA27',
    factory_name: '', factory_id: '',
    ship_to_destination: 'CAMBODIA', ship_to_country: 'KH', ship_mode: 'SEA',
    invoice_number: null, pi_issued: false, pi_issued_date: null,
    stpo_number: null, bs_reflected: false, ml_flag: false,
    development_status: 'IN_PROGRESS', physical_test: null, chemical_test: null,
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: null, payment_terms: 'TT_60',
    status: 'DRAFT', packing_status: null,
  },
  {
    order_id: 'SO-2026-000006', brand: 'DOMESTIC', sp_name: '풍국', sp_id: 'BP-PUNGKOOK',
    po_number: 'PN-260401', item_name: 'MK SIG SM', item_id: 'SOLTO-001',
    color: 'BLACK', division: null, order_qty_m: 3000, shipped_qty_m: 0, open_qty_m: 3000, unit: 'M',
    factory_price: 13020, buying_price: 13020, selling_price: 15100, tooling_cost: 0, surcharge: 0,
    order_date: '2026-04-01', sp_request_date: '2026-04-30', confirmed_xmill: '2026-04-25',
    actual_ship_date: null, lead_time_weeks: 4, plan_month: '2026 APR PLAN', season: 'T26',
    factory_name: '유성', factory_id: 'BP-YUSUNG',
    ship_to_destination: 'BENTRE', ship_to_country: 'KR', ship_mode: 'SEA',
    invoice_number: null, pi_issued: false, pi_issued_date: null,
    stpo_number: 'STPO-26-010', bs_reflected: false, ml_flag: false,
    development_status: null, physical_test: 'PASS', chemical_test: null,
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: '04/15: 생산 진행중 (유성)', payment_terms: 'TT_60',
    status: 'IN_PRODUCTION', packing_status: null,
  },
  {
    order_id: 'SO-2026-000007', brand: 'KS', sp_name: 'SUPERL(CAMBODIA)', sp_id: 'BP-SUPERL-CAM',
    po_number: 'ES-202601/00601', item_name: 'T-82443-88', item_id: 'SOLTO-002',
    color: 'KS DKBGE MLT SLG ST2', division: null, order_qty_m: 70, shipped_qty_m: 70, open_qty_m: 0, unit: 'M',
    factory_price: 9.80, buying_price: 9.80, selling_price: 12.50, tooling_cost: 0, surcharge: 0,
    order_date: '2026-01-20', sp_request_date: '2026-02-28', confirmed_xmill: '2026-02-20',
    actual_ship_date: '2026-02-20', lead_time_weeks: 5, plan_month: '2026 FEB PLAN', season: 'SP26',
    factory_name: 'FULIN', factory_id: 'BP-FULIN',
    ship_to_destination: 'CAMBODIA', ship_to_country: 'KH', ship_mode: 'SEA',
    invoice_number: 'ST-26-V0045', pi_issued: true, pi_issued_date: '2026-01-22',
    stpo_number: 'STPO-26-004', bs_reflected: true, ml_flag: false,
    development_status: null, physical_test: 'PASS', chemical_test: 'PASS',
    tc_number: '00168221', order_type: 'BLANKET', order_priority: null,
    comments: '02/20: 출고완료', payment_terms: 'TT_90',
    status: 'CLOSED', packing_status: 'SHIPPED',
  },
  {
    order_id: 'SO-2026-000008', brand: 'MK', sp_name: 'DLUXE BATAAN', sp_id: 'BP-DLUXE-BAT',
    po_number: '1000095064MKTE B', item_name: 'MK SIG MD', item_id: 'SOLTO-003',
    color: 'BLACK', division: 'OUTLET', order_qty_m: 300, shipped_qty_m: 0, open_qty_m: 300, unit: 'M',
    factory_price: 6.80, buying_price: 6.80, selling_price: 8.60, tooling_cost: 0, surcharge: 0,
    order_date: '2026-04-14', sp_request_date: '2026-05-30', confirmed_xmill: '2026-05-25',
    actual_ship_date: null, lead_time_weeks: 5, plan_month: '2026 MAY PLAN', season: 'FA27',
    factory_name: '유성', factory_id: 'BP-YUSUNG',
    ship_to_destination: 'BATAAN', ship_to_country: 'PH', ship_mode: 'SEA',
    invoice_number: null, pi_issued: false, pi_issued_date: null,
    stpo_number: null, bs_reflected: false, ml_flag: false,
    development_status: null, physical_test: null, chemical_test: null,
    tc_number: null, order_type: 'MTO', order_priority: null,
    comments: null, payment_terms: 'TT_60',
    status: 'CONFIRMED', packing_status: null,
  },
]

// ============================================================
// CEO 대시보드 목업
// ============================================================
export const MOCK_DASHBOARD = {
  kpi: {
    margin_pct: 39.9,
    margin_change: 2.1,
    delivery_rate: 96.6,
    nc_rate: 2.3,
    ml_consumption_rate: 78,
  },
  by_brand: [
    { brand: 'COACH', selling_total: 812000, buying_total: 479000, margin_amount: 333000, margin_pct: 41.0, trend: 'UP' as const },
    { brand: 'MK', selling_total: 385000, buying_total: 239000, margin_amount: 146000, margin_pct: 38.0, trend: 'DOWN' as const },
    { brand: 'KS', selling_total: 37000, buying_total: 21000, margin_amount: 16000, margin_pct: 42.0, trend: 'FLAT' as const },
    { brand: 'DOMESTIC', selling_total: 123000000, buying_total: 89000000, margin_amount: 34000000, margin_pct: 27.6, trend: 'FLAT' as const },
  ],
  receivables: {
    total: 456789,
    normal: 234000,
    warning: 156000,
    critical: 66789,
    overdue_count: 3,
  },
  alerts: [
    { type: 'RECEIVABLE', severity: 'CRITICAL' as const, message: '미수금 60일 초과: JS CORPORATION $28,000', link: '/finance/receivables' },
    { type: 'PI', severity: 'WARNING' as const, message: 'PI 3일 초과 미발행: 2건', link: '/weekly?pi_overdue=true' },
    { type: 'NC', severity: 'WARNING' as const, message: 'NC 미해결: 5건', link: '/quality/nc' },
  ],
  pending_approvals: { bs_count: 2, stpo_count: 1 },
}

// ============================================================
// B&S 목업
// ============================================================
export const MOCK_BS = [
  { bs_id: 1, invoice_id: 'ST-26-K0108', bs_region: 'KR', brand: 'MK', factory_name: '유성', item_name: 'MK SIG SM', qty_m: 500, buying_amount: 3625000, buying_currency: 'KRW', selling_amount: 5100, selling_currency: 'USD', margin_pct: 46.6, etd: '2026-03-10', plan_month: '2026 MAR PLAN', approval_status: 'APPROVED' },
  { bs_id: 2, invoice_id: 'ST-26-V0170', bs_region: 'VN', brand: 'COACH', factory_name: 'FULIN', item_name: 'T-83809-92', qty_m: 5, buying_amount: 126, buying_currency: 'USD', selling_amount: 153, selling_currency: 'USD', margin_pct: 17.6, etd: '2026-01-19', plan_month: '2026 JAN PLAN', approval_status: 'APPROVED' },
  { bs_id: 3, invoice_id: 'ST-26-K0095', bs_region: 'KR', brand: 'MK', factory_name: '유성', item_name: 'MK SIG SM', qty_m: 400, buying_amount: 2900000, buying_currency: 'KRW', selling_amount: 4080, selling_currency: 'USD', margin_pct: 45.2, etd: '2026-04-10', plan_month: '2026 APR PLAN', approval_status: 'SUBMITTED' },
]

// ============================================================
// 미수금 목업
// ============================================================
export const MOCK_RECEIVABLES = [
  { receivable_id: 1, invoice_number: 'ST-26-K0095', sp_name: 'JS CORPORATION', amount: 28000, currency: 'USD', due_date: '2026-02-10', paid_amount: 0, status: 'OVERDUE', days_overdue: 65 },
  { receivable_id: 2, invoice_number: 'ST-26-K0108', sp_name: 'DLUXE BATAAN', amount: 5100, currency: 'USD', due_date: '2026-05-14', paid_amount: 0, status: 'OPEN', days_overdue: 0 },
  { receivable_id: 3, invoice_number: 'ST-26-V0045', sp_name: 'SUPERL(CAMBODIA)', amount: 875, currency: 'USD', due_date: '2026-04-20', paid_amount: 875, status: 'PAID', days_overdue: 0 },
]

// ============================================================
// NC 목업
// ============================================================
export const MOCK_NC = [
  { nc_id: 1, nc_stage: 'PRE_SHIPMENT', brand: 'COACH', sp_name: '시몬느', item_name: 'T-79771-88', nc_code: 'COLOR', defective_qty_m: 200, cps_qty_m: 200, status: 'OPEN', called_out_date: '2026-04-12' },
  { nc_id: 2, nc_stage: 'POST_SHIPMENT', brand: 'MK', sp_name: 'DLUXE BATAAN', item_name: 'MK SIG SM', nc_code: 'DEFECT', defective_qty_m: 50, cps_qty_m: 50, status: 'CPS_PENDING', called_out_date: '2026-04-10' },
  { nc_id: 3, nc_stage: 'POST_SHIPMENT', brand: 'MK', sp_name: 'JS CORPORATION', item_name: 'MK SIG MD', nc_code: 'ARTICLE', defective_qty_m: 30, cps_qty_m: 30, status: 'CLOSED', called_out_date: '2026-03-28' },
]

// ============================================================
// 알림 목업
// ============================================================
export const MOCK_NOTIFICATIONS = [
  { id: '1', type: 'SYSTEM', category: 'receivable_overdue', title: '미수금 60일 초과', body: 'JS CORPORATION $28,000 (72일 경과)', link: '/finance/receivables', is_read: false, created_at: '2026-04-15T10:23:00Z' },
  { id: '2', type: 'SYSTEM', category: 'pi_overdue', title: 'PI 3일 초과 미발행', body: 'SO-2026-000002, SO-2026-000005 — 2건', link: '/weekly?pi_overdue=true', is_read: false, created_at: '2026-04-15T09:50:00Z' },
  { id: '3', type: 'TASK', category: 'po_parsed', title: 'PO AI 분석 완료', body: 'POWER LOONG — 2건', link: '/po', is_read: false, created_at: '2026-04-15T09:30:00Z' },
  { id: '4', type: 'APPROVAL', category: 'bs_approval', title: 'B&S 결재 요청', body: '4월 2주차 B&S 결재 요청 (출고팀)', link: '/finance/bs', is_read: true, created_at: '2026-04-14T16:00:00Z' },
]

// ============================================================
// 조직도 목업
// ============================================================
export const MOCK_ORG = {
  departments: [
    {
      id: 'kr-hq', name: '한국 본사', name_en: 'Korea HQ', location: 'KR',
      children: [
        { id: 'mk-order', name: 'MK 오더팀', members: [
          { name: 'Stanley', role: 'MK 오더 매니저', email: 'stanley@solto.biz', avatar: null },
          { name: 'Eddy', role: 'MK 오더', email: 'eddy@solto.biz', avatar: null },
        ]},
        { id: 'coach-order', name: 'Coach 오더팀', members: [
          { name: 'Darlene', role: 'Coach 오더 매니저', email: 'darlene@solto.biz', avatar: null },
          { name: 'Rowan', role: 'Coach 오더', email: 'rowan@solto.biz', avatar: null },
        ]},
        { id: 'dev', name: '개발팀', members: [
          { name: 'James', role: '개발 매니저', email: 'james@solto.biz', avatar: null },
          { name: 'Kelly', role: '개발', email: 'kelly@solto.biz', avatar: null },
        ]},
        { id: 'ship', name: '출고팀', members: [] },
        { id: 'acc', name: '경리팀', members: [] },
      ],
    },
    {
      id: 'vn', name: '베트남', name_en: 'Vietnam', location: 'VN',
      children: [
        { id: 'vn-sales', name: 'VN Sales', members: [
          { name: 'Julia', role: 'VN Sales 매니저', email: 'julia@solto.biz', avatar: null },
          { name: 'Jessica', role: '월간 보고', email: 'jessica@solto.biz', avatar: null },
          { name: 'Mary', role: '결제 보고', email: 'mary@solto.biz', avatar: null },
        ]},
        { id: 'vn-pdt', name: 'VN PDT', members: [
          { name: 'Henry', role: '테스트/스펙', email: 'henry@solto.biz', avatar: null },
          { name: 'Jamie', role: 'MK 전담/필름', email: 'jamie@solto.biz', avatar: null },
          { name: 'Selena', role: '검사/품질', email: 'selena@solto.biz', avatar: null },
          { name: 'Luffy', role: 'STD 보관', email: 'luffy@solto.biz', avatar: null },
        ]},
        { id: 'vn-design', name: 'VN Design', members: [] },
        { id: 'vn-dev', name: 'VN Dev', members: [
          { name: 'Sam', role: '시즌 개발', email: 'sam@solto.biz', avatar: null },
          { name: 'Jasmine', role: '컬러 스탠다드', email: 'jasmine@solto.biz', avatar: null },
          { name: 'Bella', role: '샘플/배송', email: 'bella@solto.biz', avatar: null },
        ]},
        { id: 'vn-fin', name: 'VN Finance', members: [
          { name: 'Eric', role: 'VN B&S', email: 'eric@solto.biz', avatar: null },
        ]},
      ],
    },
  ],
}

// ============================================================
// M1: 마스터 데이터 — 아이템 상세 + alias + 컬러
// ============================================================

export interface MockItemDetail {
  item_id: string
  common_name: string
  material_type: string
  thickness_mm: number
  width_cm: number
  hs_code: string
  country_of_origin: string
  backing: string
  composition: string
  m_per_roll: number
  kg_per_roll: number
  status: 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED'
  aliases: { alias_name: string; brand: string; sp_name: string }[]
  colors: {
    color_code: string
    color_name: string
    hex: string
    status: string
    // 🆕 INT-010: 유효성 관리
    confirmed_at?: string | null   // 바이어 승인일
    expires_at?: string | null     // 유효기간 종료
    approval_status?: 'CONFIRMED' | 'EXPIRING' | 'EXPIRED' | 'PENDING'
  }[]
}

export const MOCK_ITEM_DETAILS: MockItemDetail[] = [
  {
    item_id: 'SOLTO-001', common_name: 'Softer PVC 1.15mm', material_type: 'PVC',
    thickness_mm: 1.15, width_cm: 139.5, hs_code: '39211200', country_of_origin: 'KR',
    backing: 'TC Knit', composition: 'PVC 67% / Cotton 23% / Polyester 10%',
    m_per_roll: 25, kg_per_roll: 34.8, status: 'ACTIVE',
    aliases: [
      { alias_name: 'T-79788-88', brand: 'COACH', sp_name: 'DLUXE' },
      { alias_name: 'MK SIG SM', brand: 'MK', sp_name: 'SUPERL' },
      { alias_name: 'FABMKS0000294', brand: 'MK', sp_name: 'JS' },
    ],
    colors: [
      { color_code: 'P25888', color_name: 'BROWN', hex: '#8B4513', status: 'ACTIVE',
        confirmed_at: '2026-01-15', expires_at: '2027-01-14', approval_status: 'CONFIRMED' },
      { color_code: 'P17276', color_name: 'BLACK', hex: '#1A1A1A', status: 'ACTIVE',
        confirmed_at: '2025-06-01', expires_at: '2026-05-15', approval_status: 'EXPIRING' },
      { color_code: 'P18832', color_name: 'NAVY', hex: '#1B2A4A', status: 'ACTIVE',
        confirmed_at: '2025-03-01', expires_at: '2026-03-01', approval_status: 'EXPIRED' },
      { color_code: 'P25110', color_name: 'KHAKI', hex: '#B8A67E', status: 'ACTIVE',
        confirmed_at: null, expires_at: null, approval_status: 'PENDING' },
    ],
  },
  {
    item_id: 'SOLTO-002', common_name: 'Nappa PU 0.78mm', material_type: 'PU',
    thickness_mm: 0.78, width_cm: 150, hs_code: '39211391', country_of_origin: 'KR',
    backing: 'Non-woven', composition: 'PU 55% / Polyester 45%',
    m_per_roll: 50, kg_per_roll: 24.75, status: 'ACTIVE',
    aliases: [
      { alias_name: 'T-84866-P17', brand: 'COACH', sp_name: 'SIMONE' },
      { alias_name: 'NAPPA PU 0.78', brand: 'MK', sp_name: 'DLUXE' },
    ],
    colors: [
      { color_code: 'C10012', color_name: 'BLACK', hex: '#0D0D0D', status: 'ACTIVE' },
      { color_code: 'C10045', color_name: 'CREAM', hex: '#F5E6CA', status: 'ACTIVE' },
    ],
  },
  {
    item_id: 'SOLTO-003', common_name: 'MK SIG MD 1.6mm', material_type: 'PVC',
    thickness_mm: 1.6, width_cm: 139.5, hs_code: '39211200', country_of_origin: 'KR',
    backing: 'TC Knit', composition: 'PVC 70% / Cotton 20% / Polyester 10%',
    m_per_roll: 25, kg_per_roll: 40.2, status: 'ACTIVE',
    aliases: [
      { alias_name: 'MK SIG MD', brand: 'MK', sp_name: 'SUPERL' },
      { alias_name: 'FABMKS0000301', brand: 'MK', sp_name: 'PUNGKOOK' },
    ],
    colors: [
      { color_code: 'M30010', color_name: 'BROWN', hex: '#8B4513', status: 'ACTIVE' },
      { color_code: 'M30011', color_name: 'BLACK', hex: '#1A1A1A', status: 'ACTIVE' },
      { color_code: 'M30022', color_name: 'VANILLA', hex: '#F3E5AB', status: 'ACTIVE' },
    ],
  },
  {
    item_id: 'SOLTO-004', common_name: 'MK SOLTO SAFFIANO 0.6mm', material_type: 'PVC',
    thickness_mm: 0.6, width_cm: 139.5, hs_code: '39211200', country_of_origin: 'KR',
    backing: 'Release Paper', composition: 'PVC 75% / Paper 25%',
    m_per_roll: 30, kg_per_roll: 15.13, status: 'ACTIVE',
    aliases: [
      { alias_name: 'MK SAFFIANO 0.6', brand: 'MK', sp_name: 'DLUXE' },
    ],
    colors: [
      { color_code: 'S60001', color_name: 'BLACK', hex: '#0A0A0A', status: 'ACTIVE' },
      { color_code: 'S60002', color_name: 'LUGGAGE', hex: '#8B6914', status: 'ACTIVE' },
    ],
  },
  {
    item_id: 'SOLTO-005', common_name: 'MK SOLTO SAFFIANO 0.8mm', material_type: 'PVC',
    thickness_mm: 0.8, width_cm: 139.5, hs_code: '39211200', country_of_origin: 'KR',
    backing: 'Release Paper', composition: 'PVC 75% / Paper 25%',
    m_per_roll: 30, kg_per_roll: 20.5, status: 'ACTIVE',
    aliases: [
      { alias_name: 'MK SAFFIANO 0.8', brand: 'MK', sp_name: 'SUPERL' },
      { alias_name: 'FABMKS0000312', brand: 'MK', sp_name: 'JS' },
    ],
    colors: [
      { color_code: 'S80001', color_name: 'BLACK', hex: '#0A0A0A', status: 'ACTIVE' },
      { color_code: 'S80002', color_name: 'NAVY', hex: '#1B2A4A', status: 'ACTIVE' },
      { color_code: 'S80003', color_name: 'BROWN', hex: '#654321', status: 'ACTIVE' },
    ],
  },
  {
    item_id: 'SOLTO-006', common_name: 'MK SOLTO CROSSGRAIN 1.0mm', material_type: 'PVC',
    thickness_mm: 1.0, width_cm: 139.5, hs_code: '39211200', country_of_origin: 'KR',
    backing: 'TC Knit', composition: 'PVC 68% / Cotton 22% / Polyester 10%',
    m_per_roll: 25, kg_per_roll: 25.0, status: 'ACTIVE',
    aliases: [
      { alias_name: 'MK CROSSGRAIN 1.0', brand: 'MK', sp_name: 'DLUXE' },
    ],
    colors: [
      { color_code: 'CG0001', color_name: 'BLACK', hex: '#0A0A0A', status: 'ACTIVE' },
      { color_code: 'CG0002', color_name: 'BROWN', hex: '#8B4513', status: 'ACTIVE' },
    ],
  },
]

// 가격 목록
export interface MockPriceListItem {
  item_id: string
  item_name: string
  sp_id: string
  sp_name: string
  brand: string
  selling_price: number
  selling_currency: string
  buying_price: number
  buying_currency: string
  effective_from: string
  effective_to: string | null
  status: 'ACTIVE' | 'EXPIRED'
  // 🆕 INT-010: 단가 다차원 관리
  price_source?: 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE'
  discount_rate?: number | null
  min_qty_m?: number | null     // 볼륨 티어 시작
  max_qty_m?: number | null     // 볼륨 티어 종료
}

export const MOCK_PRICE_LIST: MockPriceListItem[] = [
  // ── NEW 단가 (현재 시즌 신규 생산) ──
  { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm', sp_id: 'BP-DLUXE-BAT', sp_name: 'DLUXE BATAAN', brand: 'MK', selling_price: 10.20, selling_currency: 'USD', buying_price: 7.25, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW' },
  { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm', sp_id: 'BP-SUPERL-CAM', sp_name: 'SUPERL(CAMBODIA)', brand: 'MK', selling_price: 9.80, selling_currency: 'USD', buying_price: 6.90, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW' },
  { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm', sp_id: 'BP-JS-DG', sp_name: 'JS CORPORATION', brand: 'MK', selling_price: 10.20, selling_currency: 'USD', buying_price: 7.25, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW' },
  // ── ML 단가 (이전 시즌 재고, 단가 할인) ──
  { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm', sp_id: 'BP-JS-DG', sp_name: 'JS CORPORATION', brand: 'MK', selling_price: 8.50, selling_currency: 'USD', buying_price: 5.80, buying_currency: 'USD', effective_from: '2025-09-01', effective_to: null, status: 'ACTIVE', price_source: 'ML', discount_rate: 0.12 },
  // ── 볼륨 티어 예시 ──
  { item_id: 'SOLTO-002', item_name: 'Nappa PU 0.78mm', sp_id: 'BP-SIMONE', sp_name: '시몬느', brand: 'COACH', selling_price: 8.55, selling_currency: 'USD', buying_price: 6.10, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW', min_qty_m: 0, max_qty_m: 500 },
  { item_id: 'SOLTO-002', item_name: 'Nappa PU 0.78mm', sp_id: 'BP-SIMONE', sp_name: '시몬느', brand: 'COACH', selling_price: 8.10, selling_currency: 'USD', buying_price: 5.80, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW', min_qty_m: 500, max_qty_m: null },
  { item_id: 'SOLTO-003', item_name: 'MK SIG MD 1.6mm', sp_id: 'BP-DLUXE-CAM', sp_name: 'DLUXE CAMBODIA', brand: 'MK', selling_price: 12.50, selling_currency: 'USD', buying_price: 8.90, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW' },
  { item_id: 'SOLTO-004', item_name: 'MK SOLTO SAFFIANO 0.6mm', sp_id: 'BP-DLUXE-BAT', sp_name: 'DLUXE BATAAN', brand: 'MK', selling_price: 7.80, selling_currency: 'USD', buying_price: 5.30, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW' },
  // ── 써차지 예시 (긴급 생산 가산) ──
  { item_id: 'SOLTO-005', item_name: 'MK SOLTO SAFFIANO 0.8mm', sp_id: 'BP-JS-DG', sp_name: 'JS CORPORATION', brand: 'MK', selling_price: 10.50, selling_currency: 'USD', buying_price: 7.20, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'SURCHARGE', discount_rate: 0 },
  { item_id: 'SOLTO-005', item_name: 'MK SOLTO SAFFIANO 0.8mm', sp_id: 'BP-JS-DG', sp_name: 'JS CORPORATION', brand: 'MK', selling_price: 8.55, selling_currency: 'USD', buying_price: 6.10, buying_currency: 'USD', effective_from: '2025-07-01', effective_to: '2025-12-31', status: 'EXPIRED', price_source: 'NEW' },
  { item_id: 'SOLTO-005', item_name: 'MK SOLTO SAFFIANO 0.8mm', sp_id: 'BP-JS-DG', sp_name: 'JS CORPORATION', brand: 'MK', selling_price: 9.20, selling_currency: 'USD', buying_price: 6.50, buying_currency: 'USD', effective_from: '2026-01-01', effective_to: null, status: 'ACTIVE', price_source: 'NEW' },
]

// ============================================================
// M2: 정규화 — 토큰 사전 + 확인 큐
// ============================================================

export interface MockTokenDictItem {
  id: number
  token: string
  category: string
  normalized_form: string
  synonyms: string[]
  priority: number
  is_active: boolean
}

export const MOCK_TOKEN_DICTIONARY: MockTokenDictItem[] = [
  { id: 1, token: 'SIG', category: 'PRODUCT_TYPE', normalized_form: 'SIGNATURE', synonyms: ['SIG', 'SIGNATURE'], priority: 10, is_active: true },
  { id: 2, token: 'SM', category: 'QUALITY', normalized_form: 'SM', synonyms: ['SM', 'SMALL'], priority: 5, is_active: true },
  { id: 3, token: 'MD', category: 'QUALITY', normalized_form: 'MD', synonyms: ['MD', 'MEDIUM'], priority: 5, is_active: true },
  { id: 4, token: 'DBLSD', category: 'SIDED', normalized_form: 'DOUBLE SIDED', synonyms: ['DBLSD', 'DOUBLE SIDED', 'DS'], priority: 3, is_active: true },
  { id: 5, token: 'NAPPA PU', category: 'BACKING', normalized_form: 'NAPPA_PU', synonyms: ['NAPPA PU', 'NAPPA', 'NP'], priority: 2, is_active: true },
  { id: 6, token: 'SAFF', category: 'PRODUCT_TYPE', normalized_form: 'SAFFIANO', synonyms: ['SAFF', 'SAFFIANO'], priority: 8, is_active: true },
  { id: 7, token: 'CROSSGR', category: 'PRODUCT_TYPE', normalized_form: 'CROSSGRAIN', synonyms: ['CROSSGR', 'CROSSGRAIN', 'XG'], priority: 7, is_active: true },
  { id: 8, token: 'MK', category: 'BRAND_PREFIX', normalized_form: 'MK', synonyms: ['MK', 'MICHAEL KORS'], priority: 15, is_active: true },
  { id: 9, token: 'COACH', category: 'BRAND_PREFIX', normalized_form: 'COACH', synonyms: ['COACH', 'TPR'], priority: 15, is_active: true },
  { id: 10, token: 'EMB', category: 'PATTERN', normalized_form: 'EMBOSSED', synonyms: ['EMB', 'EMBOSSED', 'EMBOSS'], priority: 4, is_active: true },
  { id: 11, token: 'PLN', category: 'PATTERN', normalized_form: 'PLAIN', synonyms: ['PLN', 'PLAIN', 'PL'], priority: 4, is_active: true },
  { id: 12, token: 'KS', category: 'BRAND_PREFIX', normalized_form: 'KS', synonyms: ['KS', 'KATE SPADE'], priority: 15, is_active: true },
]

export const TOKEN_CATEGORIES = [
  'BRAND_PREFIX', 'PRODUCT_TYPE', 'QUALITY', 'THICKNESS',
  'WIDTH', 'SIDED', 'BACKING', 'PATTERN', 'MODIFIER', 'SEPARATOR',
] as const

export interface MockUnmatchedAlias {
  id: number
  original_description: string
  source_sp: string
  source_po: string
  ai_suggested_item: string | null
  ai_confidence: number
  ai_candidates: { item_id: string; item_name: string; confidence: number }[]
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  created_at: string
}

export const MOCK_UNMATCHED_QUEUE: MockUnmatchedAlias[] = [
  {
    id: 1, original_description: 'MK SIG COATED TWILL SM (OUT)', source_sp: 'JS CORPORATION', source_po: 'EH-2604/456',
    ai_suggested_item: 'SOLTO-001', ai_confidence: 0.95,
    ai_candidates: [
      { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm (MK SIG SM)', confidence: 0.95 },
      { item_id: 'SOLTO-003', item_name: 'MK SIG MD 1.6mm', confidence: 0.72 },
    ],
    status: 'PENDING', created_at: '2026-04-15T09:30:00Z',
  },
  {
    id: 2, original_description: '棕色 SAFFIANO 0.8mm', source_sp: 'POWER INDUSTRIAL', source_po: 'PW-2604-001',
    ai_suggested_item: 'SOLTO-005', ai_confidence: 0.72,
    ai_candidates: [
      { item_id: 'SOLTO-005', item_name: 'MK SOLTO SAFFIANO 0.8mm', confidence: 0.82 },
      { item_id: 'SOLTO-004', item_name: 'MK SOLTO SAFFIANO 0.6mm', confidence: 0.78 },
    ],
    status: 'PENDING', created_at: '2026-04-14T14:20:00Z',
  },
  {
    id: 3, original_description: 'SOFT LEATHER TYPE 1.15', source_sp: 'SIMONE', source_po: 'SM-2604-022',
    ai_suggested_item: 'SOLTO-001', ai_confidence: 0.65,
    ai_candidates: [
      { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm', confidence: 0.65 },
      { item_id: 'SOLTO-002', item_name: 'Nappa PU 0.78mm', confidence: 0.42 },
    ],
    status: 'PENDING', created_at: '2026-04-13T11:00:00Z',
  },
  {
    id: 4, original_description: 'MK SIGNATURE SMALL BROWN', source_sp: 'DLUXE', source_po: '1000095100MKTE',
    ai_suggested_item: 'SOLTO-001', ai_confidence: 0.98,
    ai_candidates: [
      { item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm (MK SIG SM)', confidence: 0.98 },
    ],
    status: 'APPROVED', created_at: '2026-04-10T08:15:00Z',
  },
  {
    id: 5, original_description: 'UNKNOWN MATERIAL XYZ', source_sp: 'NEW SP', source_po: 'TEST-001',
    ai_suggested_item: null, ai_confidence: 0.15,
    ai_candidates: [],
    status: 'REJECTED', created_at: '2026-04-09T16:40:00Z',
  },
]

// ============================================================
// M3: 라벨 관리
// ============================================================

export interface MockLabel {
  id: number
  brand: string
  item_id: string
  item_name: string
  color_name: string
  color_code: string
  season: string
  sp_name: string
  cm_number: string | null
  p_code: string | null
  fob_price: number | null
  supplier_article_no: string | null
  pdf_url: string | null
  submission_pdf_url: string | null
  created_at: string
  created_by: string
}

export const MOCK_LABELS: MockLabel[] = [
  {
    id: 1, brand: 'COACH', item_id: 'SOLTO-001', item_name: 'Softer PVC 1.15mm',
    color_name: 'BROWN', color_code: 'P25888', season: 'FA FY27', sp_name: 'DLUXE',
    cm_number: 'T-79788-88', p_code: 'P25888', fob_price: 10.20,
    supplier_article_no: 'ST-RPFT115(S)-BX-E08',
    pdf_url: '/labels/mock-label-1.pdf', submission_pdf_url: '/labels/mock-sub-1.pdf',
    created_at: '2026-04-10T10:00:00Z', created_by: 'James',
  },
  {
    id: 2, brand: 'MK', item_id: 'SOLTO-003', item_name: 'MK SIG MD 1.6mm',
    color_name: 'BLACK', color_code: 'M30011', season: 'SP FY27', sp_name: 'SUPERL',
    cm_number: null, p_code: null, fob_price: null,
    supplier_article_no: null,
    pdf_url: '/labels/mock-label-2.pdf', submission_pdf_url: null,
    created_at: '2026-04-08T14:30:00Z', created_by: 'Kelly',
  },
  {
    id: 3, brand: 'KS', item_id: 'SOLTO-004', item_name: 'MK SOLTO SAFFIANO 0.6mm',
    color_name: 'LUGGAGE', color_code: 'S60002', season: 'FA FY27', sp_name: 'SIMONE',
    cm_number: null, p_code: null, fob_price: null,
    supplier_article_no: 'KS-SAF-06-LUG',
    pdf_url: '/labels/mock-label-3.pdf', submission_pdf_url: '/labels/mock-sub-3.pdf',
    created_at: '2026-04-05T09:15:00Z', created_by: 'James',
  },
  {
    id: 4, brand: 'COACH', item_id: 'SOLTO-002', item_name: 'Nappa PU 0.78mm',
    color_name: 'CREAM', color_code: 'C10045', season: 'FA FY27', sp_name: 'SIMONE',
    cm_number: 'T-84866-P17', p_code: 'C10045', fob_price: 8.55,
    supplier_article_no: 'ST-RPFT078(N)-CR-F01',
    pdf_url: '/labels/mock-label-4.pdf', submission_pdf_url: '/labels/mock-sub-4.pdf',
    created_at: '2026-04-01T11:00:00Z', created_by: 'Kelly',
  },
]
