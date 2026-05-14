-- ============================================================
-- 00039 — token_dictionary 초기 시드
-- ============================================================
-- D06 §3.2 Step 1: PO description 정규화 사전 초기값.
-- BRAND_PREFIX / PRODUCT_TYPE / QUALITY / SIDED / PATTERN / BACKING
--
-- 우선순위: BRAND_PREFIX(15) > PRODUCT_TYPE(7-10) > QUALITY(5) > 기타(2-4)
-- ============================================================

INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority, is_active) VALUES
  ('MK',        'BRAND_PREFIX', 'MK',          to_jsonb(ARRAY['MICHAEL KORS','MK']),            15, TRUE),
  ('COACH',     'BRAND_PREFIX', 'COACH',       to_jsonb(ARRAY['COACH','TPR']),                  15, TRUE),
  ('KS',        'BRAND_PREFIX', 'KS',          to_jsonb(ARRAY['KATE SPADE','KS']),              15, TRUE),
  ('SIG',       'PRODUCT_TYPE', 'SIGNATURE',   to_jsonb(ARRAY['SIG','SIGNATURE']),              10, TRUE),
  ('SAFF',      'PRODUCT_TYPE', 'SAFFIANO',    to_jsonb(ARRAY['SAFF','SAFFIANO']),               8, TRUE),
  ('CROSSGR',   'PRODUCT_TYPE', 'CROSSGRAIN',  to_jsonb(ARRAY['CROSSGR','CROSSGRAIN','XG']),     7, TRUE),
  ('TWILL',     'PRODUCT_TYPE', 'TWILL',       to_jsonb(ARRAY['TWILL','COATED TWILL']),          7, TRUE),
  ('SM',        'QUALITY',      'SM',          to_jsonb(ARRAY['SM','SMALL']),                    5, TRUE),
  ('MD',        'QUALITY',      'MD',          to_jsonb(ARRAY['MD','MEDIUM']),                   5, TRUE),
  ('LG',        'QUALITY',      'LG',          to_jsonb(ARRAY['LG','LARGE']),                    5, TRUE),
  ('EMB',       'PATTERN',      'EMBOSSED',    to_jsonb(ARRAY['EMB','EMBOSSED','EMBOSS']),       4, TRUE),
  ('PLN',       'PATTERN',      'PLAIN',       to_jsonb(ARRAY['PLN','PLAIN','PL']),              4, TRUE),
  ('PEB',       'PATTERN',      'PEBBLED',     to_jsonb(ARRAY['PEB','PEBBLED','PEBBLE']),        4, TRUE),
  ('DBLSD',     'SIDED',        'DOUBLE SIDED',to_jsonb(ARRAY['DBLSD','DS','DOUBLE SIDED']),     3, TRUE),
  ('SGLSD',     'SIDED',        'SINGLE SIDED',to_jsonb(ARRAY['SGLSD','SS','SINGLE SIDED']),     3, TRUE),
  ('NAPPA PU',  'BACKING',      'NAPPA_PU',    to_jsonb(ARRAY['NAPPA PU','NAPPA','NP']),         2, TRUE),
  ('COTTON',    'BACKING',      'COTTON',      to_jsonb(ARRAY['COTTON','CTN']),                  2, TRUE),
  ('OUT',       'MODIFIER',     'OUTLET',      to_jsonb(ARRAY['OUT','OUTLET']),                  3, TRUE),
  ('MAIN',      'MODIFIER',     'MAINLINE',    to_jsonb(ARRAY['MAIN','MAINLINE','ML']),          3, TRUE)
ON CONFLICT (token, category) DO NOTHING;

COMMENT ON TABLE token_dictionary IS
  'PO description 정규화 사전 (D06 §3.2). UI: /product-codes';
