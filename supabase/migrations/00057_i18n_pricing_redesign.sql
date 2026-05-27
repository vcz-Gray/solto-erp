-- INT-011 §4 단가 재설계 — UI i18n 시드 (4개 로케일 ko/en/vi/zh_cn)
INSERT INTO i18n_terms (term_key, namespace, ko, en, vi, zh_cn) VALUES
  -- PO 분석 단가 입력 (PriceTrio)
  ('po_parse.raw_price',              'po_parse', 'PO 원본',                      'PO raw',                                 'PO gốc',                                  'PO 原始'),
  ('po_parse.base_price',             'po_parse', '기준 단가',                    'Base',                                   'Giá chuẩn',                               '基础'),
  ('po_parse.surcharge',              'po_parse', '서차지',                       'Surcharge',                              'Phụ phí',                                 '附加费'),
  ('po_parse.final_price',            'po_parse', '최종 단가',                    'Final',                                  'Giá cuối',                                '最终'),
  ('po_parse.pick_master',            'po_parse', '마스터에서 선택',              'Pick from master',                       'Chọn từ chuẩn',                           '从主单价选择'),
  ('po_parse.pick_master_short',      'po_parse', '마스터',                       'Master',                                 'Chuẩn',                                   '主单价'),
  ('po_parse.base_override_note',    'po_parse', '마스터({n})에서 override 됨',  'Overridden from master ({n})',           'Đã ghi đè từ chuẩn ({n})',                '已从主单价({n})覆盖'),
  ('po_parse.no_master_price',        'po_parse', '마스터 단가 없음 — 직접 입력하거나 마스터에 먼저 등록하세요', 'No master price — enter directly or register first', 'Chưa có giá chuẩn — nhập trực tiếp hoặc đăng ký trước', '无主单价 — 直接输入或先注册'),
  ('po_parse.raw_base_diff',          'po_parse', 'PO 원본과 차이가 {pct}%로 큽니다', 'Differs from PO raw by {pct}%',          'Chênh lệch {pct}% so với PO gốc',         '与 PO 原始相差 {pct}%'),
  ('po_parse.surcharge_remark',       'po_parse', 'Surcharge 사유 (PO 전체)',     'Surcharge reason (whole PO)',            'Lý do phụ phí (toàn PO)',                 '附加费原因(整个PO)'),
  ('po_parse.surcharge_remark_placeholder', 'po_parse', 'ML +$0.50, CIF China +$0.30 등', 'e.g. ML +$0.50, CIF China +$0.30',  'VD: ML +$0.50, CIF China +$0.30',         '例如: ML +$0.50, CIF China +$0.30'),

  -- 위클리 단가 편집 모달
  ('weekly.edit_price',               'weekly',   '단가 편집 (base + surcharge)',  'Edit price (base + surcharge)',          'Sửa giá (base + phụ phí)',                '编辑单价 (base + 附加费)'),
  ('weekly.price_edit_title',         'weekly',   '단가 편집',                    'Edit price',                             'Sửa giá',                                 '编辑单价'),
  ('weekly.base_price',               'weekly',   '기준 단가 (Base)',             'Base price',                             'Giá chuẩn',                               '基础单价'),
  ('weekly.surcharge',                'weekly',   'Surcharge (음수 가능)',        'Surcharge (negative allowed)',           'Phụ phí (cho phép âm)',                   '附加费(可负数)'),
  ('weekly.surcharge_hint',           'weekly',   'ML/MOQ/CIF/운임/환율 등 변동성 흡수. 할인은 음수.', 'Absorbs ML/MOQ/CIF/freight/FX. Discount = negative.', 'Hấp thụ ML/MOQ/CIF/cước/tỷ giá. Giảm giá = âm.', '吸收 ML/MOQ/CIF/运费/汇率。折扣=负数。'),
  ('weekly.price_note',               'weekly',   '메모 (선택)',                  'Note (optional)',                        'Ghi chú (tuỳ chọn)',                      '备注(选填)'),
  ('weekly.price_note_placeholder',   'weekly',   '예: ML 200m +$0.50',           'e.g. ML 200m +$0.50',                    'VD: ML 200m +$0.50',                      '例如: ML 200m +$0.50'),
  ('weekly.final_price',              'weekly',   '최종 단가',                    'Final price',                            'Giá cuối',                                '最终单价'),
  ('weekly.price_saved',              'weekly',   '단가 저장 완료',                'Price saved',                            'Đã lưu giá',                              '已保存单价'),
  ('weekly.cancel',                   'weekly',   '취소',                         'Cancel',                                 'Huỷ',                                     '取消'),
  ('weekly.save',                     'weekly',   '저장',                         'Save',                                   'Lưu',                                     '保存')
ON CONFLICT (term_key) DO UPDATE SET
  ko = EXCLUDED.ko,
  en = EXCLUDED.en,
  vi = EXCLUDED.vi,
  zh_cn = EXCLUDED.zh_cn,
  updated_at = NOW();
