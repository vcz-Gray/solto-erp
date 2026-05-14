-- ============================================================
-- 00043 — 오더 status 라벨 통일 + 누락 키 보강 + 이전 PI 발행 데이터 backfill
-- ============================================================
-- D02 워크플로 상태 라벨이 weekly / common_status / po 네임스페이스에 분산되어
-- 표기가 ('임시'/'임시저장'/'초안') 혼재. ERP 관례 '초안'으로 통일.
-- 누락된 common_status.* 키 5개 추가.
-- PI 발행됐는데 status=DRAFT인 행 → CONFIRMED 로 backfill.
-- ============================================================

-- 1) status 라벨 통일 (DRAFT/CONFIRMED 표기)
UPDATE i18n_terms SET ko = '초안' WHERE term_key = 'weekly.status_draft';
UPDATE i18n_terms SET ko = '초안' WHERE term_key = 'common_status.draft';
UPDATE i18n_terms SET ko = '확정' WHERE term_key = 'po.status_confirmed';

-- 2) common_status 에 누락된 상태 5개 추가 (다른 화면에서 재사용)
INSERT INTO i18n_terms (term_key, namespace, ko, en) VALUES
  ('common_status.confirmed',          'common_status', '확정',     'Confirmed'),
  ('common_status.in_production',      'common_status', '생산 중',  'In production'),
  ('common_status.ready_to_ship',      'common_status', '출하 대기','Ready to ship'),
  ('common_status.partially_shipped',  'common_status', '부분 출하','Partially shipped'),
  ('common_status.closed',             'common_status', '마감',     'Closed')
ON CONFLICT (term_key) DO NOTHING;

-- 3) 8건 미번역 row 보완
UPDATE i18n_terms SET ko = '블랭킷'      WHERE term_key = 'film.col_blanket'       AND ko = en;
UPDATE i18n_terms SET ko = 'Erica 인보이스' WHERE term_key = 'film.col_erica'         AND ko = en;
UPDATE i18n_terms SET ko = '예약'        WHERE term_key = 'film.col_reservation'   AND ko = en;
UPDATE i18n_terms SET ko = '제출'        WHERE term_key = 'labels.btn_submission'   AND ko = en;
UPDATE i18n_terms SET ko = '공급사 (SP)' WHERE term_key = 'master_suppliers.title'  AND ko = en;
UPDATE i18n_terms SET ko = '제품 코드'   WHERE term_key = 'product_codes.title'     AND ko = en;
UPDATE i18n_terms SET ko = '대행 발행'   WHERE term_key = 'shipment_detail.field_on_behalf' AND ko = en;
UPDATE i18n_terms SET ko = '백킹'        WHERE term_key = 'stpo_detail.field_backing' AND ko = en;

-- 4) 7개 누락 네임스페이스 핵심 키 seed (코드 사용 중인 t-key)
INSERT INTO i18n_terms (term_key, namespace, ko, en) VALUES
  ('row_label.aria_label',         'row_label',         '행 라벨',                 'Row label'),
  ('row_label.note_placeholder',   'row_label',         '메모 (선택)',             'Memo (optional)'),
  ('row_label.remove_label',       'row_label',         '라벨 제거',               'Remove label'),
  ('row_label.color_red',          'row_label',         '빨강',                    'Red'),
  ('row_label.color_orange',       'row_label',         '주황',                    'Orange'),
  ('row_label.color_yellow',       'row_label',         '노랑',                    'Yellow'),
  ('row_label.color_green',        'row_label',         '초록',                    'Green'),
  ('row_label.color_blue',         'row_label',         '파랑',                    'Blue'),
  ('row_label.color_purple',       'row_label',         '보라',                    'Purple'),
  ('row_label.color_gray',         'row_label',         '회색',                    'Gray'),

  ('weekly_split.title',           'weekly_split',      'Sub-line 분할',           'Split into sub-line'),
  ('weekly_split.reason_price',    'weekly_split',      '단가 분리',               'Price split'),
  ('weekly_split.reason_shipment', 'weekly_split',      '출하 차수',               'Shipment batch'),
  ('weekly_split.reason_factory',  'weekly_split',      '공장 분리',               'Factory split'),
  ('weekly_split.reason_delivery', 'weekly_split',      '납기 분리',               'Delivery split'),
  ('weekly_split.reason_destination','weekly_split',    '목적지 분리',             'Destination split'),
  ('weekly_split.reason_stock',    'weekly_split',      '재고 충당',               'Stock allocation'),
  ('weekly_split.reason_color',    'weekly_split',      '컬러 분리',               'Color split'),
  ('weekly_split.reason_manual',   'weekly_split',      '기타',                    'Manual / other'),
  ('weekly_split.err_qty',         'weekly_split',      '수량을 입력하세요',       'Enter quantity'),
  ('weekly_split.err_price',       'weekly_split',      'master 단가를 선택하세요','Select master price'),

  ('price_master_select.need_item','price_master_select','item 선택 필요',         'Select an item first'),
  ('price_master_select.loading',  'price_master_select','단가 조회 중…',          'Loading prices…'),
  ('price_master_select.no_master','price_master_select','단가 미등록',            'No master price'),
  ('price_master_select.placeholder','price_master_select','단가 선택…',           'Select price…'),
  ('price_master_select.po_raw',   'price_master_select','PO 원본',                'PO raw'),

  ('item_search.title',            'item_search',       '아이템 검색',             'Search item'),
  ('item_search.placeholder',      'item_search',       '아이템명/코드로 검색…',   'Search by name or code…'),
  ('item_search.empty',            'item_search',       '결과 없음',               'No matches'),

  ('std_cards.title',              'std_cards',         'STD 카드',                'STD Cards'),
  ('std_cards.distribute',         'std_cards',         '배포',                    'Distribute'),

  ('coach_samples.title',          'coach_samples',     'Coach 샘플 캘린더',       'Coach Sample Calendar'),

  ('dossier.tab_std',              'dossier',           'STD 이력',                'STD History'),
  ('dossier.tab_trial',            'dossier',           '트라이얼',                'Trials'),
  ('dossier.tab_test',             'dossier',           '테스트',                  'Tests'),
  ('dossier.tab_orders',           'dossier',           '최근 오더',               'Recent Orders')
ON CONFLICT (term_key) DO NOTHING;

-- 5) Backfill — PI 발행됐는데 아직 DRAFT 인 sales_orders 를 CONFIRMED 로
UPDATE sales_orders
   SET status = 'CONFIRMED',
       updated_at = NOW()
 WHERE pi_issued = TRUE
   AND status = 'DRAFT'
   AND deleted_at IS NULL;

-- 6) Backfill — 인보이스 발행되어 actual_ship_date 있는 행은 SHIPPED 로
--    (legacy 데이터 보정 — 새 로직은 createInvoice 가 처리)
UPDATE sales_orders so
   SET status = CASE
                  WHEN so.shipped_qty_m >= so.order_qty_m THEN 'SHIPPED'
                  ELSE 'PARTIALLY_SHIPPED'
                END,
       updated_at = NOW()
 WHERE so.actual_ship_date IS NOT NULL
   AND so.status IN ('DRAFT', 'CONFIRMED')
   AND so.deleted_at IS NULL;
