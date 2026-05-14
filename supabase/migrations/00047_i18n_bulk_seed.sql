-- ============================================================
-- 00047 — i18n bulk seed (P3C 하드코딩 마이그레이션)
-- ============================================================
-- Files migrated:
--   stpo                    create-stpo-modal.tsx
--   stpo_detail             stpo/[po_id]/page.tsx
--   bs                      finance/bs/page.tsx
--   dossier                 development/items/[item_id]/dossier/page.tsx
--   dev_chart               components/dev-chart/mk-comment-ai.tsx
--   admin_approval_lines    admin/approval-lines/page.tsx
--   labels                  labels/page.tsx (gap fill)
-- ============================================================

INSERT INTO i18n_terms (term_key, namespace, ko, en) VALUES
  -- ─────────── stpo ───────────
  ('stpo.pt_tt_60',           'stpo', 'T/T 60일 (TT_60)',           'T/T 60d (TT_60)'),
  ('stpo.pt_tt_90',           'stpo', 'T/T 90일 (TT_90)',           'T/T 90d (TT_90)'),
  ('stpo.pt_tt_30',           'stpo', 'T/T 30일 (TT_30)',           'T/T 30d (TT_30)'),
  ('stpo.pt_tt_before',       'stpo', '선불 (TT_BEFORE)',           'Prepaid (TT_BEFORE)'),
  ('stpo.pt_custom',          'stpo', '기타 (CUSTOM)',              'Other (CUSTOM)'),
  ('stpo.lbl_factory',        'stpo', '공장 *',                     'Factory *'),
  ('stpo.opt_select',         'stpo', '— 선택 —',                   '— Select —'),
  ('stpo.lbl_season',         'stpo', '시즌 (EMBOSS)',              'Season (EMBOSS)'),
  ('stpo.lbl_delivery',       'stpo', 'DELIVERY',                   'DELIVERY'),
  ('stpo.lbl_payment_terms',  'stpo', '결제 조건 (PAYMENT_TERMS)',  'Payment terms (PAYMENT_TERMS)'),
  ('stpo.lbl_attn_override',  'stpo', 'ATTN 덮어쓰기 (옵션)',       'ATTN override (optional)'),
  ('stpo.ph_attn_auto',       'stpo', '자동: factory.contact_name 사용', 'Auto: factory.contact_name'),
  ('stpo.ph_attn_pick_factory','stpo','먼저 공장 선택',             'Pick factory first'),
  ('stpo.lbl_packing',        'stpo', '패킹 (예외만 입력)',         'Packing (exceptions only)'),
  ('stpo.ph_packing_std',     'stpo', '표준 STANDARD EXPORT PACKING','Standard STANDARD EXPORT PACKING'),
  ('stpo.h_lines',            'stpo', '라인 (다중 그룹/컬러)',      'Lines (multi group/color)'),
  ('stpo.btn_add_group',      'stpo', '그룹 추가',                  'Add group'),
  ('stpo.remarks_hint',       'stpo', '(아이템 선택 시 1·2·4번 자동, 6번은 빨간 강조)', '(1·2·4 auto on item select, 6 highlighted in red)'),
  ('stpo.btn_add_remark',     'stpo', '항목 추가',                  'Add item'),
  ('stpo.remarks_empty',      'stpo', '아이템을 선택하면 자동으로 채워집니다.', 'Auto-filled when an item is selected.'),
  ('stpo.lbl_warning',        'stpo', '강조',                       'Warning'),
  ('stpo.ph_color_std',       'stpo', 'STD와 동일하게 작업해주세요.','Please match STD.'),
  ('stpo.lbl_non_phthalate',  'stpo', 'NON PHTHALATE 작업 요망',    'NON PHTHALATE required'),
  ('stpo.lbl_total_qty',      'stpo', 'TOTAL QTY',                  'TOTAL QTY'),
  ('stpo.lbl_lines',          'stpo', '라인',                       'Lines'),
  ('stpo.unit_count',         'stpo', '개',                         ''),
  ('stpo.approval_hint',      'stpo', 'ⓘ 결재선은 저장 후 상세 페이지의 결재 카드에서 지정합니다.', 'ⓘ Approval line is set on the detail page after saving.'),
  ('stpo.btn_cancel',         'stpo', '취소',                       'Cancel'),
  ('stpo.state_creating',     'stpo', '생성 중...',                 'Creating...'),
  ('stpo.btn_create_po',      'stpo', '발주서 생성',                'Create PO'),
  ('stpo.create_title',       'stpo', '신규 공장 발주서',           'New factory PO'),
  ('stpo.created',            'stpo', '발주서 {id} 생성됨',         'PO {id} created'),
  ('stpo.lbl_group',          'stpo', '그룹',                       'Group'),
  ('stpo.btn_remove_group',   'stpo', '그룹 삭제',                  'Remove group'),
  ('stpo.lbl_desc_category',  'stpo', 'DESCRIPTION 카테고리',       'DESCRIPTION category'),
  ('stpo.lbl_item',           'stpo', '아이템 *',                   'Item *'),
  ('stpo.ph_item_search',     'stpo', '아이템 검색...',             'Search item...'),
  ('stpo.lbl_unit_price',     'stpo', '단가 *',                     'Unit price *'),
  ('stpo.lbl_incoterm',       'stpo', 'INCOTERM',                   'INCOTERM'),
  ('stpo.lbl_currency',       'stpo', '통화',                       'Currency'),
  ('stpo.th_color',           'stpo', '컬러',                       'Color'),
  ('stpo.th_qty_m',           'stpo', '수량 (m)',                   'Qty (m)'),
  ('stpo.th_stock_ml',        'stpo', 'Stock (ML)',                 'Stock (ML)'),
  ('stpo.th_new_m',           'stpo', '신규 (m)',                   'New (m)'),
  ('stpo.th_amount',          'stpo', '금액',                       'Amount'),
  ('stpo.btn_add_color',      'stpo', '컬러 추가',                  'Add color'),
  ('stpo.opt_pick_item_first','stpo', '아이템 먼저 선택',           'Pick item first'),
  ('stpo.title_ml_avail',     'stpo', 'ML 가용: {n}m',              'ML available: {n}m'),

  -- ─────────── stpo_detail ───────────
  ('stpo_detail.subtitle_lines_groups','stpo_detail','라인 {n}개 / 그룹 {g}개', '{n} lines / {g} groups'),
  ('stpo_detail.approval_summary',     'stpo_detail','{t}m (신규 {n}m) · {c} {a}', '{t}m (new {n}m) · {c} {a}'),
  ('stpo_detail.h_order_info',         'stpo_detail','발주 정보',             'Order info'),
  ('stpo_detail.lbl_factory',          'stpo_detail','공장',                  'Factory'),
  ('stpo_detail.lbl_season',           'stpo_detail','시즌 (EMBOSS)',         'Season (EMBOSS)'),
  ('stpo_detail.lbl_orig_po',          'stpo_detail','원 PO',                 'Original PO'),
  ('stpo_detail.lbl_issued_date',      'stpo_detail','발행일',                'Issued date'),
  ('stpo_detail.remarks_none',         'stpo_detail','REMARKS 없음',          'No REMARKS'),
  ('stpo_detail.non_phthalate',        'stpo_detail','NON PHTHALATE 작업 요망','NON PHTHALATE required'),
  ('stpo_detail.h_lines',              'stpo_detail','라인',                  'Lines'),
  ('stpo_detail.count_lines_groups',   'stpo_detail','{n}개 / {g}그룹',       '{n} / {g} groups'),
  ('stpo_detail.lbl_group',            'stpo_detail','그룹',                  'Group'),
  ('stpo_detail.unit_price_unset',     'stpo_detail','단가 미설정',           'Unit price unset'),
  ('stpo_detail.th_color',             'stpo_detail','컬러',                  'Color'),
  ('stpo_detail.th_qty_m',             'stpo_detail','수량 (m)',              'Qty (m)'),
  ('stpo_detail.th_new',               'stpo_detail','신규',                  'New'),
  ('stpo_detail.th_amount',            'stpo_detail','금액',                  'Amount'),
  ('stpo_detail.lbl_subtotal',         'stpo_detail','소계',                  'Subtotal'),
  ('stpo_detail.ph_process_status',    'stpo_detail','출고완료 / 검사완료 / AIR','Shipped / Inspected / AIR'),
  ('stpo_detail.lot_opt_stock',        'stpo_detail','STOCK / 재고',          'STOCK / Inventory'),
  ('stpo_detail.lot_opt_1',            'stpo_detail','1차 (1ST LOT)',         '1st (1ST LOT)'),
  ('stpo_detail.lot_opt_2',            'stpo_detail','2차 (2ND LOT)',         '2nd (2ND LOT)'),
  ('stpo_detail.lot_opt_3',            'stpo_detail','3차 (3RD LOT)',         '3rd (3RD LOT)'),

  -- ─────────── bs ───────────
  ('bs.lbl_subtotal',         'bs', '소계',                         'Subtotal'),
  ('bs.badge_g_domestic',     'bs', 'G-code (국내)',                'G-code (domestic)'),
  ('bs.highlight_toggle',     'bs', '강조 토글',                    'Highlight toggle'),
  ('bs.btn_cancel',           'bs', '취소',                         'Cancel'),
  ('bs.btn_add',              'bs', '추가',                         'Add'),

  -- ─────────── dossier ───────────
  ('dossier.tab_standards',   'dossier', 'STD 이력',                'STD history'),
  ('dossier.tab_trials',      'dossier', '트라이얼',                'Trials'),
  ('dossier.tab_tests',       'dossier', '테스트',                  'Tests'),
  ('dossier.tab_fds',         'dossier', 'FDS',                     'FDS'),
  ('dossier.tab_orders',      'dossier', '최근 오더',               'Recent orders'),
  ('dossier.tab_std_cards',   'dossier', 'STD Card',                'STD Card'),
  ('dossier.th_season',       'dossier', '시즌',                    'Season'),
  ('dossier.th_color',        'dossier', '컬러',                    'Color'),
  ('dossier.th_status',       'dossier', '상태',                    'Status'),
  ('dossier.th_approval_date','dossier', '승인일',                  'Approval date'),
  ('dossier.th_date',         'dossier', '날짜',                    'Date'),

  -- ─────────── dev_chart ───────────
  ('dev_chart.toast_applied',     'dev_chart', '개발차트에 자동 반영됨 — {n}차 등록', 'Auto-applied to dev chart — round {n} registered'),
  ('dev_chart.section_title',     'dev_chart', 'MK Comment AI 분석 → 개발차트 자동 반영', 'MK Comment AI analysis → dev chart auto-apply'),
  ('dev_chart.section_hint_phase2','dev_chart','(Phase 2: Gmail Inbox 자동 인입)', '(Phase 2: Gmail Inbox auto-ingest)'),
  ('dev_chart.fallback_desc',     'dev_chart', '폴백 흐름: 메일 본문/이미지를 붙여넣으면 AI 분석 → 개발차트 자동 매칭 → 트라이얼 자동 등록 + STD 자동 갱신 + 다음 차수 슬롯 생성 (D06 §3.5)', 'Fallback: paste mail body/image → AI analyze → dev chart auto-match → trial auto-register + STD auto-update + next-round slot (D06 §3.5)'),
  ('dev_chart.ph_comment_paste',  'dev_chart', 'MK NY 영문 코멘트 붙여넣기...

예시:
Base: OK
Tonal Dots: too dark, needs to be lighter
Optic White: OK

Please resubmit with corrected tonal dots.', 'Paste MK NY English comment...

Example:
Base: OK
Tonal Dots: too dark, needs to be lighter
Optic White: OK

Please resubmit with corrected tonal dots.'),
  ('dev_chart.btn_analyzing',     'dev_chart', 'AI 분석 중…',         'Analyzing…'),
  ('dev_chart.btn_analyze',       'dev_chart', 'AI 분석',             'Analyze'),
  ('dev_chart.cls_approved',                'dev_chart', '승인',           'Approved'),
  ('dev_chart.cls_approved_with_comments',  'dev_chart', '조건부 승인',    'Approved w/ comments'),
  ('dev_chart.cls_rejected',                'dev_chart', '리젝트',         'Rejected'),
  ('dev_chart.cls_pending',                 'dev_chart', '보류',           'Pending'),
  ('dev_chart.cls_drop',                    'dev_chart', 'DROP',           'DROP'),
  ('dev_chart.confidence',        'dev_chart', '신뢰도',               'Confidence'),
  ('dev_chart.estimated_round',   'dev_chart', '추정 {n}차',           'Estimated round {n}'),
  ('dev_chart.summary_label',     'dev_chart', '공장 전달용 요약 (한국어)', 'Factory hand-off summary (Korean)'),
  ('dev_chart.matched_candidates','dev_chart', '매칭된 개발차트 후보', 'Matched dev chart candidates'),
  ('dev_chart.searching',         'dev_chart', '검색 중…',             'Searching…'),
  ('dev_chart.no_match',          'dev_chart', '매칭 후보 없음. 개발차트 먼저 등록하거나 수동 검색 필요.', 'No candidates. Register dev chart first or search manually.'),
  ('dev_chart.trial_n',           'dev_chart', '{n}차',                'Round {n}'),
  ('dev_chart.registered_round',  'dev_chart', '{n}차 등록 완료',      'Round {n} registered'),
  ('dev_chart.next_slot',         'dev_chart', '(다음 {n}차 슬롯 자동 생성)', '(Next round {n} slot auto-created)'),
  ('dev_chart.btn_applying',      'dev_chart', '반영 중…',             'Applying…'),
  ('dev_chart.btn_apply_current', 'dev_chart', '이 개발차트에 자동 반영', 'Auto-apply to this dev chart'),
  ('dev_chart.btn_apply_selected','dev_chart', '선택한 차트에 자동 반영', 'Auto-apply to selected chart'),

  -- ─────────── admin_approval_lines ───────────
  ('admin_approval_lines.ph_name_example','admin_approval_lines','예: STPO 4단 결재', 'e.g.: STPO 4-step approval'),
  ('admin_approval_lines.step_approve',   'admin_approval_lines','결재',              'Approve'),
  ('admin_approval_lines.step_consult',   'admin_approval_lines','합의',              'Consult'),
  ('admin_approval_lines.step_reference', 'admin_approval_lines','참조',              'Reference'),

  -- ─────────── labels (gap fill) ───────────
  ('labels.err_select_item',         'labels', '아이템을 선택하세요.', 'Please select an item.'),
  ('labels.err_validation_blocked',  'labels', '검증 오류가 있어 발행을 중단했습니다. 경고 목록을 확인하세요.', 'Validation errors blocked publish. Check the warnings.'),
  ('labels.current_value',           'labels', '현재',                'current'),
  ('labels.state_validating',        'labels', '검증 중…',            'Validating…'),
  ('labels.state_generating',        'labels', '생성 중…',            'Generating…')
ON CONFLICT (term_key) DO NOTHING;
