-- ============================================================
-- 00046 — weekly_config 네임스페이스 i18n 시드
-- ============================================================
-- weekly-column-config.tsx 의 WEEKLY_COLUMNS 라벨 / 그룹 / 정렬 / 핀 / 프리셋 토글 등.
-- ============================================================

INSERT INTO i18n_terms (term_key, namespace, ko, en) VALUES
  -- 컬럼 라벨 (A 식별)
  ('weekly_config.col_status',         'weekly_config', '상태',       'Status'),
  ('weekly_config.col_brand',          'weekly_config', '브랜드',     'Brand'),
  ('weekly_config.col_sp',             'weekly_config', 'SP',         'SP'),
  ('weekly_config.col_item',           'weekly_config', '아이템',     'Item'),
  ('weekly_config.col_color',          'weekly_config', '컬러',       'Color'),
  ('weekly_config.col_po',             'weekly_config', 'PO#',        'PO #'),
  ('weekly_config.col_division',       'weekly_config', '구분',       'Division'),
  ('weekly_config.col_season',         'weekly_config', '시즌',       'Season'),
  -- B 수량
  ('weekly_config.col_order_qty',      'weekly_config', '오더 수량',  'Order Qty'),
  ('weekly_config.col_shipped_qty',    'weekly_config', '출고 수량',  'Shipped Qty'),
  ('weekly_config.col_open_qty',       'weekly_config', '잔여 수량',  'Open Qty'),
  -- C 가격
  ('weekly_config.col_selling',        'weekly_config', 'Selling',    'Selling'),
  ('weekly_config.col_buying',         'weekly_config', 'Buying',     'Buying'),
  -- D 일정
  ('weekly_config.col_factory_due',    'weekly_config', '공장 납기',  'Factory Due'),
  ('weekly_config.col_sp_due',         'weekly_config', 'SP 납기',    'SP Due'),
  ('weekly_config.col_po_received',    'weekly_config', 'PO 접수',    'PO Received'),
  ('weekly_config.col_actual_etd',     'weekly_config', '실출하',     'Actual Ship'),
  -- E 문서
  ('weekly_config.col_factory',        'weekly_config', '공장',       'Factory'),
  ('weekly_config.col_destination',    'weekly_config', '목적지',     'Destination'),
  ('weekly_config.col_ship_mode',      'weekly_config', '운송',       'Ship Mode'),
  ('weekly_config.col_invoice',        'weekly_config', 'INV#',       'Invoice #'),
  ('weekly_config.col_pi',             'weekly_config', 'PI',         'PI'),
  ('weekly_config.col_stpo',           'weekly_config', 'STPO',       'STPO'),
  ('weekly_config.col_bs',             'weekly_config', 'B&S',        'B&S'),
  ('weekly_config.col_ml',             'weekly_config', 'ML',         'ML'),
  -- F 품질/개발
  ('weekly_config.col_dev_status',     'weekly_config', '개발 상태',  'Dev Status'),
  ('weekly_config.col_phy_test',       'weekly_config', '물성 시험',  'Physical Test'),
  ('weekly_config.col_che_test',       'weekly_config', '화학 시험',  'Chemical Test'),
  ('weekly_config.col_tc',             'weekly_config', 'TC#',        'TC #'),

  -- 그룹 라벨
  ('weekly_config.group_identity',     'weekly_config', '식별',       'Identity'),
  ('weekly_config.group_qty',          'weekly_config', '수량',       'Quantity'),
  ('weekly_config.group_price',        'weekly_config', '가격',       'Price'),
  ('weekly_config.group_schedule',     'weekly_config', '일정',       'Schedule'),
  ('weekly_config.group_document',     'weekly_config', '문서',       'Document'),
  ('weekly_config.group_quality_custom','weekly_config','품질·커스텀','Quality / Custom'),

  -- 정렬·핀 컨트롤
  ('weekly_config.row_drag',           'weekly_config', '드래그로 순서 변경',         'Drag to reorder'),
  ('weekly_config.sort_cycle_asc',     'weekly_config', '오름차순 — 클릭하면 내림차순','Ascending — click for descending'),
  ('weekly_config.sort_cycle_desc',    'weekly_config', '내림차순 — 클릭하면 해제',   'Descending — click to clear'),
  ('weekly_config.sort_cycle_add',     'weekly_config', '정렬 추가',                 'Add to sort'),
  ('weekly_config.pin_to_left',        'weekly_config', '좌측 고정',                 'Pin to left'),
  ('weekly_config.unpin',              'weekly_config', '고정 해제',                 'Unpin'),
  ('weekly_config.flip_direction',     'weekly_config', '방향 전환',                 'Flip direction'),
  ('weekly_config.remove_sort',        'weekly_config', '정렬 제거',                 'Remove sort'),

  -- 프리셋
  ('weekly_config.preset_apply_title', 'weekly_config', '프리셋 적용',               'Apply preset'),

  -- 모달 일반
  ('weekly_config.column_settings',    'weekly_config', '컬럼 설정',                 'Column Settings'),
  ('weekly_config.section_visibility', 'weekly_config', '컬럼 가시성',               'Column Visibility'),
  ('weekly_config.check_all',          'weekly_config', '전체 선택',                 'Check all'),
  ('weekly_config.uncheck_all',        'weekly_config', '전체 해제',                 'Uncheck all'),
  ('weekly_config.group_check',        'weekly_config', '그룹 전체 선택',            'Select group'),
  ('weekly_config.group_uncheck',      'weekly_config', '그룹 전체 해제',            'Deselect group'),
  ('weekly_config.section_order_pin',  'weekly_config', '컬럼 순서 + 좌측 고정',     'Column Order + Pin'),
  ('weekly_config.check_visible_first','weekly_config', '표시 컬럼을 먼저 체크하세요','Check visible columns first'),
  ('weekly_config.section_sort_priority','weekly_config','정렬 우선순위',            'Sort Priority'),
  ('weekly_config.clear_all_sorts',    'weekly_config', '모두 해제',                 'Clear all sorts'),
  ('weekly_config.sort_priority_help', 'weekly_config', '드래그로 우선순위 변경. 프리셋 저장 시 이 정렬도 함께 보존됩니다.', 'Drag to reorder priority. Preset save will persist this sort too.'),
  ('weekly_config.section_custom',     'weekly_config', '커스텀 필드',               'Custom Fields'),
  ('weekly_config.section_save_preset','weekly_config', '현재 설정을 프리셋으로 저장','Save as Preset'),
  ('weekly_config.save_preset_help',   'weekly_config', '필터·가시성·순서·고정·정렬·커스텀 컬럼이 함께 저장됩니다. 기존 프리셋 이름 선택 시 덮어씁니다.', 'Saves filters, visibility, order, pins, sort, and custom columns. Selecting an existing preset name will overwrite it.'),
  ('weekly_config.preset_name_placeholder','weekly_config','새 프리셋 이름 입력 또는 기존 선택 ▼', 'Enter new name or pick existing ▼'),
  ('weekly_config.preset_name_required','weekly_config','프리셋 이름을 입력하세요',  'Enter a preset name'),
  ('weekly_config.scope_private',      'weekly_config', '개인용',                    'Private'),
  ('weekly_config.scope_group',        'weekly_config', '팀 공유',                   'Group'),
  ('weekly_config.save',               'weekly_config', '저장',                      'Save'),
  ('weekly_config.overwrite',          'weekly_config', '덮어쓰기',                  'Overwrite'),
  ('weekly_config.preset_saved',       'weekly_config', '프리셋 저장됨',             'Preset saved'),
  ('weekly_config.preset_updated',     'weekly_config', '프리셋 업데이트됨',         'Preset updated'),
  ('weekly_config.preset_applied',     'weekly_config', '프리셋 적용됨',             'Preset applied'),
  ('weekly_config.confirm_overwrite',  'weekly_config', '기존 프리셋이 변경됩니다. 계속할까요?', 'This existing preset will be overwritten. Continue?'),
  ('weekly_config.preset_dropdown',    'weekly_config', '프리셋 ▼',                  'Preset ▼'),
  ('weekly_config.preset_system',      'weekly_config', '시스템 기본',               'System defaults'),
  ('weekly_config.preset_group',       'weekly_config', '팀 공유',                   'Group'),
  ('weekly_config.preset_private',     'weekly_config', '내 프리셋',                 'My presets'),
  ('weekly_config.cancel',             'weekly_config', '취소',                      'Cancel'),
  ('weekly_config.apply',              'weekly_config', '적용',                      'Apply'),
  ('weekly_config.pin_drag_help',      'weekly_config', '컬럼별로 📌 핀을 눌러 좌측 고정 여부를 설정하세요. 순서는 드래그로 변경 가능합니다.', 'Use 📌 to pin a column to the left. Drag to reorder.'),
  ('weekly_config.remove_custom',      'weekly_config', '커스텀 컬럼 제거',          'Remove custom column'),
  ('weekly_config.custom_label_required','weekly_config','라벨을 입력하세요',        'Enter a label'),
  ('weekly_config.pin_order_help',     'weekly_config', '핀이 활성화된 컬럼은 항상 최좌측에 모입니다. 핀 컬럼 간의 순서는 핀 토글 순서를 따릅니다.', 'Pinned columns are always at the leftmost. Pinned column order follows toggle order.')
ON CONFLICT (term_key) DO NOTHING;
