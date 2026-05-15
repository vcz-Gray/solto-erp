-- ============================================================
-- 00048 — weekly 라벨 필터 i18n seed
-- ============================================================
-- 위클리 headerActions 의 라벨 색상 필터 옵션 + 라벨 이름.
-- ============================================================

INSERT INTO i18n_terms (term_key, namespace, ko, en) VALUES
  ('weekly.filter_label',      'weekly', '라벨 색상',  'Row label'),
  ('weekly.filter_label_none', 'weekly', '라벨 없음',  'No label'),
  ('weekly.label_red',         'weekly', '빨강',       'Red'),
  ('weekly.label_orange',      'weekly', '주황',       'Orange'),
  ('weekly.label_yellow',      'weekly', '노랑',       'Yellow'),
  ('weekly.label_green',       'weekly', '초록',       'Green'),
  ('weekly.label_blue',        'weekly', '파랑',       'Blue'),
  ('weekly.label_purple',      'weekly', '보라',       'Purple'),
  ('weekly.label_gray',        'weekly', '회색',       'Gray')
ON CONFLICT (term_key) DO NOTHING;
