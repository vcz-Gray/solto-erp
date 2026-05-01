-- D04e §1: Master Data 보강
-- items 변형 분해 / color_variants base+Pantone / business_partners 시각 컬러
-- 출처: MK STD list PDF / Coach Weekly PDF / MK Weekly PDF

BEGIN;

-- ─────────────────────────────────────────────
-- items — ITEM NAME 변형 분해 (30+ 변형 대응)
-- 출처: MKD-006 PDF "MK SIG SM (OUTLET)/(TROLLY)/CANVAS BACKING/SOFT UNLINED/ULTRA THIN..."
-- ─────────────────────────────────────────────
ALTER TABLE items
  ADD COLUMN IF NOT EXISTS base_construction VARCHAR(50),
  ADD COLUMN IF NOT EXISTS size_class        VARCHAR(20),
  ADD COLUMN IF NOT EXISTS backing           VARCHAR(50),
  ADD COLUMN IF NOT EXISTS sub_line          VARCHAR(20),
  ADD COLUMN IF NOT EXISTS special_feature   TEXT;

COMMENT ON COLUMN items.base_construction IS 'COATED TWILL / PEBBLE PVC / Heritage canvas 등';
COMMENT ON COLUMN items.size_class        IS 'SM / MD / XS / EM / XXS';
COMMENT ON COLUMN items.backing           IS 'outlet/off price / CANVAS / UNDERGLASS / 50g nonwoven';
COMMENT ON COLUMN items.sub_line          IS 'MAINLINE / OUTLET / SOFT_UNLINED / ULTRA_THIN';
COMMENT ON COLUMN items.special_feature   IS '자유 표기 보존';

-- ─────────────────────────────────────────────
-- color_variants — base/Pantone/변경 추적
-- 출처: MKD-006 "PALE BLUE (base: ADMIRAL)" / Coach P##### vs ##### 형식
-- ─────────────────────────────────────────────
ALTER TABLE color_variants
  ADD COLUMN IF NOT EXISTS base_color       VARCHAR(50),
  ADD COLUMN IF NOT EXISTS logo_color       VARCHAR(50),
  ADD COLUMN IF NOT EXISTS pantone_code     VARCHAR(20),
  ADD COLUMN IF NOT EXISTS pantone_legacy   BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS previous_pantone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS change_log       JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN color_variants.base_color       IS '"PALE BLUE (base: ADMIRAL)"의 ADMIRAL';
COMMENT ON COLUMN color_variants.pantone_code     IS 'P24134 또는 61930';
COMMENT ON COLUMN color_variants.pantone_legacy   IS 'true = 5자리 P없는 구형';
COMMENT ON COLUMN color_variants.previous_pantone IS 'Pantone 변경 추적';

-- ─────────────────────────────────────────────
-- business_partners — SP별 위클리 행 배경색
-- 출처: MK 위클리 PDF "SP별로 행 색상 자동 매핑"
-- ─────────────────────────────────────────────
ALTER TABLE business_partners
  ADD COLUMN IF NOT EXISTS display_color VARCHAR(10);

COMMENT ON COLUMN business_partners.display_color IS 'YELLOW/GREEN/ORANGE/DARK_GREEN/WHITE/GRAY (위클리 행 배경)';

COMMIT;
